"""Installation et ouverture d'Atelier Archicad, Python 3.10+ standard."""
import argparse
import concurrent.futures
import http.client
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time

sys.dont_write_bytecode=True
import atelier as ac
import connecteur as c

ROOT=Path(__file__).resolve().parents[1]
NAME="atelier-archicad"
WEB=("index.html","atelier.js","atelier.css")
FILES=("SKILL.md","Premiers-pas-Atelier-Archicad.pdf","agents/openai.yaml","scripts/demarrer.py","scripts/atelier.py","scripts/connecteur.py","scripts/assistant.py",
       *("assets/interface/"+s for s in WEB))

def target():
    return Path.home()/".agents"/"skills"/NAME

def install():
    dest=target()
    for name in FILES:
        if not ac.regular(ROOT/name) or not (ROOT/name).resolve().is_relative_to(ROOT):
            raise ac.Problem("Le dossier est incomplet. Décompresse à nouveau tout le fichier ZIP.")
    if dest.is_symlink():
        raise ac.Problem("Un lien existe déjà à cet emplacement. Installation interrompue sans le remplacer.")
    if dest.exists():
        if all(ac.regular(dest/n) and (dest/n).read_bytes()==(ROOT/n).read_bytes() for n in FILES):
            return "déjà installé"
        raise ac.Problem("Une autre édition d’Atelier Archicad est installée. Conserve-la avant de la remplacer.")
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent,prefix=".atelier-") as work:
        staging=Path(work)/NAME
        for name in FILES:
            out=staging/name
            out.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(ROOT/name,out)
        staging.rename(dest)
    return "installé"

def prepare(path):
    path=path.expanduser()
    if path.name!="dist" or path.is_symlink():
        raise ac.Problem("Prépare un dossier dist neuf pour l’interface.")
    path.mkdir(parents=True,exist_ok=True)
    if any(f.name not in WEB or not ac.regular(f) or f.read_bytes()!=(c.ASSETS/f.name).read_bytes()
           for f in path.iterdir()):
        raise ac.Problem("Le dossier dist contient déjà des fichiers. Utilise un dossier vide.")
    for name in WEB:
        if not (path/name).exists():
            shutil.copyfile(c.ASSETS/name,path/name)
    return {"dossier":str(path.resolve()),"fichiers":list(WEB)}

def health(port):
    conn=http.client.HTTPConnection(ac.HOST,port,timeout=1.5)
    try:
        conn.request("GET","/atelier-sante")
        res=conn.getresponse()
        data=json.loads(res.read(2048))
        if res.status==200 and isinstance(data,dict):
            return data
        raise ValueError()
    except ConnectionRefusedError:
        return None
    except (OSError,ValueError,http.client.HTTPException):
        raise ac.Problem("Le port de l’atelier ne répond pas correctement. Vérifie que le poste autorise la connexion locale.") from None
    finally:
        conn.close()

def open_service(site):
    panel=site==c.PANEL
    port=c.PANEL_PORT if panel else c.PORT
    if not site:
        return {"etat":"site à créer"}
    expected=c.instance_id(site)
    current=health(port)
    if current is None:
        opts={"creationflags":subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.DETACHED_PROCESS} if os.name=="nt" else {"start_new_session":True}
        proc=subprocess.Popen([sys.executable,"-B",str(ROOT/"scripts/connecteur.py"),
                               "--panneau" if panel else "--site"],cwd=str(ROOT),close_fds=True,
                              stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                              env=ac.subscription_env(),**opts)
        deadline=time.monotonic()+7
        while not current and time.monotonic()<deadline:
            time.sleep(.09)
            current=health(port)
            if proc.poll() is not None and not current:
                break
        if not current:
            raise ac.Problem("Impossible de lancer la liaison. Autorise l’exécution locale de la compétence et réessaie.")
        mode="démarré"
    else:
        mode="déjà actif"
    if current.get("instance")!=expected or current.get("service")!=NAME:
        raise ac.Problem("Ce port est occupé par une autre installation. Aucun service n’a été arrêté.")
    return {"etat":mode,"interface":site+"/","version":c.VERSION,"en_cours":bool(current.get("busy"))}

def diagnostic():
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        login=pool.submit(c.identity)
        state=ac.status()
        state["chatgpt"]=login.result()
    state["sortie"]=str(ac.destination())
    state["site"]=c.saved_site()
    state["mode"]="site" if state["site"] else "site à créer"
    return state

def main():
    parser=argparse.ArgumentParser(description="Atelier Archicad")
    commands=parser.add_mutually_exclusive_group()
    commands.add_argument("--installer",action="store_true")
    commands.add_argument("--preparer-site",type=Path,metavar="DIST")
    commands.add_argument("--associer",metavar="URL")
    commands.add_argument("--ouvrir",action="store_true")
    commands.add_argument("--panneau",action="store_true")
    commands.add_argument("--site",action="store_true")
    commands.add_argument("--diagnostic",action="store_true")
    args=parser.parse_args()
    if args.preparer_site:
        return prepare(args.preparer_site)
    if args.installer:
        return {"installation":install(),"dossier":str(target()),"diagnostic":diagnostic()}
    if args.associer:
        site=c.origin(args.associer)
        old=c.saved_site()
        if old and old!=site:
            raise ac.Problem("Ce poste a déjà un site associé. Ouvre l’atelier existant pour éviter un doublon.")
        ac.CONFIG.mkdir(parents=True,exist_ok=True)
        if not old:
            ac.atomic(ac.CONFIG/"site.txt",site.encode())
        return open_service(site)
    if args.panneau:
        # Dépannage ponctuel. Ne change jamais le mode d’ouverture habituel.
        return open_service(c.PANEL)
    if args.ouvrir or args.site:
        # Les anciennes versions pouvaient laisser un panneau.txt même après une panne.
        return open_service(c.saved_site())
    return diagnostic()

if __name__=="__main__":
    try:
        print(json.dumps(main(),ensure_ascii=False))
    except (ac.Problem,OSError,ValueError) as err:
        print(json.dumps({"erreur":str(err)},ensure_ascii=False))
        sys.exit(1)
