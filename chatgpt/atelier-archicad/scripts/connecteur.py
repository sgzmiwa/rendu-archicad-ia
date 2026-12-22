"""Connecteur Atelier Archicad. Liaison locale avec Archicad et Tapir."""
import json
import os
import re
import secrets
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import atelier as ac

SITE = ""
PORT = 17842
PANEL_PORT = 17843
PANEL = f"http://{ac.HOST}:{PANEL_PORT}"
ASSETS = Path(__file__).resolve().parents[1]/"assets/interface"
VERSION = "3.0"
LAST = time.monotonic()
API = "/atelier/v2/"
MB = 1024**2
LIMITS = {"capture":151*MB, "import":215*MB, "render":65*MB}
OPS = {"connect","status","library","capture","import","generate","job","image","thumb","prompt",
       "open","folder","render","disconnect"}
GUARD = threading.RLock()
CHANGES = threading.Condition(GUARD)
TASKS = {}
SESSIONS = {}
THUMBNAILS = {}
SMALL = threading.Semaphore(2)

def message(exc):
    if isinstance(exc,ac.Problem):
        return str(exc)
    if isinstance(exc,PermissionError):
        return "Accès au dossier refusé. Autorise le connecteur à lire et écrire dans le dossier choisi."
    if isinstance(exc,OSError):
        return "Vérifie que le dossier existe, que le disque est accessible et que l’espace est suffisant."
    return "Demande interrompue. Vérifie le projet, les fichiers et la version du connecteur."

def identity():
    try:
        exe=ac.codex_executable()
        cmd=([shutil.which("node"),exe] if exe.endswith(".js") else [exe])
        result=subprocess.run([*cmd,"login","status"],env=ac.subscription_env(),
                              capture_output=True,timeout=5)
        return result.returncode==0 and any(
            line.strip().lower().startswith(b"logged in using chatgpt")
            for line in (result.stdout+b"\n"+result.stderr).splitlines()
        )
    except (ac.Problem,OSError,subprocess.SubprocessError):
        return False

def thumbnail(path):
    key=(str(path),path.stat().st_mtime_ns)
    with GUARD:
        if key in THUMBNAILS:
            return THUMBNAILS[key]
    # Convertisseurs système facultatifs. Ne jamais modifier les fichiers de travail.
    with SMALL,tempfile.TemporaryDirectory() as tmp:
        target=Path(tmp)/"apercu.jpg"
        if sys.platform=="darwin":
            cmd=["/usr/bin/sips","-s","format","jpeg","-Z","320",str(path),"--out",str(target)]
        elif os.name=="nt":
            code=('Add-Type -AssemblyName System.Drawing;'
                  '$im=[Drawing.Image]::FromFile($env:RA_SRC);'
                  '$w=[Math]::Min(320,$im.Width);$h=[Math]::Max(1,[int]($im.Height*$w/$im.Width));'
                  '$im.GetThumbnailImage($w,$h,$null,[IntPtr]::Zero).Save($env:RA_DST,[Drawing.Imaging.ImageFormat]::Jpeg);$im.Dispose()')
            cmd=["powershell.exe","-NoProfile","-NonInteractive","-Command",code]
        else:
            return None
        try:
            subprocess.run(cmd,env={**ac.subscription_env(),"RA_SRC":str(path),"RA_DST":str(target)},timeout=8,
                           check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            data=target.read_bytes()
            if data.startswith(b"\xff\xd8") and len(data)<MB:
                with GUARD:
                    if len(THUMBNAILS)>=48:
                        THUMBNAILS.pop(next(iter(THUMBNAILS)))
                    THUMBNAILS[key]=data
                return data
        except (OSError,subprocess.SubprocessError):
            pass
    return None

def job_copy(job,light=False):
    with GUARD:
        data={k:v for k,v in job.items() if k not in ("created","owner")}
        if light:
            data.pop("item",None)
        data["elapsedMs"]=job.get("totalMs",round((time.monotonic()-job["created"])*1000))
        return data

def worker(job,action,data):
    def report(**changes):
        with GUARD:
            if job["done"]:
                return
            if changes.get("done") and "totalMs" not in changes:
                changes.update(totalMs=round((time.monotonic()-job["created"])*1000))
            job.update(changes)
            job["revision"]=job.get("revision",0)+1
            CHANGES.notify_all()
    try:
        if action in ("capture","import"):
            result=(ac.capture if action=="capture" else ac.import_view)(data,report)
            data.pop("refs",None)
            report(**result)
            if data.get("generate") is not True:
                report(phase="Vue capturée" if action=="capture" else "Vue importée",done=True)
                return
            data={**data,**result["item"]}
        path=ac.folder(ac.root_checked(data.get("root")),data.get("id"))
        info=ac.entry(path)
        prompt=data.get("prompt")
        if not isinstance(prompt,str) or not 1<=len(prompt.strip())<=40000:
            raise ac.Problem("Vérifie le prompt avant de lancer un rendu.")
        if data.get("version","")!=info["version"]:
            raise ac.Problem("Le rendu a changé. Actualise l’historique avant de continuer.")
        if info["version"]:
            path=ac.new_variant(path,info,prompt)
            report(item=ac.entry(path))
        elif prompt!=info["prompt"]:
            ac.atomic(path/"prompt.txt",prompt.encode())
        def deliver(image,ms):
            saved=path
            if (saved/"rendu.png").exists() or (saved/"rendu.png").is_symlink():
                saved=ac.new_variant(path,info,prompt)
            ac.atomic(saved/"rendu.png",image)
            item=ac.entry(saved)
            stats={k:job[k] for k in ("engine","captureMs","importMs","cameraMs","preparationMs") if k in job}
            stats.update(generationMs=ms,totalMs=round((time.monotonic()-job["created"])*1000))
            if "preparationMs" in stats:
                stats["imageMs"]=max(0,ms-stats["preparationMs"])
            item["timing"]=stats
            try:
                ac.atomic(saved/"durees.json",json.dumps(dict(stats,version=item["version"])).encode())
            except OSError:
                pass  # Le rendu est déjà enregistré.
            delivered.append(saved)
            report(phase="Rendu prêt",item=item,**stats)
        if not identity():
            raise ac.Problem("Connecte Codex avec ChatGPT sur cet ordinateur, puis clique sur « Vérifier ».")
        delivered=[]
        ac.render_with_codex(path,prompt,info["refs"],deliver,report,luna=job["engine"]=="luna")
        if not delivered:
            raise ac.Problem("Aucune image reçue. Le dossier de travail a été conservé.")
        # L’image est enregistrée et affichée. La vérification ne fait qu’ajouter un avis.
        note=""
        if data.get("verify",True) is not False:
            report(phase="Vérification du rendu")
            try:
                import assistant
                note=assistant.resume_verification(assistant.verifier(delivered[-1]))
            except Exception:
                note="Vérification automatique indisponible pour ce rendu."
        report(phase="Rendu prêt",done=True,**({"message":note} if note else {}))
    except Exception as exc:
        report(phase="Interrompu",error=message(exc),done=True)

def busy():
    return any(not j["done"] for j in TASKS.values())

def start(action,data,token):
    uid=data.get("jobId","")
    if not isinstance(uid,str) or not re.fullmatch(r"[a-f0-9]{32}",uid):
        raise ac.Problem("Identifiant de tâche absent.")
    with GUARD:
        if uid in TASKS:
            if TASKS[uid]["owner"]!=token:
                raise ac.Problem("Tâche inconnue.")
            return job_copy(TASKS[uid])
        if busy():
            raise ac.Problem("Un traitement est déjà en cours. Clique sur Vérifier pour le retrouver.")
        generate=action=="generate" or data.get("generate") is True
        engine=data.get("engine","codex") if generate else "capture"
        if generate and engine not in ("codex","luna"):
            raise ac.Problem("Choisis un moteur de rendu disponible.")
        if len(TASKS)>=20:
            TASKS.pop(next(iter(TASKS)))
        job={"jobId":uid,"created":time.monotonic(),"done":False,"owner":token,"engine":engine,"revision":0,
             "phase":{"capture":"Capture de la vue 3D","import":"Import de la vue"}.get(action,"Préparation du rendu")}
        TASKS[uid]=job
        threading.Thread(target=worker,args=(job,action,data),daemon=True).start()
        return job_copy(job)

def dispatch(action,data,token):
    if action=="status":
        return {**ac.status(),"codex":identity(),"connector":VERSION}
    if action=="library":
        with GUARD:
            pending=next((v["jobId"] for v in TASKS.values() if not v["done"] and v["owner"]==token),None)
        return {**ac.library(),"pending":pending}
    if action in ("capture","generate","import"):
        return start(action,data,token)
    if action=="job":
        with GUARD:
            job=TASKS.get(data.get("jobId"))
            if not job or job["owner"]!=token:
                raise ac.Problem("Traitement introuvable. Actualise l’historique avant de recommencer.")
            revision=data.get("revision")
            if type(revision) is int and revision==job["revision"] and not job["done"]:
                CHANGES.wait_for(lambda:job["revision"]!=revision or job["done"],timeout=3)
            current=job.get("item") or {}
            return job_copy(job,not job["done"] and data.get("known")==current.get("id"))
    if action=="disconnect":
        with GUARD:
            SESSIONS.pop(token,None)
        return {"ok":True}
    with GUARD:
        if busy():
            raise ac.Problem("Attends la fin du traitement avant de modifier le dossier.")
        if action=="folder":
            return ac.pick_folder()
        path=ac.folder(ac.root_checked(data.get("root")),data.get("id"))
        if action=="open":
            if os.name=="nt":
                os.startfile(str(path))
            else:
                subprocess.run(["/usr/bin/open",str(path)],check=True)
            return {"ok":True}
        if action=="prompt":
            value=data.get("prompt")
            if not isinstance(value,str) or len(value)>40000:
                raise ac.Problem("Limite le prompt à 40 000 caractères.")
            ac.atomic(path/"prompt.txt",value.encode())
            return {"ok":True}
        if action=="render":
            images=data.get("refs",[])
            if len(images)!=1 or not images[0].startswith(ac.PNG) or not images[0].endswith(ac.END):
                raise ac.Problem("Rendu illisible. Exporte une image PNG.")
            if ac.entry(path)["version"]!=data.get("version",""):
                raise ac.Problem("Une autre image a été déposée. Actualise l’historique.")
            ac.atomic(path/"rendu.png",images[0])
            return ac.entry(path)
    raise ac.Problem("Action inconnue.")

class Handler(BaseHTTPRequestHandler):
    server_version="Atelier/3"
    sys_version=""
    def log_message(self,*args):
        pass
    def allowed(self):
        return (bool(SITE) and self.headers.get("Host")==f"{ac.HOST}:{self.server.server_port}"
                and self.headers.get("Origin")==SITE
                and self.path.startswith(API) and self.path[len(API):] in OPS)

    def send(self,body=None,code=200,mime="application/json; charset=utf-8"):
        payload=body if isinstance(body,bytes) else json.dumps(body,ensure_ascii=False).encode()
        self.send_response(code)
        if self.allowed():
            self.send_header("Access-Control-Allow-Origin",SITE)
            self.send_header("Vary","Origin")
            self.send_header("Access-Control-Allow-Methods","POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers","Content-Type, X-Atelier, X-Session")
            self.send_header("Access-Control-Max-Age","600")
            if self.headers.get("Access-Control-Request-Private-Network")=="true":
                self.send_header("Access-Control-Allow-Private-Network","true")
        self.send_header("Content-Type",mime)
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Cache-Control","no-store")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Content-Security-Policy","default-src 'none'; frame-ancestors 'none'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; form-action 'none'")
        self.send_header("Content-Length",str(len(payload)))
        self.end_headers()
        if payload:
            self.wfile.write(payload)

    def do_GET(self):
        if self.headers.get("Host")!=f"{ac.HOST}:{self.server.server_port}":
            return self.send({},403)
        if self.path=="/atelier-sante":
            return self.send({"service":"atelier-archicad","version":VERSION,
                "instance":instance_id(SITE),"busy":busy()})
        # Le mode Sites ne sert aucune page. En dépannage, seulement les trois fichiers d’interface.
        assets={"/":("index.html","text/html"),"/atelier.css":("atelier.css","text/css"),
                "/atelier.js":("atelier.js","text/javascript")}
        key=self.path.partition("?")[0]
        if SITE!=PANEL or key not in assets:
            return self.send({},404)
        name,kind=assets[key]
        return self.send((ASSETS/name).read_bytes(),mime=kind+"; charset=utf-8")

    def do_OPTIONS(self):
        if self.allowed() and self.headers.get("Access-Control-Request-Method")=="POST":
            self.send(b"",204)
        else:
            self.send({},403)
    def read_packet(self,action):
        size=int(self.headers.get("Content-Length","0"))
        if not 2<=size<=LIMITS.get(action,MB) or self.headers.get("Transfer-Encoding"):
            raise ac.Problem("Requête trop grande ou vide.")
        mime=self.headers.get_content_type()
        if mime=="application/json" and size<=MB:
            obj=json.loads(self.rfile.read(size))
            if not isinstance(obj,dict) or obj.get("refs"):
                raise ac.Problem("Requête incomplète.")
            return obj
        if mime!="application/octet-stream" or action not in LIMITS or size<6:
            raise ac.Problem("Format inattendu.")
        length=struct.unpack(">I",self.rfile.read(4))[0]
        if not 2<=length<=min(size-4,MB):
            raise ac.Problem("En-tête incorrect.")
        obj=json.loads(self.rfile.read(length))
        sizes=obj.pop("sizes")
        if not isinstance(sizes,list) or len(sizes)>{"capture":6,"render":1,"import":7}[action]:
            raise ac.Problem("Trop d’images.")
        if not all(type(n)==int and 0<n<=(64 if i==0 and action!="capture" else 25)*MB
                   for i,n in enumerate(sizes)) or sum(sizes)+4+length!=size:
            raise ac.Problem("Taille des images incorrecte.")
        obj["refs"]=[self.rfile.read(n) for n in sizes]
        if list(map(len,obj["refs"]))!=sizes:
            raise ac.Problem("Transfert d’image interrompu.")
        return obj

    def serve(self):
        global LAST
        if not self.allowed() or self.headers.get("X-Atelier")!="2":
            return self.send({"error":"Origine refusée."},403)
        self.connection.settimeout(35)
        name=self.path[len(API):]
        token=self.headers.get("X-Session","")
        with GUARD:
            now=LAST=time.monotonic()
            for old,t in list(SESSIONS.items()):
                if now-t>8*3600:
                    SESSIONS.pop(old,None)
            if name=="connect":
                self.read_packet(name)
                if token not in SESSIONS:
                    if len(SESSIONS)>=12:
                        SESSIONS.pop(next(iter(SESSIONS)))
                    token=secrets.token_urlsafe(32)
                SESSIONS[token]=now
                return self.send({"session":token,"api":2})
            if token not in SESSIONS:
                return self.send({"error":"Session expirée. Reconnecte Archicad."},401)
            SESSIONS[token]=now
        data=self.read_packet(name)
        if name in ("image","thumb"):
            f=ac.image_file(data)
            if f.stat().st_size>64*MB:
                raise ac.Problem("Cette image dépasse 64 Mo.")
            if name=="thumb":
                thumb=thumbnail(f)
                if thumb:
                    return self.send(thumb,200,"image/jpeg")
            return self.send(f.read_bytes(),200,ac.MIMES[f.suffix[1:]])
        self.send(dispatch(name,data,token))

    def do_POST(self):
        try:
            self.serve()
        except (BrokenPipeError,ConnectionResetError):
            pass
        except Exception as exc:
            self.send({"error":message(exc)},400)

class LocalServer(ThreadingHTTPServer):
    request_queue_size=32

def instance_id(origin):
    return ac.fingerprint((str(ASSETS),str(ac.CONFIG),origin,VERSION))

def origin(value):
    # Un seul site, associé localement lors de l’installation. Pas de joker CORS.
    value=value.strip().lower().removesuffix("/")
    if not re.fullmatch(r"https://(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,4}chatgpt\.site",value):
        raise ac.Problem("Utilise l’adresse HTTPS du site privé que tu viens de créer dans ChatGPT.")
    return value

def saved_site():
    file=ac.CONFIG/"site.txt"
    return origin(file.read_text(encoding="utf-8")) if ac.regular(file) else ""

def main():
    global SITE,PORT
    if sys.argv[1:]==["--panneau"]:
        SITE,PORT=PANEL,PANEL_PORT
    elif sys.argv[1:]==["--site"]:
        SITE=saved_site()
    else:
        sys.exit("Utilise le lanceur Connecter Archicad depuis la compétence Atelier Archicad.")
    if not SITE:
        sys.exit("Associe d’abord ton site dans Codex.")
    with LocalServer((ac.HOST,PORT),Handler) as server:
        server.timeout=2
        while busy() or time.monotonic()-LAST<4*3600:
            server.handle_request()

if __name__=="__main__":
    main()
