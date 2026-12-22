'use strict';
const $ = id => document.getElementById(id);
const show = (id, yes) => { $(id).hidden = !yes; };
const text = (id, value) => { $(id).textContent = value; };
const feedback = value => text('feedback', value);
const detail = value => text('feedback2', value);
const params = data => new URLSearchParams(data).toString();

let projects=[], lib=null, item=null, refs=[], saving=Promise.resolve(), saveTimer, working=false, reading=false;
const mimeOK = ['image/png','image/jpeg','image/webp'];
const levels = [
 ['Comme la référence','Seuls la géométrie, les ouvertures et le cadrage viennent d’Archicad. Sols, couleurs, mobilier et luminaires suivent les références.'],
 ['Référence d’abord','Les références priment pour les finitions, couleurs, meubles et luminaires. Archicad garde la répartition des matières.'],
 ['Équilibre','Structure et grandes surfaces d’Archicad. Mobilier, luminaires, couleurs et accessoires des références.'],
 ['Archicad d’abord','Matériaux et couleurs d’Archicad. Les références guident les finitions, la lumière et l’ambiance.'],
 ['Comme Archicad','Tout reste fidèle à la maquette. Les références ne servent qu’à la lumière.']
];
function setLevel(n){
 $('level').value=n;try{sessionStorage.setItem('rendu.level',n);}catch{}
 $('level').setAttribute('aria-valuetext',levels[n][0]);
 text('levelName',levels[n][0]);text('levelDetail',levels[n][1]);
}
let storedLevel=2;
try{storedLevel=Number(sessionStorage.getItem('rendu.level')??2);}catch{}
setLevel(Number.isInteger(storedLevel)&&storedLevel>=0&&storedLevel<=4?storedLevel:2);
$('level').oninput=e=>setLevel(e.target.valueAsNumber);
$('min').onclick=()=>setLevel(0); $('max').onclick=()=>setLevel(4);
try{$('notes').value=sessionStorage.getItem('rendu.indications')||'';}catch{}
$('notes').oninput=()=>{
 try{sessionStorage.setItem('rendu.indications',$('notes').value);}
 catch{feedback('Le navigateur empêche la mémorisation des indications.');}
};
function bindDrop(button,input,act,report){
 const zone=$(button),choose=$(input);
 async function take(files){
  if(working||reading||zone.disabled||!files.length)return;
  try{await act(Array.from(files));}
  catch(e){report(e.message);}
 }
 zone.onclick=()=>choose.click();
 choose.onchange=()=>{take(choose.files);choose.value='';};
 zone.ondragover=e=>{e.preventDefault();if(!zone.disabled)zone.classList.add('drag');};
 zone.ondragleave=e=>{if(!zone.contains(e.relatedTarget)) zone.classList.remove('drag');};
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');take(e.dataTransfer.files);};
}
for(const type of ['dragover','drop'])window.addEventListener(type,e=>e.preventDefault());
async function decode(file,max){
 if(!mimeOK.includes(file.type))throw Error('Choisis une image PNG, JPEG ou WebP.');
 if(file.size>max*1024*1024)throw Error('L’image dépasse '+max+' Mo. Choisis une image plus légère.');
 const img=new Image();
 img.src=URL.createObjectURL(file);
 try{await img.decode();}
 catch{URL.revokeObjectURL(img.src);throw Error('Image illisible. Exporte-la en PNG puis réessaie.');}
 return img;
}
function showRefs(){
 $('thumbs').replaceChildren();
 refs.forEach(({file,img},i)=>{
  const box=document.createElement('div'),b=document.createElement('button');
  box.className='thumb';img.alt='Référence '+(i+1);img.title=file.name;
  b.className='remove';b.setAttribute('aria-label','Retirer la référence '+(i+1));
  b.innerHTML='<svg><use href="#close"/></svg>';
  b.onclick=()=>{refs.splice(i,1);URL.revokeObjectURL(img.src);showRefs();feedback('');};
  box.append(img,b);$('thumbs').append(box);
 });
 text('count',refs.length+' / 6');show('add',refs.length<6);
}
bindDrop('add','refInput',async files=>{
 reading=true;ready();feedback('');
 const warnings=[];
 try{
  for(const file of files){
   if(refs.length===6){warnings.push('Six références maximum. Les images en plus ont été ignorées.');break;}
   try{refs.push({file,img:await decode(file,25)});}catch(e){warnings.push(e.message);}
  }
 }finally{showRefs();reading=false;ready();feedback([...new Set(warnings)].join(' '));}
},feedback);
function simpleNotes(value){
 const terms={
  'printemps':'spring','été':'summer','automne':'autumn','hiver':'winter',
  'matin':'morning','soir':'evening','crépuscule':'dusk','aube':'dawn','nuit':'night',
  'fin de journée':'late afternoon','fin d’après-midi':'late afternoon',
  'jour de pluie':'rainy day','ciel couvert':'overcast sky','ciel bleu':'blue sky',
  'soleil couchant':'setting sun','coucher de soleil':'sunset','heure dorée':'golden hour',
  'lumière du matin':'morning light','lumière du soir':'evening light',
  'lumière douce':'soft light','lumière chaude':'warm light','lumière rasante':'raking light',
  'lumière naturelle':'natural light','lumière naturelle douce':'soft natural light',
  'lumière de fin de journée':'late afternoon light','lumière diffuse':'diffuse light',
  'lumière douce du matin':'soft morning light','lumière chaude du soir':'warm evening light',
  'ombres douces':'soft shadows','éclairage indirect':'indirect lighting',
  'ambiance chaleureuse':'warm, welcoming atmosphere','ambiance douce':'soft atmosphere',
  'ambiance feutrée':'intimate, subdued atmosphere','ambiance minimaliste':'minimalist atmosphere',
  'ambiance scandinave':'Scandinavian atmosphere','ambiance cosy':'cozy atmosphere',
  'teintes neutres':'neutral tones','couleurs chaudes':'warm colors','tons chauds':'warm tones',
  'chêne':'oak','chêne clair':'light oak','chêne naturel':'natural oak','noyer':'walnut',
  'bois clair':'light wood','bois naturel':'natural wood','bois foncé':'dark wood',
  'parquet en chêne':'oak flooring','parquet en chêne clair':'light oak flooring',
  'parquet chêne clair':'light oak flooring','béton brut':'exposed concrete',
  'béton ciré':'polished concrete','béton apparent':'exposed concrete',
  'travertin':'travertine','pierre naturelle':'natural stone','pierre claire':'light stone',
  'enduit à la chaux':'lime plaster','enduit blanc':'white render','murs blancs':'white walls',
  'acier noir':'black steel','laiton brossé':'brushed brass','lin naturel':'natural linen',
  'végétation luxuriante':'lush vegetation','sans personnage':'no people','sans personnes':'no people'
 };
 return value.split(/([,.\n;]+)/).map(part=>{
  const phrase=part.trim().toLowerCase().replaceAll("'",'’');
  return Object.prototype.hasOwnProperty.call(terms,phrase)?part.replace(part.trim(),terms[phrase]):part;
 }).join('');
}
function stamp(entry,short=false){
 const [day,hour]=entry.id.split('_');
 const d=new Date(day+'T12:00:00');
 const when=d.toLocaleDateString('fr-FR',{day:'2-digit',month:short?'2-digit':'short'});
 return when+' · '+hour.slice(0,2)+':'+hour.slice(2,4);
}
function mode(side){
 $('stage').classList.toggle('side',side);
 $('sweep').setAttribute('aria-pressed',String(!side));
 $('pair').setAttribute('aria-pressed',String(side));
}
function move(){
 const pct=Number($('swipe').value)/10;
 $('stage').style.setProperty('--cut',pct+'%');
 $('swipe').setAttribute('aria-valuetext',Math.round(pct)+' % de la vue Archicad');
}
$('swipe').oninput=move;
$('sweep').onclick=()=>mode(false);$('pair').onclick=()=>mode(true);
$('expand').onclick=async()=>{
 try{await $('stage').requestFullscreen();}
 catch{$('stage').classList.add('enlarged');}
};
$('closeFull').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();$('stage').classList.remove('enlarged');};
window.addEventListener('keydown',e=>{if(e.key==='Escape')$('stage').classList.remove('enlarged');});
$('swipe').ondblclick=()=>{$('swipe').value='500';move();};
$('toggle').onclick=()=>{
 const open=$('transfer').hidden;
 show('transfer',open);$('toggle').setAttribute('aria-expanded',String(open));
 if(open)$('transfer').scrollIntoView({block:'nearest'});
};
async function asPNG(file){
 const img=await decode(file,64);
 try{
  if(file.type==='image/png')return file;
  const canvas=document.createElement('canvas');
  canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
  return await new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(Error('Exporte le rendu en PNG.')),'image/png'));
 }finally{URL.revokeObjectURL(img.src);}
}

const localPanel=location.origin==='http://127.0.0.1:17843';
const endpoint=(localPanel?location.origin:'http://127.0.0.1:17842')+'/atelier/v2/';
const onSite=location.protocol==='https:'&&location.hostname.endsWith('.chatgpt.site');
let policyBlocked=false;
document.addEventListener('securitypolicyviolation',event=>{
 if(event.disposition==='enforce'&&event.effectiveDirective==='connect-src'&&event.blockedURI.startsWith('http://127.0.0.1:17842'))policyBlocked=true;
});
$('copySite').onclick=async()=>{
 if(!onSite)return;
 const address=location.origin+'/';
 try{
  await navigator.clipboard.writeText(address);
  text('copyStatus','Adresse copiée. Ouvre-la sur cet ordinateur avec le même compte ChatGPT.');
 }catch{text('copyStatus',address);}
};
let pendingPNG=null;
function chosen(){
 const value=$('projects').value;
 return value===''?null:projects[Number(value)];
}
function clearImport(){
 pendingPNG=null;
 if($('previewImport').src)URL.revokeObjectURL($('previewImport').src);
 $('previewImport').removeAttribute('src');show('pendingImport',false);
 updateEngine();
}
$('cancelImport').onclick=()=>{clearImport();feedback('');};
bindDrop('loadView','loadInput',async files=>{
 if(files.length!==1)throw Error('Choisis une seule vue de départ.');
 reading=true;ready();feedback('');
 try{
  const png=await asPNG(files[0]);
  if(png.size>64*1024*1024)throw Error('La vue dépasse 64 Mo après conversion.');
  if(pendingPNG)clearImport();
  $('saveCamera').checked=false;pendingPNG=png;
  $('previewImport').src=URL.createObjectURL(png);
  text('importName',files[0].name);show('pendingImport',true);
  updateEngine();$('pendingImport').scrollIntoView({block:'nearest'});
 }finally{reading=false;ready();}
},feedback);
const session=(k,v)=>{
 try{
  if(v===undefined)return sessionStorage.getItem('archicad.'+k)||'';
  if(v)sessionStorage.setItem('archicad.'+k,v);
  else sessionStorage.removeItem('archicad.'+k);
 }catch{}
 return '';
};
let token=session('session'),previewMode=false,codex=false,sourceFile=null;
let advanced=false;
let lastMs=0;
const seconds=ms=>(ms/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})+' s';
const uuid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const openGuide=()=>{if(!$('guide').open)$('guide').showModal();};
$('guideBtn').onclick=openGuide;
$('closeGuide').onclick=()=>$('guide').close();
$('guide').onclick=e=>{if(e.target===$('guide')&&e.clientX<$('guide').getBoundingClientRect().left)$('guide').close();};

// Un premier accès au Mac ou au PC peut nécessiter un geste dans l’onglet du site.
async function localPermission(){
 if(localPanel)return 'granted';
 for(const name of ['loopback-network','local-network-access']){
  try{
   const access=await navigator.permissions.query({name});
   return access.state;
  }catch{}
 }
 return 'unknown';
}
async function connectionMessage(action,error){
 if(['capture','generate','import','render'].includes(action))return 'Liaison interrompue. Vérifie l’historique avant de relancer une action pour éviter un doublon.';
 if(localPanel)return 'Le connecteur ne répond plus. Dans Codex, demande « Ouvre Atelier Archicad dans ChatGPT Sites ».';
 if(policyBlocked)return 'Les règles de sécurité du site bloquent la liaison avec le poste. « Importer une vue » reste disponible ici.';
 if(await localPermission()==='denied')return 'Le navigateur bloque la liaison avec cet ordinateur. Vérifie l’autorisation d’accès au réseau local pour ce site ou utilise « Importer une vue ».';
 if(error.name==='AbortError')return 'La liaison n’a pas répondu à temps. Vérifie si le navigateur attend ton autorisation, puis clique sur « Connecter Archicad ».';
 return 'Le site est ouvert, mais il ne joint pas ton ordinateur. Dans Codex, écris « Ouvre Atelier Archicad dans ChatGPT Sites », puis réessaie. Tu peux aussi importer une vue ici.';
}
async function request(action,data={},files=[]){
 const headers={'X-Atelier':'2','Content-Type':'application/json'};
 if(token)headers['X-Session']=token;
 let body=JSON.stringify(data);
 if(files.length){
  const meta=new TextEncoder().encode(JSON.stringify({...data,sizes:files.map(f=>f.size)}));
  const size=new DataView(new ArrayBuffer(4));size.setUint32(0,meta.length);
  headers['Content-Type']='application/octet-stream';
  body=new Blob([size,meta,...files],{type:headers['Content-Type']});
 }
 const abort=new AbortController();
 const timeout=setTimeout(()=>abort.abort(),({connect:45000,folder:180000,image:45000,thumb:18000,capture:60000,import:60000,render:60000})[action]||12000);
 try{
  let space={};
  try{
   if(new Request(endpoint,{targetAddressSpace:'loopback'}).targetAddressSpace==='loopback')space={targetAddressSpace:'loopback'};
  }catch{}
  const res=await fetch(endpoint+action,{...space,method:'POST',mode:'cors',credentials:'omit',
   cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal,headers,body});
  if(!res.ok){
   const msg=await res.json().catch(()=>({}));
   if(res.status===401){session('session','');token='';}
   throw Error(msg.error||'Le connecteur a refusé cette demande. Vérifie sa version.');
  }
  if(action==='image'||action==='thumb')return await res.blob();
  return await res.json();
 }catch(e){
  if(e.name==='AbortError'||e instanceof TypeError){
   const problem=Error(await connectionMessage(action,e));
   problem.connectionLost=true;
   throw problem;
  }
  throw e;
 }finally{clearTimeout(timeout);}
}
// La décision est locale et synchrone. Ne jamais convertir une capture seule en envoi.
function canGenerate(){
 return !previewMode&&codex;
}
function canStart(action,generate){
 if(working||reading||!lib||lib.missing||!token||previewMode)return false;
 if(generate&&!canGenerate())return false;
 if(action==='import')return !!pendingPNG;
 if(action==='capture')return !!chosen()&&(!chosen().window||chosen().window==='3DModel');
 return action==='generate'&&generate&&!!item&&!!$('prompt').value.trim();
}
function captureLabel(){
 return previewMode?'Actualiser le prompt':pendingPNG?(canGenerate()?'Générer le rendu':'Préparer le prompt'):canGenerate()?'Capturer et générer':'Capturer seulement';
}
function updateEngine(){
 const enabled=canGenerate();
 show('engineOptions',!previewMode&&advanced);
 text('engineNote',codex?'':'Ouvre Codex et connecte-toi avec ChatGPT pour générer.');
 text('captureText',captureLabel());
 show('single',enabled);
 text('single',pendingPNG?'Préparer le prompt':'Capturer seulement');
 show('loadView',!previewMode);
 $('saveCamera').closest('label').hidden=previewMode||!!pendingPNG;
 show('generate',enabled);
 text('useInfo',previewMode?'Aucun envoi automatique. Copie le prompt et joins tes images dans la conversation ChatGPT.':
  !enabled?'Capture la vue et copie le prompt pour l’utiliser dans ChatGPT.':
  'La vue, les références et le prompt sont envoyés à OpenAI. Le rendu utilise ton quota ChatGPT.');
 if(!enabled&&!previewMode)$('engineOptions').open=true;
 if(item)$('manual').open=!enabled;
 ready();
}
$('engine').onchange=updateEngine;
function scene(open){
 show('pairing',!open);show('setup',!open);show('sessionBar',open);
 show('workspace',open);show('history',open&&!previewMode);
 show('unlink',open);show('help',false);
 text('unlink',previewMode?'Quitter l’import':'Déconnecter');
 show('verify',!previewMode);show('open',!previewMode);
 $('saveCamera').closest('label').hidden=previewMode;
 updateEngine();
}
let unavailableHint='';
function ready(){
 $('capture').disabled=previewMode?(working||reading):!canStart(pendingPNG?'import':'capture',canGenerate());
 $('single').disabled=$('capture').disabled;
 $('loadView').disabled=working||reading;
 $('importView').disabled=working||reading;
 const current=chosen();
 const tip=pendingPNG?'Vérifie la vue importée puis clique sur « '+captureLabel()+' ».':
   !current?(projects.length?'Choisis le projet à capturer dans la liste en haut de la page.':unavailableHint):
   current.window&&current.window!=='3DModel'?'Passe en 3D, puis clique sur « Vérifier ». Tu peux aussi importer une vue.':
   'Cadre ta vue 3D dans Archicad, puis clique sur « '+captureLabel()+' ».';
 $('empty').querySelector('p').textContent=tip;
 const camera=!current||pendingPNG||previewMode||current.perspective===false||!!(current.window&&current.window!=='3DModel');
 $('saveCamera').disabled=!!camera;
 if(camera)$('saveCamera').checked=false;
}
function lock(flag){
 working=flag;
 for(const id of ['verify','projects','change','controls','copy','open','prompt','dropResult','generate','unlink'])$(id).disabled=flag;
 document.querySelectorAll('.item').forEach(button=>button.disabled=flag);
 ready();
}
let others=[];
function project(){
 const active=chosen();
 $('state').removeAttribute('data-ok');show('help',false);
 if(!active){
  text('state','Choisis le projet à capturer');
  if(others.some(s=>s.state==='tapir')){text('help','Tapir non détecté dans un autre projet.');tapirLink();show('help',true);}
  ready();return;
 }
 text('state','Archicad '+active.ac+' · Tapir '+active.version);
 $('state').setAttribute('data-ok','');
 text('project',active.project);$('project').title=active.project;
 let hint='';
 if(active.window&&active.window!=='3DModel')hint='Active la fenêtre 3D dans Archicad puis clique sur « Vérifier ».';
 else if(active.perspective===false)hint='Vue parallèle. Passe en perspective et clique sur « Vérifier » pour ajouter une caméra.';
 else if(!active.window)hint='Assure-toi que la fenêtre 3D est active avant de capturer.';
 if(others.length)hint+=' Un autre projet est indisponible. Ferme les dialogues et vérifie Tapir.';
 if(hint){text('help',hint.trim());show('help',true);}
 if(others.some(s=>s.state==='tapir'))tapirLink();
 ready();
}
function tapirLink(){
 const link=document.createElement('a');
 link.href='https://archicad-api.com/downloads/';link.target='_blank';link.rel='noopener noreferrer';
 link.textContent='Télécharger Tapir pour Mac ou Windows';
 $('help').append(' ',link);
}
$('projects').onchange=()=>{$('saveCamera').checked=false;project();};
function showState(state){
 const previous=chosen()?.key;
 $('saveCamera').checked=false;
 projects=state.projects||[];others=state.unavailable||[];codex=!!state.codex;
 const wasAdvanced=advanced;
 advanced=state.connector==='3.0';
 if(!advanced)$('engine').value='codex';
 else if(!wasAdvanced)$('engine').value='luna';
 scene(true);
 $('state').removeAttribute('data-ok');
 const choose=projects.length>1||!!(others.length&&projects.length);
 show('projects',choose);show('project',!choose);
 lastMs=state.detectionMs;
 text('metrics','Détection en '+seconds(lastMs));
 if(projects.length){
  $('projects').replaceChildren(...projects.map((p,i)=>new Option(p.project+' · '+p.port,String(i))));
  const found=projects.findIndex(p=>p.key===previous);
  if(choose)$('projects').prepend(new Option('Choisis ton projet',''));
  $('projects').value=found>=0?String(found):choose?'':'0';
  project();
 }else{
  const archicad=state.ac?'Archicad '+state.ac:'Archicad';
  const msg={offline:'Ouvre un projet dans Archicad sur cet ordinateur, active la vue 3D puis clique sur « Vérifier ».',
   tapir:'Enregistre et quitte Archicad. Installe Tapir pour '+archicad+', rouvre ton projet en 3D et clique sur « Vérifier ».',
   blocked:state.message||'Autorise la connexion locale dans Codex puis clique sur « Vérifier ».',
   busy:state.message||'Ferme la boîte de dialogue ouverte dans Archicad et réessaie.'};
  unavailableHint='Clique sur « Importer une vue » pour partir d’une image déjà exportée.';
  text('state',state.state==='tapir'?archicad+' connecté':'Connecteur prêt');
  text('project',({tapir:'Tapir non détecté',offline:'Aucun projet connecté',busy:'Archicad occupé',blocked:'Accès local bloqué'})[state.state]);
  text('help',msg[state.state]);show('help',true);if(state.state==='tapir')tapirLink();
 }
 ready();
}
async function connect(){
 if(working)return;
 const first=!lib;session('paused','');
 lock(true);$('connect').disabled=true;
 show('siteHelp',false);
 $('connectState').classList.remove('error');
 text('connectState',localPanel?'Recherche du connecteur sur cet ordinateur…':'Connexion à ton ordinateur… Vérifie si le navigateur demande une autorisation d’accès au réseau local.');
 try{
  if(!first)await flushPrompt();
  const greeting=await request('connect');
  if(greeting.api!==2||!greeting.session)throw Error('Demande à Codex de vérifier l’installation d’Atelier Archicad.');
  if(token!==greeting.session)session('job','');
  token=greeting.session;session('session',token);
  const [state,next]=await Promise.all([request('status'),request('library')]);
  const old=lib?.root===next.root?item?.id:null;
  lib=next;previewMode=false;showState(state);
  feedback(next.missing?'Dossier inaccessible. Choisis un nouveau dossier.':'');
  select(lib.items.find(el=>el.id===old)||lib.items[0]);
  const pending=lib.pending||session('job');
  if(pending)await follow({jobId:pending},true);
 }catch(e){
  if(first&&!lib){
   $('connectState').classList.add('error');text('connectState',e.message);
   show('siteHelp',onSite&&!!e.connectionLost&&!policyBlocked);
  }else{
   projects=[];ready();text('state','Connexion à vérifier');$('state').removeAttribute('data-ok');
   show('help',true);text('help',e.message);
  }
 }finally{$('connect').disabled=false;lock(false);}
}
$('connect').onclick=connect;$('verify').onclick=connect;
$('unlink').onclick=async()=>{
 if(working)return;
 try{await flushPrompt();}catch(e){if(!confirm(e.message+' Quitter sans enregistrer ?'))return;}
 lock(true);
 if(token)await request('disconnect').catch(()=>{});
 session('session','');session('job','');token='';
 session('paused','1');item=null;working=false;location.reload();
};

// Conserver les liens objet des seules images de l’historique, sans inclure le jeton dans une URL.
const pictures=new Map();
const keyFor=(record,name,thumb)=>[lib.root,record.id,name,name==='rendu.png'?record.version:'',thumb].join('/');
function trimCache(){
 const used=new Set(lib.items.map(e=>lib.root+'/'+e.id+'/'));
 for(const [key,p] of pictures){
  if(![...used].some(head=>key.startsWith(head))||pictures.size>36){
   pictures.delete(key);p.then(url=>URL.revokeObjectURL(url)).catch(()=>{});
  }
 }
}
async function place(image,record,name,link=null,thumb=false){
 const key=keyFor(record,name,thumb);
 image.dataset.source=key;
 if(link)link.removeAttribute('href');
 if(!thumb)image.removeAttribute('src');
 try{
  if(!pictures.has(key)){
   const pending=previewMode?Promise.resolve(record.files[name]):
    request(thumb?'thumb':'image',{id:record.id,root:lib.root,name});
   pictures.set(key,pending.then(blob=>URL.createObjectURL(blob)));
  }
  const url=await pictures.get(key);
  if(image.dataset.source===key){
   image.src=url;
   if(link)link.href=url;
  }
 }catch(e){
  pictures.delete(key);
  if(image.dataset.source===key&&!thumb)detail('Image indisponible. '+e.message);
 }
}
const lazy=new IntersectionObserver(entries=>{
 for(const x of entries)if(x.isIntersecting){
  lazy.unobserve(x.target);
  if(x.target.isConnected)x.target.loadThumb?.();
 }
},{rootMargin:'120px'});
function drawLibrary(){
 lazy.disconnect();$('recent').replaceChildren();
 if(previewMode)return;
 text('path',lib.path.replace(/^\/Users\/[^/]+\//,'~/').replace(/^[A-Z]:\\Users\\[^\\]+\\/i,'~\\'));
 $('path').title=lib.path;
 if(!lib.items.length){
  const p=document.createElement('p');p.className='note';p.textContent='Les dix dernières captures de ce dossier apparaîtront ici.';
  $('recent').append(p);
 }
 for(const entry of lib.items){
  const b=document.createElement('button'),pic=new Image(),label=document.createElement('span');
  b.className='item';b.setAttribute('aria-current',entry.id===item?.id?'true':'false');
  b.title=entry.id+(entry.version?' · Vue et rendu':' · Vue seule');
  b.setAttribute('aria-label',b.title);b.disabled=working;
  pic.alt='';pic.loadThumb=()=>place(pic,entry,entry.version?'rendu.png':'vue-archicad.png',null,true);
  label.className='mono';label.textContent=stamp(entry,true);b.append(pic,label);
  if(entry.version)b.insertAdjacentHTML('beforeend','<span class="stamp"><svg><use href="#split"/></svg></span>');
  b.onclick=async()=>{
   if(working)return;
   try{await flushPrompt();feedback('');select(entry);$('viewer').scrollIntoView({block:'nearest'});}
   catch(e){detail(e.message);}
  };
  $('recent').append(b);lazy.observe(pic);
 }
}
function select(entry){
 item=entry||null;detail('');
 if(!previewMode&&!session('job')){
  if(item?.timing)metrics(item.timing);
  else text('metrics','Détection en '+seconds(lastMs));
 }
 show('empty',!item);show('tools',!!item);show('content',!!item);
 $('viewer').classList.toggle('pending',!!item&&!item.version);
 text('when',item&&!previewMode?stamp(item):'');
 drawLibrary();trimCache();
 if(!item){text('viewTitle','Aperçu');$('prompt').value='';return;}
 const done=!!item.version;
 text('viewTitle',done?'Avant / après':previewMode||item.timing?.importMs!=null?'Vue importée':'Vue enregistrée');
 show('modes',done);show('toggle',done);show('saveResult',done);
 show('transfer',!done);$('toggle').setAttribute('aria-expanded','false');
 $('stage').classList.toggle('both',done);mode(false);
 $('swipe').value='500';move();
 text('dimensions','');$('before').onload=dimensions;$('after').onload=dimensions;
 $('after').dataset.source='';$('after').removeAttribute('src');
 if(done)place($('after'),item,'rendu.png',$('saveResult'));
 place($('before'),item,'vue-archicad.png');
 $('prompt').value=item.prompt;
 text('generateText',done?'Générer une variante':'Générer le rendu');
 $('manual').open=!canGenerate();
 text('saveState','');text('dropTitle',done?'Remplacer le rendu':'Déposer le rendu');
 $('savedRefs').replaceChildren();
 for(const name of item.refs){
  const link=document.createElement('a'),img=new Image();
  link.className='thumb';link.download=name;
  img.alt=name;img.title=name;place(img,item,name,link);
  link.append(img);$('savedRefs').append(link);
 }
 text('fileList',[previewMode?sourceFile.name:'vue-archicad.png',...item.refs].join(' · '));
}
function dimensions(){
 const a=$('before'),b=$('after');
 if(!a.naturalWidth||!item)return;
 $('stage').style.setProperty('--ratio',a.naturalWidth/a.naturalHeight);
 const px=img=>img.naturalWidth+' × '+img.naturalHeight;
 const different=item.version&&b.naturalWidth&&Math.abs(a.naturalWidth/a.naturalHeight-b.naturalWidth/b.naturalHeight)>.012;
 text('dimensions',px(a)+(item.version&&b.naturalWidth?'  /  '+px(b):'')+' px'+(different?' · Proportions différentes':''));
}
function info(){return {id:item.id,root:lib.root};}
function flushPrompt(){
 clearTimeout(saveTimer);
 const entry=item;
 if(!entry||$('prompt').value===entry.prompt)return saving;
 const payload={...info(),prompt:$('prompt').value};
 if(previewMode){entry.prompt=payload.prompt;text('saveState','Dans cet onglet');return Promise.resolve();}
 saving=saving.catch(()=>{}).then(async()=>{
  if(entry.prompt===payload.prompt)return;
  await request('prompt',payload);
  entry.prompt=payload.prompt;
  if(entry===item&&$('prompt').value===payload.prompt)text('saveState','Enregistré');
 });
 return saving;
}
$('prompt').oninput=()=>{
 text('saveState','Modification…');clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>flushPrompt().catch(e=>{text('saveState','Non enregistré');detail(e.message);}),360);
};
window.addEventListener('beforeunload',e=>{
 if(item&&$('prompt').value!==item.prompt&&!previewMode){e.preventDefault();e.returnValue='';}
});
$('copy').onclick=async()=>{
 try{
  if(!$('prompt').value.trim())throw Error('Complète le prompt.');
  await navigator.clipboard.writeText($('prompt').value);
  detail('Prompt copié. Joins la vue en premier, puis tes références dans ChatGPT.');
 }catch{$('prompt').focus();$('prompt').select();detail('Prompt sélectionné. Copie-le avec ⌘C sur Mac ou Ctrl+C sous Windows.');}
};
$('open').onclick=async()=>{
 try{await flushPrompt();await request('open',info());}catch(e){detail(e.message);}
};
$('change').onclick=async()=>{
 if(working)return;
 lock(true);feedback('Choisis le dossier de destination sur cet ordinateur.');
 try{
  await flushPrompt();
  const next=await request('folder');
  if(next.root!==lib?.root){
   lib=next;select(lib.items[0]);feedback('Les prochaines captures seront enregistrées dans le dossier choisi.');
  }else feedback('');
 }catch(e){feedback(e.message);}
 finally{lock(false);}
};

function remember(entry){
 lib.items=[entry,...lib.items.filter(x=>x.id!==entry.id)].slice(0,10);
 select(entry);
}
function metrics(job){
 const parts=[];
 if(job.importMs!=null)parts.push('Import '+seconds(job.importMs));
 if(job.captureMs!=null)parts.push('Capture '+seconds(job.captureMs));
 if(job.cameraMs!=null)parts.push('Caméra '+seconds(job.cameraMs));
 if(job.promptMs!=null)parts.push('Prompt IA '+seconds(job.promptMs));
 if(job.preparationMs!=null){
  parts.push((job.engine==='luna'?'Préparation Luna ':'Préparation Codex ')+seconds(job.preparationMs));
  if(job.imageMs!=null)parts.push('Image '+seconds(job.imageMs));
 }else if(job.generationMs!=null)parts.push((job.engine&&job.engine!=='codex'&&job.engine!=='luna'?'Rendu ':'Codex ')+seconds(job.generationMs));
 if(job.generationMs&&job.totalMs)parts.push('Total '+seconds(job.totalMs));
 text('metrics',parts.join(' · '));
}
function reportJob(job){
 text('phase',job.phase||'Suivi du rendu');
 text('elapsed',seconds(job.elapsedMs||0));
 metrics(job);
 if(job.item&&(job.item.id!==item?.id||job.item.version!==item?.version)){
  remember(job.item);
  $('viewer').scrollIntoView({block:'nearest'});
 }
 if(job.message)feedback(job.message);
}
async function follow(job,resuming=false){
 session('job',job.jobId);show('progress',true);
 text('captureText',resuming?'Reprise du suivi…':'Traitement en cours…');
 let start=performance.now();
 const clock=setInterval(()=>text('elapsed',seconds(performance.now()-start)),200);
 try{
  while(true){
   start=performance.now()-(job.elapsedMs||0);
   reportJob(job);
   if(job.done){
    session('job','');
    if(job.error)throw Error(job.error);
    detail(job.item?.version?'Rendu enregistré. Fais glisser la poignée pour comparer.':'Vue enregistrée. Tu peux modifier le prompt avant de générer.');
    return;
   }
   if(!resuming&&job.revision==null)await new Promise(resolve=>setTimeout(resolve,job.item||job.launchMs!=null?480:170));
   resuming=false;
   try{job=await request('job',{jobId:job.jobId,revision:job.revision,known:item?.id});}
   catch(e){
    if(e.message.startsWith('Traitement introuvable'))session('job','');
    throw Error(e.message+' Vérifie l’historique avant de relancer.');
   }
  }
 }finally{
  clearInterval(clock);show('progress',false);
  text('captureText',captureLabel());
 }
}
async function run(action,generate){
 if(working||reading||!lib)return;
 if(previewMode){updateImport();return;}
 if(action==='capture'&&pendingPNG)action='import';
 if(!canStart(action,generate)){
  detail(action==='generate'&&item&&!$('prompt').value.trim()?'Écris un prompt pour générer ton rendu.':'Vérifie la connexion et le moteur sélectionné.');
  return;
 }
 const active=chosen();
 lock(true);feedback('');detail('');
 try{
  await flushPrompt();
  const jobId=uuid();
  const payload=action==='generate'?{jobId,...info(),version:item.version,prompt:item.prompt}:
    {jobId,root:lib.root,level:$('level').valueAsNumber,notes:simpleNotes($('notes').value.trim()),generate};
  const files=action==='generate'?[]:refs.map(x=>x.file);
  if(action==='capture'){
   Object.assign(payload,{port:active.port,key:active.key,camera:$('saveCamera').checked});
   $('saveCamera').checked=false;
  }
  if(action==='import')files.unshift(pendingPNG);
  if(generate)payload.engine=$('engine').value;
  text('captureText',action==='capture'?'Capture en cours…':'Rendu en cours…');
  session('job',jobId);
  let job;
  try{job=await request(action,payload,files);}
  catch(e){
   if(!e.connectionLost)session('job','');
   throw e;
  }
  await follow(job);
  if(action==='import')clearImport();
 }catch(e){if(item)detail(e.message);else feedback(e.message);}
 finally{lock(false);text('captureText',captureLabel());}
}
$('capture').onclick=()=>run('capture',canGenerate());
$('single').onclick=()=>run('capture',false);
$('generate').onclick=()=>run('generate',true);

bindDrop('dropResult','renderInput',async files=>{
 if(files.length!==1||!item)throw Error('Dépose une seule image pour le rendu.');
 if(item.version&&!confirm('Remplacer le rendu pour cette vue ?'))return;
 lock(true);detail('Lecture de l’image…');
 try{
  await flushPrompt();
  const png=await asPNG(files[0]);
  if(png.size>64*1024*1024)throw Error('Le rendu dépasse 64 Mo après conversion.');
  if(previewMode){item.files['rendu.png']=png;item.version=uuid();}
  else Object.assign(item,await request('render',{...info(),version:item.version},[png]));
  select(item);detail(previewMode?'Comparaison disponible dans cet onglet.':'Rendu enregistré dans '+item.id+'/rendu.png');
  $('viewer').scrollIntoView({block:'nearest'});
 }finally{lock(false);}
},detail);

function importPrompt(){
 const rules=refs.length?[
 'Follow the references for all visible finishes, furniture, colors and lighting.',
 'Prioritize the references but keep the material boundaries in the original.',
 'Keep the main surfaces and use the references for furnishings, colors and details.',
 'Keep the materials and colors of the original. Use references for textures and atmosphere.',
 'Preserve every visible material and furnishing of the original. Match only the lighting of the references.'
 ]:[
 'Follow my directions for materials and furnishings.',
 'Use my finishes, keeping the original material boundaries.',
 'Retain the major materials and refine the furnishing and lighting.',
 'Keep original colors and materials and refine only finish quality and atmosphere.',
 'Vary only the light. Match every material and furnishing.'
 ];
 return [
 'Create a photorealistic architectural photograph by editing image 1. Keep all geometry, openings, levels, camera position, framing and aspect ratio unchanged.',
 rules[$('level').valueAsNumber],refs.length?'Use images 2 to '+(refs.length+1)+' only as references.':'',
 simpleNotes($('notes').value.trim()),'Use realistic shadows, textures and reflections. Omit CAD markings, text and watermarks.'
 ].filter(Boolean).join('\n\n');
}
function updateImport(){
 clearTimeout(saveTimer);
 const prev=item,files={'vue-archicad.png':sourceFile};
 const names=refs.map(({file},i)=>{
  const name='reference-'+(i+1)+'.'+file.type.split('/')[1];files[name]=file;return name;
 });
 if(prev?.version)files['rendu.png']=prev.files['rendu.png'];
 const draft={id:uuid(),version:prev?.version||'',refs:names,prompt:importPrompt(),files};
 lib.items=[];remember(draft);
 if(draft.version)$('toggle').click();
 text('saveState','Dans cet onglet');
}
bindDrop('importView','viewFile',async files=>{
 const img=await decode(files[0],64);URL.revokeObjectURL(img.src);
 previewMode=true;codex=false;sourceFile=files[0];
 lib={root:'import',items:[],path:''};scene(true);
 text('state','Import manuel');text('project',sourceFile.name);
 text('metrics','Images conservées dans cet onglet');
 updateImport();ready();
},msg=>text('connectState',msg));

// Ces deux actions ne lancent ni capture, ni écriture de caméra, ni génération.
function integrate(){
 const registry=document.modelContext;
 if(!registry?.registerTool)return;
 const register=(name,description,properties,execute)=>{
  try{
   Promise.resolve(registry.registerTool({name,description,inputSchema:{type:'object',properties,additionalProperties:false},
    execute:async input=>({content:[{type:'text',text:JSON.stringify(execute(input))}]})})).catch(()=>{});
  }catch{}
 };
 register('atelier_etat','Lire le mode, la version de Tapir et le traitement visible dans Atelier Archicad.',{},()=>({
   connected:!!token&&projects.length>0,mode:previewMode?'import':projects.length?'archicad':'attente',
   status:$('state').textContent,activity:!$('progress').hidden?$('phase').textContent:working?'vérification':'prêt',metrics:$('metrics').textContent,
   view:!!item,result:!!item?.version
 }));
 register('atelier_preparer','Régler les indications et la fidélité pour la prochaine capture. Ne lance pas le rendu.',
  {notes:{type:'string',maxLength:6000},level:{type:'integer',minimum:0,maximum:4}},input=>{
   if(working||$('workspace').hidden)return {ok:false,reason:'Ouvre un projet et attends la fin du traitement.'};
   if(typeof input.notes==='string'){$('notes').value=input.notes.slice(0,6000);$('notes').dispatchEvent(new Event('input'));}
   if(Number.isInteger(input.level)&&input.level>=0&&input.level<=4)setLevel(input.level);
   return {ok:true,level:$('levelName').textContent};
  });
}
integrate();
// Pour un nouveau site, laisser la personne lancer la première connexion.
// Une session autorisée peut être reprise sans imposer une deuxième navigation.
async function startFromSite(){
 if(session('paused'))return;
 const permission=await localPermission();
 if(working||reading||lib||previewMode)return;
 if(permission==='granted'||(permission==='unknown'&&token))return connect();
 if(permission==='denied'){
  text('connectState','L’accès au réseau local est bloqué dans ce navigateur. Tu peux importer une vue ici ou vérifier l’autorisation de ce site.');
  show('siteHelp',onSite);
 }
}
startFromSite();
