'use strict';
/* Solo lee la carpeta elegida. Nada sale del dispositivo ni se escribe en la carpeta. */
const $=s=>document.querySelector(s),te=new TextEncoder(),td=new TextDecoder();
const CH=4*1024*1024,B=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

/* ---------- Conversor ---------- */
const U={mm:1,cm:10,pul:25.4,pie:304.8};
function conv(id){
  const v=parseFloat($('#'+id).value.replace(',','.')),mm=v*U[id],ok=Number.isFinite(mm);
  for(const k in U)if(k!==id)$('#'+k).value=ok?String(+(mm/U[k]).toFixed(4)):'';
  let t='';
  if(ok&&mm>=0){let n=Math.round(mm/25.4*16),d=16;const e=Math.floor(n/16);n%=16;while(n&&n%2===0){n/=2;d/=2}
    t=`Fracción más cercana: ${e||!n?e:''}${n?(e?' ':'')+n+'/'+d:''} pulgadas`}
  $('#frac').textContent=t;
}
for(const k in U)$('#'+k).addEventListener('input',()=>conv(k));
conv('mm');
{ // mantener presionado el título: aparece la entrada
  let t=0;const h=$('#titulo'),fin=()=>clearTimeout(t);
  h.addEventListener('pointerdown',()=>{fin();t=setTimeout(async()=>{$('#conv').hidden=true;$('#entrar').hidden=false;
    $('#otra').hidden=!(await guardada().catch(()=>null));},1200)});
  for(const e of['pointerup','pointercancel','pointerleave'])h.addEventListener(e,fin);
  h.addEventListener('contextmenu',e=>e.preventDefault());
}

/* ---------- Carpeta (Chrome recuerda cuál es; no se guarda ninguna clave) ---------- */
function db(modo,fn){return new Promise((res,rej)=>{
  const o=indexedDB.open('medidas',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>rej(o.error);
  o.onsuccess=()=>{const d=o.result,t=d.transaction('k',modo),r=fn(t.objectStore('k'));t.oncomplete=()=>{d.close();res(r.result)};t.onerror=()=>{d.close();rej(t.error)}};
})}
const guardada=()=>db('readonly',s=>s.get('dir'));
let F=null;   // {nombres:[], archivo:async nombre=>File|null}
async function tomarCarpeta(nueva){
  if(!window.showDirectoryPicker){
    if(F&&!nueva)return;
    const fs=await new Promise(res=>{const i=$('#dirInput');i.value='';i.onchange=()=>res([...i.files]);i.oncancel=()=>res([]);i.click()});
    if(!fs.length)throw Error('No elegiste carpeta.');
    const m=new Map(fs.map(f=>[f.name,f]));F={nombres:[...m.keys()],archivo:async n=>m.get(n)||null};return;
  }
  let d=nueva?null:await guardada().catch(()=>null);
  if(d&&await d.queryPermission({mode:'read'})!=='granted'&&await d.requestPermission({mode:'read'})!=='granted')throw Error('Falta el permiso para leer la carpeta.');
  if(!d){
    try{d=await showDirectoryPicker({mode:'read'})}catch(e){throw Error(e.name==='AbortError'?'No elegiste carpeta.':'No se pudo usar esa carpeta.')}
    await db('readwrite',s=>s.put(d,'dir')).catch(()=>{});
  }
  F={nombres:null,dir:d,archivo:async n=>{try{return await(await d.getFileHandle(n)).getFile()}catch(e){if(e.name==='NotFoundError')return null;throw e}}};
}
async function indice(){
  if(!F.nombres){F.nombres=[];try{for await(const n of F.dir.keys())F.nombres.push(n)}catch(e){throw Error('No encontré la carpeta. Elígela otra vez.')}}
  const g=new Map();
  for(const n of F.nombres){const m=/^bv-indice-(\d+)-(\d+)-(\d+)\.bvi$/.exec(n);if(!m)continue;if(!g.has(m[1]))g.set(m[1],{n:+m[3],p:{}});g.get(m[1]).p[m[2]]=n}
  for(const ts of[...g.keys()].sort((a,b)=>b-a)){
    const x=g.get(ts),bs=[];
    for(let k=1;k<=x.n;k++){const f=x.p[k]&&await F.archivo(x.p[k]);if(!f)break;bs.push(f)}
    if(bs.length!==x.n)continue;
    try{const h=JSON.parse(await new Blob(bs).text());if(h.formato==='boveda-partido'&&h.v===1&&h.llave.tipo==='clave+codigo')return h}catch(e){}
  }
  throw Error('En esa carpeta no hay un respaldo partido completo.');
}

/* ---------- Descifrar ---------- */
let K=null,L=[],X=new Map(),org={cats:[],map:{}},REP=new Map();
const dec=async(k,iv,ct,aad)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:te.encode(aad)},k,ct));
async function llave(h,clave,cod){
  const pw=te.encode((clave.normalize('NFC').trim()+'\0'+cod).normalize('NFC'));
  const b=await crypto.subtle.importKey('raw',pw,'PBKDF2',false,['deriveKey']);
  const kek=await crypto.subtle.deriveKey({name:'PBKDF2',salt:B(h.kdf.salt),iterations:h.kdf.iter,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['decrypt']);
  let raw;try{raw=await dec(kek,B(h.llave.iv),B(h.llave.ct),'boveda/respaldo/v2')}catch(e){throw Error('La clave o el código no coinciden.')}
  const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);raw.fill(0);return k;
}
// Un pedazo de un archivo del respaldo; si falta o está incompleto, se rehace con su archivo de reparación
const arreglados=new Map();
async function rehacer(p){
  const g=REP.get(p.f);if(!g)throw Error('falta');
  const f=await F.archivo(g.f);if(!f||f.size!==g.len)throw Error('falta');
  const acc=new Uint8Array(await f.arrayBuffer());
  for(let i=0;i<g.de.length;i++){if(g.de[i]===p.f)continue;const o=await F.archivo(g.de[i]);if(!o||o.size!==g.lens[i])throw Error('falta');
    const u=new Uint8Array(await o.arrayBuffer());for(let k=0;k<u.length;k++)acc[k]^=u[k]}
  return acc.slice(0,p.len);
}
async function bloque(e,b){
  let i=0,o=0;const lens=e.t?[e.t.len,...e.c.map(c=>c.len)]:e.c.map(c=>c.len);
  for(const p of e.p){
    if(b>=i+p.n){i+=p.n;continue}
    for(;i<b;i++)o+=lens[i];
    if(!arreglados.has(p.f)){
      const f=await F.archivo(p.f);
      if(f&&f.size===p.len)return f.slice(o,o+lens[b]).arrayBuffer();
      if(arreglados.size>3)arreglados.delete(arreglados.keys().next().value);
      arreglados.set(p.f,rehacer(p));arreglados.get(p.f).catch(()=>arreglados.delete(p.f));
    }
    return(await arreglados.get(p.f)).subarray(o,o+lens[b]);
  }
  throw Error('falta');
}
const mini=async x=>x.e.t?dec(K,B(x.e.t.iv),await bloque(x.e,0),'t|'+x.id):null;
const memo=new Map();   // últimos bloques descifrados (4 MB cada uno)
function trozo(x,i){
  const k=x.id+i;if(memo.has(k)){const v=memo.get(k);memo.delete(k);memo.set(k,v);return v}
  const n=x.e.c.length,pr=bloque(x.e,i+(x.e.t?1:0)).then(ct=>dec(K,B(x.e.c[i].iv),ct,`c|${x.id}|${i}|${i===n-1?1:0}`));
  memo.set(k,pr);pr.catch(()=>memo.delete(k));if(memo.size>8)memo.delete(memo.keys().next().value);return pr;
}
const tam=x=>x.e.c.reduce((s,c)=>s+c.len-16,0);
async function completo(x,tipo){const bs=[];for(let i=0;i<x.e.c.length;i++)bs.push(await trozo(x,i));return new Blob(bs,{type:tipo||x.m.type})}

/* ---------- Videos por pedazos ---------- */
let SWok=false;
if('serviceWorker'in navigator){
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{SWok=true}).catch(()=>{});
  navigator.serviceWorker.addEventListener('message',async ev=>{
    const p=ev.ports[0],{id,a,b}=ev.data;
    try{
      const x=X.get(id);if(!x||!K)throw 0;
      const size=tam(x);if(a>=size)return p.postMessage({fuera:1,size});
      const u=await trozo(x,Math.floor(a/CH)),o=a%CH,buf=u.slice(o,b<0?undefined:Math.min(u.length,o+b-a+1)).buffer;
      p.postMessage({a,size,buf,type:tipoVideo(x)},[buf]);
    }catch(e){p.postMessage(null)}
  });
}
const tipoVideo=x=>x.m.type==='video/quicktime'?'video/mp4':x.m.type;

/* ---------- Entrar ---------- */
const esVid=x=>/^video\//.test(x.m.type||''),esImg=x=>/^image\//.test(x.m.type||'');
let ocupado=false;
async function entrar(nueva){
  if(ocupado)return;const msg=t=>$('#msg').textContent=t;
  if(!nueva&&(!$('#k1').value||!$('#k2').value))return msg('Escribe la clave y el código.');
  ocupado=true;$('#abrir').disabled=true;
  try{
    await tomarCarpeta(nueva);$('#otra').hidden=false;
    if(nueva&&(!$('#k1').value||!$('#k2').value))return msg('Carpeta elegida. Escribe la clave y el código.');
    msg('Abriendo…');
    const h=await indice(),k=await llave(h,$('#k1').value,$('#k2').value);
    const l=[];
    for(let i=0;i<h.items.length;i+=200)
      l.push(...await Promise.all(h.items.slice(i,i+200).map(async e=>{try{return{id:e.id,e,m:JSON.parse(td.decode(await dec(k,B(e.m.iv),B(e.m.ct),'m|'+e.id)))}}catch(_){return null}})));
    try{if(h.org)org=JSON.parse(td.decode(await dec(k,B(h.org.iv),B(h.org.ct),'boveda/organizar/v1')))}catch(e){}
    K=k;L=l.filter(x=>x&&(esVid(x)||esImg(x))).sort((a,b)=>(b.m.mtime||0)-(a.m.mtime||0));X=new Map(L.map(x=>[x.id,x]));
    for(const g of h.rep)for(const n of g.de)REP.set(n,g);
    $('#k1').value=$('#k2').value='';msg('');$('#entrar').hidden=true;$('#app').hidden=false;inicio();
  }catch(e){msg(e.message||'No se pudo abrir.')}
  finally{ocupado=false;$('#abrir').disabled=false}
}
$('#abrir').onclick=()=>entrar(false);$('#otra').onclick=()=>entrar(true);
$('#k1').onkeydown=e=>{if(e.key==='Enter')$('#k2').focus()};$('#k2').onkeydown=e=>{if(e.key==='Enter')entrar(false)};
// Cerrar = recargar: se borra de la memoria la llave y todo lo descifrado
const cerrar=()=>{K=null;document.documentElement.hidden=true;location.reload()};
$('#cerrar').onclick=cerrar;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&K)cerrar()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

/* ---------- Cuadros y cuadrícula ---------- */
const urls=new Map();let cola=[],activas=0;
const ver=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){ver.unobserve(e.target);cola.push(e.target)}bombea()},{rootMargin:'300px'});
function bombea(){while(activas<6&&cola.length){const im=cola.pop();if(!im.isConnected)continue;activas++;
  urlMini(X.get(im.dataset.id)).then(u=>{if(u)im.src=u;else im.hidden=true}).catch(()=>{im.hidden=true}).finally(()=>{activas--;bombea()})}}
async function urlMini(x){if(urls.has(x.id))return urls.get(x.id);const u=await mini(x);if(!u)return null;const s=URL.createObjectURL(new Blob([u],{type:'image/jpeg'}));urls.set(x.id,s);return s}
const dur=s=>{s=Math.round(s||0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function cuadro(x){const s=document.createElement('span');s.className='tn';if(x){const i=new Image();i.alt='';i.dataset.id=x.id;s.append(i);ver.observe(i)}return s}
const catDe=x=>{const c=org.map[x.id];return org.cats.some(k=>k.id===c)?c:null};
let lista=[];
function inicio(){
  $('#grid').hidden=true;$('#grid').replaceChildren();$('#atras').hidden=$('#azar').hidden=true;$('#cats').hidden=false;$('#tit').textContent='';
  const box=$('#cats');box.replaceChildren();
  for(const c of[...org.cats,{id:null,name:'Sin categoría'}]){
    const xs=L.filter(x=>catDe(x)===c.id);if(!xs.length)continue;
    const b=document.createElement('button'),n=document.createElement('b'),s=document.createElement('small');
    n.textContent=c.name;s.textContent=xs.length;
    b.append(cuadro(xs.find(x=>x.id===c.cover&&x.e.t)||xs.find(x=>x.e.t)),n,s);b.onclick=()=>{history.pushState({v:1},'');categoria(c.name,xs)};box.append(b);
  }
  if(!box.children.length)box.textContent='Este respaldo no tiene fotos ni videos.';
}
function categoria(nombre,xs){
  lista=xs;$('#cats').hidden=true;$('#grid').hidden=false;$('#atras').hidden=$('#azar').hidden=false;$('#tit').textContent=nombre;scrollTo(0,0);
  $('#grid').replaceChildren(...xs.map((x,i)=>{const b=document.createElement('button'),c=cuadro(x);b.setAttribute('aria-label',(esVid(x)?'Video ':'Foto ')+(i+1));
    if(esVid(x)){const d=document.createElement('span');d.className='dur';d.textContent='▶ '+(x.m.dur?dur(x.m.dur):'');c.append(d)}
    b.append(c);b.onclick=()=>abrirFeed(xs,i);return b}));
}
$('#atras').onclick=()=>history.back();
$('#azar').onclick=()=>{const a=[...lista];for(let i=a.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}abrirFeed(a,0)};
addEventListener('popstate',()=>{if(!K)return;if(!$('#feed').hidden)cerrarFeed();else if(!$('#grid').hidden)inicio()});

/* ---------- Ver a pantalla completa, deslizando ---------- */
let V=null;const feed=$('#feed');
function abrirFeed(xs,i){
  history.pushState({v:2},'');V={xs,i:-1,hojas:new Map()};
  feed.replaceChildren(...xs.map(()=>document.createElement('section')));feed.hidden=$('#fx').hidden=false;document.body.style.overflow='hidden';
  feed.scrollTo({top:i*feed.clientHeight,behavior:'instant'});ir(i);
}
function cerrarFeed(){for(const h of V.hojas.values())h.quitar();V=null;feed.hidden=$('#fx').hidden=true;feed.replaceChildren();document.body.style.overflow='';memo.clear()}
$('#fx').onclick=()=>history.back();
feed.addEventListener('scroll',()=>{if(V){const i=Math.round(feed.scrollTop/feed.clientHeight);if(i!==V.i)ir(i)}},{passive:true});
function ir(i){
  if(i<0||i>=V.xs.length)return;V.i=i;
  for(const[k,h]of V.hojas)if(k<i-1||k>i+2){h.quitar();V.hojas.delete(k)}
  for(const k of[i,i+1,i+2,i-1])if(k>=0&&k<V.xs.length&&!V.hojas.has(k))V.hojas.set(k,hoja(V.xs[k],feed.children[k]));
  for(const[k,h]of V.hojas)h.activa(k===i);
}
function hoja(x,sec){
  let vivo=true,url=null,vid=null,act=false;const im=new Image();im.alt='';sec.append(im);
  urlMini(x).then(u=>{if(vivo&&u&&!im.src)im.src=u}).catch(()=>{});
  const aviso=t=>{if(!vivo||sec.querySelector('p'))return;const p=document.createElement('p');p.textContent=t;sec.append(p)};
  const toca=()=>{if(act&&vid)vid.play().catch(()=>{vid.muted=true;vid.play().catch(()=>{})})};
  if(esVid(x)){
    vid=document.createElement('video');vid.loop=vid.playsInline=true;vid.preload='auto';vid.disableRemotePlayback=true;
    const r=document.createElement('input');r.type='range';r.min=0;r.max=1000;r.value=0;r.setAttribute('aria-label','Avance');
    vid.onloadeddata=()=>vid.classList.add('on');
    vid.ontimeupdate=()=>{if(vid.duration)r.value=vid.currentTime/vid.duration*1000};
    r.oninput=()=>{if(vid.duration)vid.currentTime=r.value/1000*vid.duration};
    vid.onclick=()=>vid.paused?toca():vid.pause();
    vid.onerror=()=>{if(vivo){vid.classList.remove('on');aviso('Chrome no pudo abrir este video.')}};
    if(SWok&&navigator.serviceWorker.controller?.scriptURL===new URL('sw.js',location).href)vid.src='v/'+x.id;
    else completo(x,tipoVideo(x)).then(b=>{if(vivo){vid.src=url=URL.createObjectURL(b);toca()}}).catch(()=>aviso('No se pudo leer este video.'));
    sec.append(vid,r);
  }else completo(x).then(b=>{if(!vivo)return;url=URL.createObjectURL(b);const g=new Image();g.alt='';g.onload=()=>{if(vivo)im.replaceWith(g)};g.onerror=()=>aviso('Chrome no puede abrir este tipo de foto; esta es la vista previa.');g.src=url})
    .catch(()=>aviso('No se pudo leer esta foto.'));
  return{activa(a){if(a===act)return;act=a;if(!vid)return;if(a)toca();else{vid.pause();if(vid.readyState)vid.currentTime=0}},
    quitar(){vivo=false;if(vid){vid.pause();vid.removeAttribute('src');vid.load()}if(url)URL.revokeObjectURL(url);sec.replaceChildren()}};
}
