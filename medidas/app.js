'use strict';
'use strict';
const VERSION='1.7.5 web';
const EMBED=(()=>{try{return window.top!==window}catch(e){return true}})();
const AND=null;
const nat=(f,v)=>{if(f==='ocupado')pantalla(v)};
const CH=4*1024*1024, ITER=600000;
const AAD_KEY='boveda/llave/v1',AAD_CODE='boveda/codigo/v1',AAD_ORG='boveda/organizar/v1',AAD_BK='boveda/respaldo/v2';
const MAGIC=[66,79,86,69,68,65,0,1];
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const te=new TextEncoder(), td=new TextDecoder();
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const hex=u=>[...u].map(b=>b.toString(16).padStart(2,'0')).join('');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const B64={
  enc(u){u=new Uint8Array(u);if(u.toBase64)return u.toBase64();let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)},
  dec(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
};
const ICON={
  play:'<svg class="i" viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/></svg>',
  check:'<svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  trash:'<svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/></svg>',
  zoom:'<svg class="i" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/></svg>',
  plus:'<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  folder:'<svg class="i" viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>',
  eye:'<svg class="i" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff:'<svg class="i" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg>'
};

/* ---------------- Formato de texto ---------------- */
const fmtDate=(t,withTime)=>{try{return new Intl.DateTimeFormat('es-MX',withTime?{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'}:{day:'numeric',month:'long',year:'numeric'}).format(new Date(t))}catch(e){return new Date(t).toLocaleString()}};
const fmtShort=t=>{try{const d=new Date(t);return new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',year:'numeric'}).format(d).replace(/\./g,'')+', '+new Intl.DateTimeFormat('es-MX',{hour:'numeric',minute:'2-digit'}).format(d)}catch(e){return fmtDate(t,true)}};
const fmtMonth=t=>{const s=new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric'}).format(new Date(t));return s.charAt(0).toUpperCase()+s.slice(1)};
const fmtSize=n=>{if(n<1024)return n+' bytes';const u=['KB','MB','GB','TB'];let i=-1;do{n/=1024;i++}while(n>=1024&&i<u.length-1);return(n>=100?n.toFixed(0):n>=10?n.toFixed(1):n.toFixed(2)).replace(/\.0+$/,'').replace(/(\.\d)0$/,'$1')+' '+u[i]};
const fmtDur=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const plural=(n,a,b)=>n+' '+(n===1?a:b);
const isVid=m=>/^video\//.test(m.type||'');
const isImg=m=>/^image\//.test(m.type||'');
const kindOf=m=>isVid(m)?'video':isImg(m)?'foto':'archivo';
function guessType(name){
  const e=(name.split('.').pop()||'').toLowerCase();
  return {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',heic:'image/heic',heif:'image/heif',avif:'image/avif',bmp:'image/bmp',
    mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm','3gp':'video/3gpp',mkv:'video/x-matroska'}[e]||'application/octet-stream';
}

/* ---------------- Cifrado ---------------- */
const C={
  native:false,
  init(){
    try{this.native=!!(window.crypto&&crypto.subtle&&typeof crypto.subtle.encrypt==='function'&&crypto.getRandomValues)}catch(e){this.native=false}
    if(!this.native&&!window.BovedaJS)throw new Error('sin cifrado');
  },
  async kek(pw,salt,iter){
    const p=te.encode(pw.normalize('NFC'));
    if(this.native){
      const base=await crypto.subtle.importKey('raw',p,'PBKDF2',false,['deriveKey']);
      return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    }
    return BovedaJS.pbkdf2Async(BovedaJS.sha256,p,salt,{c:iter,dkLen:32,asyncTick:25});
  },
  async key(raw){
    if(this.native)return crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
    return new Uint8Array(raw);
  },
  async enc(key,data,aad){
    const iv=rnd(12),ad=te.encode(aad);
    const ct=this.native
      ?new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:ad},key,data))
      :BovedaJS.gcm(key,iv,ad).encrypt(new Uint8Array(data));
    return {iv,ct};
  },
  async dec(key,iv,ct,aad){
    ct=await ct;
    const ad=te.encode(aad);
    if(this.native)return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:ad},key,ct));
    return BovedaJS.gcm(key,iv,ad).decrypt(new Uint8Array(ct));
  }
};
const aadMeta=id=>'m|'+id, aadThumb=id=>'t|'+id, aadChunk=(id,i,n)=>'c|'+id+'|'+i+'|'+(i===n-1?1:0);

/* ---------------- Almacenamiento: la carpeta del respaldo partido ----------------
   Mismo formato que la app 1.7. Solo se agregan archivos y un índice nuevo por cada cambio; los índices que
   escribió la app no se borran. Al borrar algo: primero se guarda el índice sin eso y después se borran sus partes. */
const PZ_MAX=9000000,PZ_GRUPO=10,PZ_IDX=/^bv-indice-(\d+)-(\d+)-(\d+)\.bvi$/;
// Lo poco que recuerda el navegador: la carpeta, tus ajustes y la llave cerrada con tu clave
const KV={
  tx(modo,fn){return new Promise((res,rej)=>{
    const o=indexedDB.open('medidas',1);o.onupgradeneeded=()=>o.result.createObjectStore('k');o.onerror=()=>rej(o.error);
    o.onsuccess=()=>{const d=o.result,t=d.transaction('k',modo),r=fn(t.objectStore('k'));t.oncomplete=()=>{d.close();res(r.result)};t.onerror=()=>{d.close();rej(t.error)}};
  })},
  get(k){return this.tx('readonly',s=>s.get(k)).catch(()=>undefined)},
  set(k,v){return this.tx('readwrite',s=>s.put(v,k)).catch(()=>{})},
  clear(){return this.tx('readwrite',s=>s.clear()).catch(()=>{})}
};
/* (1.7.5) Copia de las miniaturas en el navegador, para no pedirlas a la carpeta cada vez (eso es lo lento en el teléfono).
   Se guardan TAL COMO están en la carpeta: cifradas. Sin la clave no se pueden ver. «Olvidar la carpeta» las borra. */
const MC={
  db:null,
  abre(){return this.db||(this.db=new Promise((res,rej)=>{const o=indexedDB.open('medidas-m',1);o.onupgradeneeded=()=>o.result.createObjectStore('m');
    o.onsuccess=()=>{o.result.onversionchange=()=>{o.result.close();this.db=null};res(o.result)};o.onerror=()=>{this.db=null;rej(o.error)}}))},
  async tx(modo,fn){const d=await this.abre();return new Promise((res,rej)=>{const t=d.transaction('m',modo),r=fn(t.objectStore('m'));t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej(t.error)})},
  get(id){return this.tx('readonly',s=>s.get(id)).catch(()=>undefined)},
  put(id,v){return this.tx('readwrite',s=>s.put(v,id)).then(()=>true,()=>false)},
  del(ids){return this.tx('readwrite',s=>{for(const id of ids)s.delete(id)}).catch(()=>{})},
  clear(){return this.tx('readwrite',s=>s.clear()).catch(()=>{})},
  async llena(){   // ya adentro y sin estorbar: copia las que falten y quita las que ya no existen
    const ep=A.epoch,ks=await this.tx('readonly',s=>s.getAllKeys()).catch(()=>null);if(!ks||ep!==A.epoch)return;
    const hay=new Set(ks),sobran=ks.filter(k=>!S.m.has(k));if(sobran.length)await this.del(sobran);
    const faltan=A.list.filter(x=>x.it.thumb&&!hay.has(x.it.id));let lleno=false;
    await pool(faltan,3,async x=>{
      while(ep===A.epoch&&!lleno&&(TQ.run||TQ.q.length||A.busy||V.i!==-1))await sleep(250);
      if(ep!==A.epoch||lleno||!S.m.has(x.it.id))return;
      try{const ct=await x.it.thumb.ct;if(ep===A.epoch&&S.m.has(x.it.id)&&!await this.put(x.it.id,{iv:x.it.thumb.iv,ct}))lleno=true}catch(e){}
    });
  }
};
function xorInto(a,u){for(let i=0;i<u.length;i++)a[i]^=u[i]}
const S={
  mem:false,ro:false,dir:null,F:null,nombres:null,h:null,m:new Map(),org:null,notas:null,bk:null,rep:[],mios:[],
  w:new Map(),borrar:new Set(),sucio:false,t:0,cad:Promise.resolve(),arreglados:new Map(),
  /* ---- abrir ---- */
  // (1.7.4) Pedirle un archivo a la carpeta es lo lento en el teléfono: el que ya se abrió se recuerda hasta cerrar la página.
  // Las partes cifradas no cambian después de escritas; si aquí se escribe o se borra una, se olvida.
  ab:new Map(),
  recuerda(F){this.ab.clear();return n=>{let p=this.ab.get(n);if(!p){p=F(n).then(f=>{if(!f)this.ab.delete(n);return f},e=>{this.ab.delete(n);throw e});this.ab.set(n,p)}return p}},
  async elegir(){   // necesita un toque de la persona
    await this.cad;this.nombres=null;this.ro=false;
    if(!window.showDirectoryPicker){   // Chrome sin permiso de carpetas: se elige cada vez y no se puede guardar
      const i=$('#dirPick'),fs=await new Promise(r=>{i.value='';i.onchange=()=>r([...i.files]);i.oncancel=()=>r([]);i.click()});
      if(!fs.length)throw new Error('No se eligió carpeta.');
      const m=new Map(fs.map(f=>[f.name,f]));this.ro=true;this.dir=null;this.nombres=[...m.keys()];this.ab.clear();this.F=async n=>m.get(n)||null;return;
    }
    let d=await KV.get('dir');
    if(d){
      const op={mode:'readwrite'};
      if(await d.queryPermission(op)!=='granted'&&await d.requestPermission(op)!=='granted'){
        if(await d.queryPermission({mode:'read'})!=='granted')throw new Error('Falta el permiso de la carpeta.');
        this.ro=true;
      }
    }else{
      try{d=await showDirectoryPicker({mode:'readwrite'})}
      catch(e){if(e.name==='AbortError')throw new Error('No se eligió carpeta.');throw new Error('No se pudo usar esa carpeta.')}
      await KV.set('dir',d);
    }
    this.dir=d;this.F=this.recuerda(async n=>{try{return await(await d.getFileHandle(n)).getFile()}catch(e){if(e.name==='NotFoundError')return null;throw e}});
  },
  async leer(){
    if(!this.nombres){this.nombres=[];try{for await(const n of this.dir.keys())this.nombres.push(n)}catch(e){await KV.set('dir',undefined);throw new Error('No se encontró la carpeta. Toca otra vez para elegirla.')}}
    const g=new Map();
    for(const n of this.nombres){const m=PZ_IDX.exec(n);if(!m)continue;if(!g.has(m[1]))g.set(m[1],{n:+m[3],p:{}});g.get(m[1]).p[m[2]]=n}
    let h=null;
    for(const ts of[...g.keys()].sort((a,b)=>b-a)){
      const x=g.get(ts),bs=[];for(let k=1;k<=x.n;k++){const f=x.p[k]&&await this.F(x.p[k]);if(!f)break;bs.push(f)}
      if(bs.length!==x.n)continue;
      try{const j=JSON.parse(await new Blob(bs).text());if(j.formato==='boveda-partido'&&j.v===1&&j.llave.tipo==='clave+codigo'&&Array.isArray(j.items)&&Array.isArray(j.rep)){h=j;break}}catch(e){}
    }
    if(!h){await KV.set('dir',undefined);throw new Error('Esa carpeta no es la correcta. Toca otra vez para elegirla.')}
    this.h=h;this.rep=h.rep;this.borrar.clear();this.w.clear();this.arreglados.clear();this.sucio=false;
    const par=o=>o?{iv:B64.dec(o.iv),ct:B64.dec(o.ct)}:null;this.org=par(h.org);this.notas=par(h.notas);
    this.bk={kdf:{iter:h.kdf.iter,salt:B64.dec(h.kdf.salt)},wrap:par(h.llave)};
    this.m=new Map(h.items.map(e=>[e.id,this.item(e)]));this.mios=await KV.get('mios')||[];
    return h;
  },
  item(e){
    const it={id:e.id,v:1,bk:true,meta:{iv:B64.dec(e.m.iv),ct:B64.dec(e.m.ct)},thumb:null,chunks:e.c.map(c=>({iv:B64.dec(c.iv),len:c.len})),p:e.p};
    if(e.t)it.thumb={iv:B64.dec(e.t.iv),len:e.t.len,get ct(){return S.bloque(it,0).then(async b=>new Uint8Array(await b.arrayBuffer()))}};
    return it;
  },
  async meta(){
    const p=await KV.get('prefs')||{};
    return{v:1,vaultId:this.h.vaultId,autolock:p.autolock||180,noReminder:!!p.noReminder,lastBackup:p.lastBackup||0,bk:this.bk};
  },
  /* ---- leer ---- */
  async bloque(it,b){   // un bloque cifrado, leído directo de su archivo
    const lens=(it.thumb?[it.thumb.len]:[]).concat(it.chunks.map(c=>c.len));let i=0,o=0;
    for(const p of it.p){
      if(b>=i+p.n){i+=p.n;continue}
      for(;i<b;i++)o+=lens[i];
      if(!this.arreglados.has(p.f)){
        const f=await this.F(p.f);if(f&&f.size===p.len)return f.slice(o,o+lens[b]);
        if(this.arreglados.size>3)this.arreglados.delete(this.arreglados.keys().next().value);
        const r=this.rehacer(p);this.arreglados.set(p.f,r);r.catch(()=>this.arreglados.delete(p.f));
      }
      return(await this.arreglados.get(p.f)).slice(o,o+lens[b]);
    }
    throw new Error('Falta una parte del archivo.');
  },
  async rehacer(p){   // falta o está incompleto: se rehace con los otros de su grupo
    const no=()=>new Error('Falta una parte del archivo.'),g=this.rep.find(g=>g.de.includes(p.f));if(!g)throw no();
    const f=await this.F(g.f);if(!f||f.size!==g.len)throw no();
    const a=new Uint8Array(await f.arrayBuffer());
    for(let i=0;i<g.de.length;i++){if(g.de[i]===p.f)continue;const u=await this.F(g.de[i]);if(!u||u.size!==g.lens[i])throw no();xorInto(a,new Uint8Array(await u.arrayBuffer()))}
    return new Blob([a.subarray(0,p.len)]);
  },
  items(){return[...this.m.values()]},
  async getChunk(k){const[id,i]=k.split(':'),it=this.m.get(id);return it?this.bloque(it,+i+(it.thumb?1:0)):null},
  getK(k){return this[k]},
  /* ---- guardar ---- */
  setK(k,v){this[k]=v;this.marca()},
  async setMeta(m){await KV.set('prefs',{autolock:m.autolock,noReminder:m.noReminder,lastBackup:m.lastBackup});if(m.bk!==this.bk){this.bk=m.bk;this.marca()}},
  async escribir(nombre,blob){
    if(this.ro)throw new Error('Chrome no dio permiso para guardar en la carpeta.');
    this.ab.delete(nombre);const fh=await this.dir.getFileHandle(nombre,{create:true}),w=await fh.createWritable();
    try{await w.write(blob);await w.close()}catch(e){try{await w.abort()}catch(_){}throw e}
    if((await fh.getFile()).size!==blob.size)throw new Error('El archivo quedó incompleto.');
  },
  async quitar(n){this.ab.delete(n);try{await this.dir.removeEntry(n)}catch(e){}},
  // Archivo nuevo: nuevo(id, miniatura) → putChunk por cada bloque → putItem
  nuevo(id,th){this.w.set(id,{thumb:th,tag:'w'+hex(rnd(5)),p:[],bs:th?[new Blob([th.ct])]:[]})},
  async parte(id,w){const b=new Blob(w.bs),f=`bv-${id}-${w.tag}-${w.p.length}.bvp`;w.p.push({f,len:b.size,n:w.bs.length});w.bs=[];await this.escribir(f,b)},
  async putChunk(k,b){
    const id=k.split(':')[0],w=this.w.get(id);
    if(w.bs.length&&w.bs.reduce((s,x)=>s+x.size,0)+b.size>PZ_MAX)await this.parte(id,w);
    w.bs.push(b);
  },
  async putItem(it){
    const w=this.w.get(it.id);
    if(w){
      if(w.bs.length)await this.parte(it.id,w);this.w.delete(it.id);
      const par=o=>({iv:B64.enc(o.iv),ct:B64.enc(o.ct)});
      it=this.item({id:it.id,m:par(it.meta),t:w.thumb?{iv:B64.enc(w.thumb.iv),len:w.thumb.ct.length}:null,c:it.chunks.map(c=>({iv:B64.enc(c.iv),len:c.len})),p:w.p});
    }
    this.m.set(it.id,it);this.marca();
  },
  async delItem(id){
    const w=this.w.get(id);if(w){this.w.delete(id);for(const p of w.p)await this.quitar(p.f);return}
    const it=this.m.get(id);if(!it)return;
    if(this.ro)throw new Error('Chrome no dio permiso para cambiar la carpeta.');
    this.m.delete(id);MC.del([id]);for(const p of it.p)this.borrar.add(p.f);this.marca();
  },
  marca(){
    if(this.ro){toast('No se guardó: Chrome solo puede leer la carpeta.');return}
    this.sucio=true;if(document.hidden||!A.key)this.guardar();else if(!this.t)this.t=setTimeout(()=>this.guardar(),A.busy?4000:400);
  },
  guardar(){
    clearTimeout(this.t);this.t=0;
    return this.cad=this.cad.then(()=>this.escribeIndice()).catch(e=>{console.error(e);this.sucio=true;
      if(A.key)sheet({title:'No se pudo guardar',body:`<p>El último cambio no quedó en la carpeta: ${esc(e.message||String(e))}</p><p>Lo que ya estaba guardado sigue igual.</p>`,actions:[{label:'Intentar otra vez',kind:'primary',value:1},{label:'Cerrar',value:0}]}).then(v=>{if(v===1&&A.key)this.guardar()})});
  },
  async reparacion(){   // un archivo de reparación por cada 10 que no tengan
    const de=new Set(this.rep.flatMap(g=>g.de)),l=[];let bytes=0;
    for(const it of this.m.values())for(const p of it.p)if(!de.has(p.f))l.push(p);
    l.sort((a,b)=>a.len-b.len);
    for(let i=0;i<l.length&&bytes<3e8;i+=PZ_GRUPO){
      const g=l.slice(i,i+PZ_GRUPO);if((g.length<PZ_GRUPO&&A.busy)||document.hidden)break;
      const a=new Uint8Array(g[g.length-1].len);let ok=true;
      for(const p of g){const f=await this.F(p.f);if(!f||f.size!==p.len){ok=false;break}xorInto(a,new Uint8Array(await f.arrayBuffer()));bytes+=p.len}
      if(!ok)continue;
      const f=`bv-r-${hex(rnd(8))}.bvr`;await this.escribir(f,new Blob([a]));
      this.rep=this.rep.concat({f,len:a.length,de:g.map(p=>p.f),lens:g.map(p=>p.len)});
    }
  },
  async escribeIndice(){
    if(!this.sucio)return;this.sucio=false;
    const fuera=[...this.borrar],viejos=this.rep.filter(g=>g.de.some(f=>this.borrar.has(f)));
    this.rep=this.rep.filter(g=>!viejos.includes(g));
    await this.reparacion();
    const par=o=>({iv:B64.enc(o.iv),ct:B64.enc(o.ct)}),h=this.h,creado=Math.max(Date.now(),h.creado+1);
    const hdr={formato:'boveda-partido',v:1,creado,vaultId:h.vaultId,kdf:{alg:'PBKDF2-SHA256',iter:this.bk.kdf.iter,salt:B64.enc(this.bk.kdf.salt)},
      llave:Object.assign({alg:'AES-256-GCM',tipo:'clave+codigo'},par(this.bk.wrap)),
      items:[...this.m.values()].map(it=>({id:it.id,m:par(it.meta),t:it.thumb?{iv:B64.enc(it.thumb.iv),len:it.thumb.len}:null,c:it.chunks.map(c=>({iv:B64.enc(c.iv),len:c.len})),p:it.p})),rep:this.rep};
    if(this.org)hdr.org=par(this.org);if(this.notas)hdr.notas=par(this.notas);
    const b=new Blob([JSON.stringify(hdr)]),n=Math.ceil(b.size/PZ_MAX),ns=[];
    for(let k=0;k<n;k++){const f=`bv-indice-${creado}-${k+1}-${n}.bvi`;await this.escribir(f,b.slice(k*PZ_MAX,(k+1)*PZ_MAX));ns.push(f)}
    h.creado=creado;
    for(const f of fuera){await this.quitar(f);this.borrar.delete(f)}
    for(const g of viejos)await this.quitar(g.f);
    this.mios.push(ns);while(this.mios.length>3)for(const f of this.mios.shift())await this.quitar(f);   // solo índices escritos aquí
    await KV.set('mios',this.mios);
  }
};
/* Videos por pedazos: sw.js los pide y aquí se descifran en memoria conforme se ven */
const VID={ok:false,memo:new Map(),
  trozo(x,i){
    const k=x.it.id+':'+i;if(this.memo.has(k)){const v=this.memo.get(k);this.memo.delete(k);this.memo.set(k,v);return v}
    const c=x.it.chunks,key=A.key,p=S.getChunk(k).then(b=>b.arrayBuffer()).then(u=>C.dec(key,c[i].iv,u,aadChunk(x.it.id,i,c.length)));
    this.memo.set(k,p);p.catch(()=>this.memo.delete(k));if(this.memo.size>16)this.memo.delete(this.memo.keys().next().value);return p;
  },
  tipo:x=>x.m.type==='video/quicktime'?'video/mp4':x.m.type,
  url(x){return this.ok&&navigator.serviceWorker.controller?.scriptURL===new URL('sw.js',location).href?'v/'+x.it.id:null}
};
if('serviceWorker'in navigator){
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{VID.ok=true}).catch(()=>{});
  navigator.serviceWorker.addEventListener('message',async ev=>{
    const p=ev.ports[0],{id,a,b}=ev.data;
    try{
      const x=A.byId.get(id);if(!x||!A.key)throw 0;
      const size=x.it.chunks.reduce((s,c)=>s+c.len-16,0);if(a>=size)return p.postMessage({fuera:1,size});
      const u=await VID.trozo(x,Math.floor(a/CH)),o=a%CH,buf=u.slice(o,b<0?undefined:Math.min(u.length,o+b-a+1)).buffer;
      if(!A.key)throw 0;p.postMessage({a,size,buf,type:VID.tipo(x)},[buf]);
    }catch(e){p.postMessage(null)}
  });
}

/* ---------------- Estado ---------------- */
const A={meta:null,key:null,list:[],view:[],cat:null,pickCover:null,org:null,tab:'fotos',notes:[],notesAt:0,byId:new Map(),thumbs:new Map(),full:new Map(),epoch:0,
  busy:0,pendingLock:false,picking:false,lastAct:Date.now(),selecting:false,sel:new Set(),fails:0,waitUntil:0};

async function pool(arr,n,fn){let i=0;const run=async()=>{while(i<arr.length){const k=i++;await fn(arr[k],k)}};await Promise.all(Array.from({length:Math.min(n,arr.length)},run))}
function waitEvt(el,ev,ms){return new Promise((res,rej)=>{const t=setTimeout(()=>{done();rej(new Error('tiempo'))},ms);const ok=()=>{done();res()},no=()=>{done();rej(new Error('error'))};
  const done=()=>{clearTimeout(t);el.removeEventListener(ev,ok);el.removeEventListener('error',no)};el.addEventListener(ev,ok);el.addEventListener('error',no)})}
function busyStart(){if(!A.busy++)nat('ocupado',true)}   // en la app: la pantalla no se apaga mientras trabaja
function busyEnd(){A.busy=Math.max(0,A.busy-1);A.lastAct=Date.now();if(!A.busy){nat('ocupado',false);if(S.t)S.guardar()}if(!A.busy&&A.pendingLock){A.pendingLock=false;lock()}}

/* ---------------- Capas (para que el botón Atrás de Android cierre lo de arriba) ---------------- */
const layers=[];let ignorePop=0;
function pushLayer(close){const l={close,h:false};layers.push(l);try{history.pushState({boveda:layers.length},'');l.h=true}catch(e){}return l}
function closeTop(){
  const l=layers[layers.length-1];if(!l)return Promise.resolve();
  return new Promise(res=>{
    let fin=false;const orig=l.close;
    l.close=()=>{if(fin)return;fin=true;try{orig()}finally{res()}};
    if(l.h){history.back();setTimeout(()=>{if(!fin&&layers[layers.length-1]===l){layers.pop();ignorePop++;l.close()}},700)}
    else{layers.pop();l.close()}
  });
}
addEventListener('popstate',()=>{if(ignorePop){ignorePop--;return}const l=layers.pop();if(l)l.close()});
function closeAllLayers(){let h=0;while(layers.length){const l=layers.pop();if(l.h)h++;try{l.close()}catch(e){}}if(h){ignorePop++;try{history.go(-h)}catch(e){ignorePop--}}}

/* ---------------- Hojas y avisos ---------------- */
function sheet({title,body='',actions=[],cancel=true}){
  return new Promise(res=>{
    const sc=document.createElement('div');sc.className='scrim';
    sc.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grip"></div><h3>${esc(title)}</h3><div class="sbody">${body}</div><div class="acts"></div></div>`;
    const acts=$('.acts',sc);let done=false,layer=null;
    const finish=v=>{if(done)return;done=true;sc.remove();res(v)};
    actions.forEach(a=>{
      const b=document.createElement('button');b.type='button';b.className='btn '+(a.kind||'');b.textContent=a.label;
      b.onclick=async()=>{
        if(a.check){b.disabled=true;const t=b.textContent;if(a.working)b.textContent=a.working;
          let ok=false;try{ok=await a.check(sc)}catch(e){ok=false}
          b.disabled=false;b.textContent=t;if(done||!ok)return}
        if(done)return;
        if(layer&&layers.includes(layer)){
          layer.close=()=>{};
          if(layers[layers.length-1]===layer)await closeTop();else layers.splice(layers.indexOf(layer),1);
        }
        finish(a.value);
      };acts.append(b);
    });
    // Opciones dentro del cuerpo de la hoja (por ejemplo, la lista de categorías)
    $('.sbody',sc).addEventListener('click',async e=>{
      const o=e.target.closest('[data-v]');if(!o||done)return;
      if(layer&&layers.includes(layer)){layer.close=()=>{};if(layers[layers.length-1]===layer)await closeTop();else layers.splice(layers.indexOf(layer),1)}
      finish(o.dataset.v);
    });
    if(cancel){
      sc.addEventListener('click',e=>{if(e.target===sc){closeTop()}});
      layer=pushLayer(()=>finish(undefined));
    }
    document.body.append(sc);
    sc._finish=finish;
    const f=$('input',sc);if(f)setTimeout(()=>f.focus(),120);
    sc.addEventListener('keydown',e=>{
      if(e.key!=='Enter'||e.target.tagName!=='INPUT')return;
      e.preventDefault();
      const ins=[...sc.querySelectorAll('input')],i=ins.indexOf(e.target);
      if(i>=0&&i<ins.length-1)ins[i+1].focus();else{const p=$('.btn.primary',sc);p&&p.click()}
    });
  });
}
function progress(title){
  const sc=document.createElement('div');sc.className='scrim';
  sc.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grip"></div><h3>${esc(title)}</h3><p class="ptext"></p><div class="bar"><i></i></div><div class="pmeta"><span class="pl"></span><span class="pr"></span></div></div>`;
  document.body.append(sc);
  return{set(text,frac,l='',r=''){$('.ptext',sc).textContent=text;$('.bar i',sc).style.width=Math.round(Math.max(0,Math.min(1,frac))*100)+'%';$('.pl',sc).textContent=l;$('.pr',sc).textContent=r},close(){sc.remove()}};
}
let toastT;
function toast(msg){$$('.toast').forEach(t=>t.remove());const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=msg;document.body.append(t);clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),2800)}
function numField(id,label){return `<label class="field"><span>${esc(label)}</span><div class="pw"><input class="inp" id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="16" autocomplete="off"><button type="button" class="eye" data-eye="${id}" aria-label="Mostrar código">${ICON.eye}</button></div></label>`}
function pwField(id,label){return `<label class="field"><span>${esc(label)}</span><div class="pw"><input class="inp" id="${id}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="eye" data-eye="${id}" aria-label="Mostrar contraseña">${ICON.eye}</button></div></label>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-eye]');if(!b)return;const i=document.getElementById(b.dataset.eye);const show=i.type==='password';i.type=show?'text':'password';b.innerHTML=show?ICON.eyeOff:ICON.eye;b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña')});

/* ---------------- Entrada ---------------- */
const E={ocupada:false,clave:null};
function setTheme(c){const m=$('meta[name=theme-color]');if(m)m.content=c}
function aviso(t){$('#eMsg').textContent=t||''}
function pasoCodigo(si){
  if(!si)E.clave=null;
  $('#eUsuBox').hidden=si;$('#ePasT').textContent=si?'Código de verificación':'Contraseña';$('#ePas').value='';
}
function showLock(){
  pasoCodigo(false);$('#eUsu').value='';$('#ePas').type='password';aviso('');
  $('#eForm').hidden=false;$('#eReg').hidden=true;$('#entrada').hidden=false;setTheme('#0a0a0b');
}
function openDoor(){$('#app').hidden=false;$('#entrada').hidden=true;setTheme('#151C24')}
const noExiste=()=>aviso('El usuario no existe.');
async function iniciarSesion(){   // siempre falla; lo que se escriba no se guarda ni se envía
  if(E.ocupada)return;E.ocupada=true;aviso('');const b=$('#eIni');b.textContent='Iniciando sesión…';await sleep(900);
  b.textContent='Iniciar sesión';pasoCodigo(false);noExiste();E.ocupada=false;
}
$('#eIni').addEventListener('click',iniciarSesion);
$('#eForm').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();if(e.target.id==='eUsu')$('#ePas').focus();else if(E.clave)entrar();else iniciarSesion()});
$('#eCrear').addEventListener('click',async()=>{
  if(E.ocupada)return;$('#eForm').hidden=true;$('#eReg').hidden=false;$('#eRegT').textContent='Cargando…';await sleep(1200);
  $('#eRegT').textContent='No se pudo abrir el registro. Inténtalo más tarde.';
});
$('#eVolver').addEventListener('click',()=>showLock());
// El código se teclea en la calculadora con × − ÷; en un teclado normal se aceptan * x - /
const codeNorm=t=>t.trim().replace(/[*xX]/g,'×').replace(/-/g,'−').replace(/\//g,'÷');
const codeVar=t=>[...new Set([codeNorm(t),t.trim()])];
const AAD_SOBRE='medidas/llave/v1';
/* (1.7.2) SIN CÓDIGO. El código era la clave de la calculadora; aquí la seguridad es la clave de respaldo. El formato de la carpeta
   pide «clave + código», así que la llave se vuelve a envolver con la clave y un código FIJO y público: en la práctica, solo la
   clave. Se hace la primera vez que se abre la carpeta (con el código, una última vez, o en un navegador que ya la recordaba).
   Los índices que escribió la app de la calculadora no se tocan: esos siguen abriendo con la clave y su código. */
const SIN_CODIGO='00000000';
const abreSin=(clave,bk)=>unwrapWith(bkSecret(clave,SIN_CODIGO),bk.kdf,bk.wrap,AAD_BK);
async function guardaSobre(raw,clave,sin){   // sin = la carpeta ya abre sin código (se recuerda con qué envoltura)
  const salt=rnd(16),w=await C.enc(await C.kek(clave,salt,ITER),raw,AAD_SOBRE);
  await KV.set('sobre',{vaultId:S.h.vaultId,kdf:{iter:ITER,salt},wrap:w,bk:sin?B64.enc(S.bk.kdf.salt):''});
}
async function quitaCodigo(raw,clave){   // true = la carpeta quedó sin código
  if(S.ro)return false;
  const bk=await wrapBk(raw,clave,SIN_CODIGO),p=await abreSin(clave,bk);   // se comprueba antes de guardarla
  const ok=!!p&&p.length===raw.length&&p.every((b,i)=>b===raw[i]);if(p)p.fill(0);if(!ok)return false;
  A.meta.bk=bk;await S.setMeta(A.meta);return true;
}
$('#eLogo').addEventListener('click',()=>entrar());
// (1.7.3) Toque largo: el teléfono vibra y no lo cuenta como toque. Se anota y se entra al soltar el dedo
// (elegir la carpeta necesita que el dedo ya se haya levantado).
{let largo=0;const lg=$('#eLogo'),suelta=()=>{if(largo&&Date.now()-largo<15000){largo=0;entrar()}};
  lg.addEventListener('contextmenu',e=>{e.preventDefault();largo=Date.now()});
  lg.addEventListener('touchend',suelta);lg.addEventListener('pointerup',suelta);lg.addEventListener('mouseup',suelta)}
async function entrar(){
  const t=$('#ePas').value;if(E.ocupada||!t||(!E.clave&&$('#eUsu').value))return;
  E.ocupada=true;aviso('');$('#eLogo').classList.add('carga');let raw=null,clave=E.clave,sin=false,sobre=false,quito=false;
  try{
    if(!clave){
      clave=normRK(t);const so=await KV.get('sobre');
      if(so)raw=await unwrapWith(clave,so.kdf,so.wrap,AAD_SOBRE);
      if(!raw&&rkProblem(clave)){await sleep(300);return noExiste()}
      await S.elegir();await S.leer();
      if(raw&&so.vaultId!==S.h.vaultId){raw.fill(0);raw=null}
      if(raw){
        sin=so.bk===B64.enc(S.bk.kdf.salt);sobre=sin;
        if(!sin){const p=await abreSin(clave,S.bk);if(p){p.fill(0);sin=true}}   // ya le quitó el código otro navegador
      }else{raw=await abreSin(clave,S.bk);sin=!!raw}   // navegador nuevo: basta la clave
      if(!raw){pasoCodigo(true);E.clave=clave;$('#ePas').focus();return}   // la carpeta todavía lleva código: se pide una última vez
    }else{
      for(const c of codeVar(t)){raw=await unwrapWith(bkSecret(clave,c),S.bk.kdf,S.bk.wrap,AAD_BK);if(raw)break}
      if(!raw){$('#ePas').value='';return aviso('La contraseña o el código no coinciden.')}
    }
    A.meta=await S.meta();A.key=await C.key(raw);$('#ePas').value='';E.clave=null;
    if(!sin){try{quito=sin=await quitaCodigo(raw,clave)}catch(e){}}
    if(!sobre)await guardaSobre(raw,clave,sin);
    await enterGallery();
    if(quito)toast('Listo: esta carpeta ya solo pide tu clave.');
  }catch(e){A.key=null;aviso(e.message||'No se pudo abrir.')}
  finally{if(raw)raw.fill(0);E.ocupada=false;$('#eLogo').classList.remove('carga')}
}
// En el teléfono, mantiene la pantalla prendida mientras trabaja
let despierta=null;
async function pantalla(si){try{if(si)despierta=await navigator.wakeLock.request('screen');else if(despierta){const d=despierta;despierta=null;await d.release()}}catch(e){}}

/* ---------------- Crear, abrir, cerrar ---------------- */
// El código es exactamente lo que se teclea en la calculadora (números y símbolos)
function codeProblem(code){
  const n=[...code].length;
  if(n<8)return `Muy corto: usa al menos 8 teclas (llevas ${n}).`;
  if(n>30)return 'Muy largo: máximo 30 teclas.';
  if(/^(.)\1+$/u.test(code)||(/^\d+$/.test(code)&&('12345678901234567890'.includes(code)||'98765432109876543210'.includes(code))))return 'Muy fácil de adivinar. Escribe otro.';
  return '';
}
// Estimación de combinaciones: cada número vale 10 opciones, cada símbolo unas 8, más las posiciones donde van los símbolos
function codeBits(code){
  const ch=[...code],d=ch.filter(c=>/\d/.test(c)).length,s=ch.length-d;
  let comb=0;for(let k=0,c=1;k<=s;k++){if(k===s)comb=c;c=c*(ch.length-k)/(k+1)}
  return d*Math.log2(10)+s*3+Math.log2(Math.max(1,comb));
}
function codeStrength(code){const b=codeBits(code);return b<34?'baja':b<44?'media':'alta'}
const codeShape=v=>typeof v==='string'&&[...v].length>=8&&[...v].length<=30;
// Pedir el código. validate(t) → true para aceptar, o un texto de error para pedirlo otra vez
async function captureCode(msg,validate,o={}){
  let out=null;
  const v=await sheet({title:msg,body:`<p>${esc(o.sub||'')}</p><div class="frm">${pwField('capC','Código')}</div><p class="note">Si lleva símbolos, puedes escribir * por ×, - por − y / por ÷.</p><p class="err" id="capE">${esc(o.err||'')}</p>`,
    actions:[{label:'Seguir',kind:'primary',value:1,working:'Revisando…',check:async sc=>{
      const t=$('#capC',sc).value;let r='Escribe tu código.';
      if(t.trim())for(const c of codeVar(t)){r=await validate(c);if(r===true){out=c;return true}}
      $('#capE',sc).textContent=r||'';return false}},{label:'Cancelar',value:0}]});
  return v===1?out:null;
}
function leaveCapture(){}
// Escribir un código nuevo dos veces. Devuelve el código o null si se cancela.
async function chooseNewCode(firstMsg){
  let err='';
  for(;;){
    let first=null;
    const a=await captureCode(firstMsg,t=>{const e=codeProblem(t);if(e)return e;first=t;return true},{err,sub:'Mínimo 8 teclas.'});
    if(a===null)return null;
    const b=await captureCode('Repite tu código nuevo',()=>true,{sub:`Seguridad: ${codeStrength(first)}`});
    if(b===null)return null;
    if(b===first)return first;
    err='No coincidió. Empieza otra vez.';
  }
}
/* ---------- Clave de respaldo (la que el usuario genera y guarda en Proton Pass) ----------
   No se guarda en el celular. Los respaldos llevan la llave maestra envuelta con
   PBKDF2(clave de respaldo + código). Aquí solo se guarda esa envoltura (meta.bk). */
const normRK=s=>String(s||'').normalize('NFC').trim();
function rkBits(s){
  const L=[...s].length;let pool=0;
  if(/[a-z]/.test(s))pool+=26;if(/[A-Z]/.test(s))pool+=26;if(/[0-9]/.test(s))pool+=10;if(/[^a-zA-Z0-9]/.test(s))pool+=33;
  return L*Math.log2(Math.max(pool,2));
}
const rkClasses=s=>[/[a-z]/,/[A-Z]/,/[0-9]/,/[^a-zA-Z0-9]/].filter(r=>r.test(s)).length;
function rkRepeats(s){
  const t=s.slice(0,256);
  for(let L=5;L<=Math.floor(t.length/2);L++){const seen=new Set();for(let i=0;i+L<=t.length;i++){const u=t.slice(i,i+L);if(seen.has(u))return true;seen.add(u)}}
  return false;
}
function rkProblem(s,code){
  const L=[...s].length;
  if(!L)return 'Pega tu clave de respaldo.';
  if(L<20)return `Muy corta: usa al menos 20 caracteres (llevas ${L}). Te recomiendo 30 o más.`;
  if(/^(.{1,4})\1+$/u.test(s)||rkRepeats(s))return 'Esa clave se repite. Genera una al azar en Proton Pass.';
  if((rkClasses(s)<3&&L<40)||rkBits(s)<100)return 'Muy simple: genérala en Proton Pass con letras, números y símbolos.';
  if(code&&s===code)return 'La clave de respaldo tiene que ser distinta a tu código.';
  return '';
}
const rkLevel=s=>{const b=rkBits(s);return b<100?'baja':b<128?'buena':'muy alta'};
const bkSecret=(R,code)=>R+'\u0000'+code;
async function wrapBk(raw,R,code){
  const salt=rnd(16),kek=await C.kek(bkSecret(R,code),salt,ITER),w=await C.enc(kek,raw,AAD_BK);
  return {kdf:{iter:ITER,salt},wrap:{iv:w.iv,ct:w.ct}};
}
// Pide la clave de respaldo. mode 'new' = crear (dos veces + casilla); 'enter' = escribir una existente
async function askRecoveryKey(mode,o={}){
  const isNew=mode==='new';let out=null;
  const field=(id,label)=>`<label class="field"><span>${label}</span><div class="pw"><input class="inp mono" id="${id}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="eye" data-eye="${id}" aria-label="Mostrar clave">${ICON.eye}</button></div></label>`;
  const body=(isNew
      ?`<p>Genera una contraseña en <b>Proton Pass</b> con letras, números y símbolos (te recomiendo 30 caracteres o más), guárdala ahí y pégala aquí.</p><p>La app no la guarda: solo la usa para cifrar tus respaldos. Para abrir tu carpeta o un respaldo solo vas a necesitar esta clave.</p>`
      :(o.lead||'<p>Pega tu clave de respaldo de Proton Pass.</p>'))
    +`<div class="frm">${field('rk1','Clave de respaldo')}${isNew?field('rk2','Pégala otra vez'):''}</div>`
    +`<p class="meter" id="rkMeter"></p>`
    +`<button type="button" class="link" id="rkPaste" style="padding-left:0">Pegar lo que copiaste</button>`
    +(isNew?`<label class="chk"><input type="checkbox" id="rkOk">Ya la guardé en Proton Pass</label>`:'')
    +`<p class="err" id="rkErr"></p>`;
  const pr=sheet({title:o.title||(isNew?'Tu clave de respaldo':'Clave de respaldo'),body,
    actions:[{label:o.ok||'Seguir',kind:'primary',value:1,working:'Revisando…',check:async sc=>{
      const er=t=>{$('#rkErr',sc).textContent=t;return false};
      const a=normRK($('#rk1',sc).value);
      if(isNew){
        const e=rkProblem(a,o.code);if(e)return er(e);
        if(a!==normRK($('#rk2',sc).value))return er('Las dos no son iguales. Pega la misma clave en los dos campos.');
        if(!$('#rkOk',sc).checked)return er('Primero guárdala en Proton Pass y marca la casilla.');
      }else{
        if(!a)return er('Pega tu clave de respaldo.');
        if(o.check){const r=await o.check(a);if(r!==true)return er(r||'Esa no es tu clave de respaldo.')}
      }
      out=a;return true}},{label:'Cancelar',value:0}]});
  const sc=$$('.scrim').pop();
  if(sc){
    const m=$('#rkMeter',sc),i1=$('#rk1',sc);
    const upd=()=>{const a=normRK(i1.value);m.innerHTML=a?`${[...a].length} caracteres, seguridad <b>${rkLevel(a)}</b>`:''};
    i1.addEventListener('input',upd);
    $('#rkPaste',sc).addEventListener('click',async()=>{
      try{const t=await navigator.clipboard.readText();const tgt=[...sc.querySelectorAll('.inp.mono')].find(x=>!x.value)||i1;tgt.value=t;upd()}
      catch(e){$('#rkErr',sc).textContent='No pude leer lo copiado. Mantén presionado el campo y elige «Pegar».'}
    });
  }
  const v=await pr;
  return v===1?out:null;
}
async function setRecoveryKeyFlow(){return false}
async function unwrapWith(pw,kdf,wrap,aad=AAD_KEY){
  const kek=await C.kek(pw,kdf.salt,kdf.iter);
  try{return await C.dec(kek,wrap.iv,wrap.ct,aad)}catch(e){return null}
}
async function enterGallery(){
  nat('seguro',true);
  A.epoch++;A.lastAct=Date.now();
  await loadList();await loadOrg();await loadNotes();A.cat=null;A.pickCover=null;A.tab='fotos';$('#nSearch').value='';render();
  await openDoor();setTimeout(()=>{if(A.key)MC.llena()},1500);
}
function lock(){
  if(!A.key)return;
  feedEnd();
  nat('seguro',false);
  if(N.dirty)flushNotes(A.key);   // guarda la nota que se estaba escribiendo antes de soltar la llave
  A.key=null;A.epoch++;TQ.q.length=0;io.disconnect();
  closeAllLayers();
  closeViewerNow(true);$('#settings').hidden=true;
  $$('.scrim').forEach(s=>s._finish?s._finish(undefined):s.remove());
  exitSelect();
  for(const u of A.thumbs.values())URL.revokeObjectURL(u);A.thumbs.clear();
  for(const u of A.full.values())URL.revokeObjectURL(u);A.full.clear();
  A.list=[];A.view=[];A.byId.clear();A.org=null;A.cat=null;A.pickCover=null;$('#app').classList.remove('pickcover');$('#coverBar').hidden=true;A.tab='fotos';A.notes=[];A.notesAt=0;N.cur=null;$('#grid').textContent='';$('#cats').textContent='';
  $('#noteEd').hidden=true;$('#nTitle').value='';$('#nBody').value='';$('#notesList').textContent='';$('#nSearch').value='';
  $('#dups').hidden=true;
  $('#app').hidden=true;document.body.classList.remove('veiled');
  VID.memo.clear();showLock();S.guardar();
}
/* ---------------- Organizar: categorías (cifradas) ---------------- */
const emptyOrg=()=>({v:1,cats:[],map:{},nodup:{}});
async function loadOrg(){
  A.org=emptyOrg();
  const r=await S.getK('org');if(!r)return;
  try{Object.assign(A.org,JSON.parse(td.decode(await C.dec(A.key,r.iv,r.ct,AAD_ORG))))}catch(e){}
}
async function saveOrg(){const e=await C.enc(A.key,te.encode(JSON.stringify(A.org)),AAD_ORG);await S.setK('org',{iv:e.iv,ct:e.ct})}
const catById=id=>A.org&&A.org.cats.find(c=>c.id===id);
const catOf=x=>{const c=A.org&&A.org.map[x.it.id];return c&&catById(c)?c:null};
const pairKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
// A.cat: null = inicio (cuadros de categorías), 'none' = sin categoría, o el id de una categoría
function viewList(){
  if(A.cat===null)return [];
  if(A.cat==='none')return A.list.filter(x=>!catOf(x));
  return A.list.filter(x=>catOf(x)===A.cat);
}
const catName=id=>id==='none'?'Sin categoría':((catById(id)||{}).name||'');
function countText(xs){
  const nf=xs.filter(x=>isImg(x.m)).length,nv=xs.filter(x=>isVid(x.m)).length,no=xs.length-nf-nv;
  const parts=[];if(nf)parts.push(plural(nf,'foto','fotos'));if(nv)parts.push(plural(nv,'video','videos'));if(no)parts.push(plural(no,'archivo','archivos'));
  return parts.length?parts.join(parts.length>2?', ':' y ').replace(/, ([^,]*)$/,' y $1'):'Vacía';
}
// Portada: la que elegiste; si no, la más reciente que tenga vista previa
function coverOf(id,xs){
  const c=id!=='none'&&catById(id);
  if(c&&c.cover){const x=A.byId.get(c.cover);if(x&&x.it.thumb&&catOf(x)===id)return x}
  return xs.find(x=>x.it.thumb)||null;
}
function renderHome(){
  const g=$('#grid'),cats=A.org?A.org.cats:[];
  const by=new Map(),none=[];
  for(const x of A.list){const c=catOf(x);if(c){if(!by.has(c))by.set(c,[]);by.get(c).push(x)}else none.push(x)}
  const wrap=document.createElement('div');wrap.className='cgrid';
  const card=(id,name,xs)=>{
    const b=document.createElement('button');b.className='ccard'+(id==='none'?' none':'');b.dataset.cat=id;
    const cov=coverOf(id,xs);
    b.innerHTML=`<div class="cimg">${cov?'<img alt="" draggable="false">':`<span class="ce">${ICON.folder}</span>`}</div><div class="cinfo"><b></b><span></span></div>`;
    $('b',b).textContent=name;$('.cinfo span',b).textContent=countText(xs);
    b.setAttribute('aria-label',`${name}: ${countText(xs)}`);
    if(cov)needThumb(cov.it.id,$('img',b));
    wrap.append(b);
  };
  for(const c of cats)card(c.id,c.name,by.get(c.id)||[]);
  if(none.length)card('none','Sin categoría',none);
  const add=document.createElement('button');add.className='ccard add';add.dataset.cat='+';add.innerHTML=`${ICON.plus}<b>Nueva categoría</b>`;wrap.append(add);
  g.append(wrap);
  $('#sum').textContent=A.list.length?countText(A.list):'Vacía';
  const empty=!A.list.length&&!cats.length;
  wrap.classList.toggle('solo',empty);
  $('#empty').hidden=!empty;g.hidden=false;
  $('#emptyT').textContent='Tu bóveda está vacía';
  $('#emptyP').textContent='Crea una categoría o toca + para agregar fotos y videos. Se cifran aquí mismo, en tu celular, sin internet.';
}
// Entrar a una categoría (Atrás regresa al inicio)
function openCategory(id){
  if(A.cat!==null)A.cat=null;
  A.cat=id;render();scrollTo(0,0);
  pushLayer(()=>{endCoverPick();exitSelect();A.cat=null;render();scrollTo(0,0)});
}
$('#bBack').addEventListener('click',()=>closeTop());
$('#bCatMore').addEventListener('click',()=>{if(A.cat&&A.cat!=='none')catOptions(A.cat);else toast('«Sin categoría» no tiene opciones. Usa Mover para acomodar sus archivos.')});
// Al agregar desde el inicio: ¿a qué categoría van?
async function askCategory(){
  const counts=new Map();for(const x of A.list){const c=catOf(x)||'';counts.set(c,(counts.get(c)||0)+1)}
  const row=(v,label,n)=>`<button class="opt" data-v="${v}">${esc(label)}<small>${n}</small></button>`;
  const body=`<div class="opts">${A.org.cats.map(c=>row(c.id,c.name,counts.get(c.id)||0)).join('')}${row('none','Sin categoría',counts.get('')||0)}<button class="opt add" data-v="+">${ICON.plus}Nueva categoría</button></div>`;
  let v=await sheet({title:'¿A qué categoría van?',body,actions:[{label:'Cancelar',value:undefined}]});
  if(v===undefined)return undefined;
  if(v==='+'){v=await newCategory();if(!v)return undefined;render()}
  return v;
}
// Elegir portada: se toca una foto o video de la categoría
function startCoverPick(id){
  if(A.cat!==id)openCategory(id);
  if(!A.view.some(x=>x.it.thumb)){toast('Primero agrega fotos o videos a esta categoría.');return}
  A.pickCover=id;$('#app').classList.add('pickcover');$('#coverBar').hidden=false;$('#catBar').hidden=true;
  A.coverLayer=pushLayer(()=>endCoverPick());
}
function endCoverPick(){if(!A.pickCover)return;A.pickCover=null;$('#app').classList.remove('pickcover');$('#coverBar').hidden=true;if(A.cat!==null&&A.tab!=='notas')$('#catBar').hidden=false}
$('#coverX').addEventListener('click',()=>closeTop());
async function setCover(x){
  const c=catById(A.pickCover);if(!c)return;
  c.cover=x.it.id;await saveOrg();await closeTop();toast('Portada cambiada.');
}
function renderCats(){
  const el=$('#cats');const cats=A.org?A.org.cats:[];
  if(A.cat!==null&&A.cat!=='none'&&!catById(A.cat))A.cat=null;
  const counts=new Map();let none=0;
  for(const x of A.list){const c=catOf(x);if(c)counts.set(c,(counts.get(c)||0)+1);else none++}
  const chip=(id,label,n)=>`<button class="chip" role="tab" data-cat="${id}" aria-selected="${A.cat===id}">${esc(label)}<span>${n}</span></button>`;
  let h='';
  for(const c of cats)h+=chip(c.id,c.name,counts.get(c.id)||0);
  if(cats.length&&(none||A.cat==='none'))h+=chip('none','Sin categoría',none);
  h+='<button class="chip add" data-cat="+">+ Categoría</button>';
  el.innerHTML=h;el.hidden=A.selecting;
  const on=el.querySelector('[aria-selected="true"]');if(on)on.scrollIntoView({block:'nearest',inline:'nearest'});
}
let chipLP=null;
$('#cats').addEventListener('pointerdown',e=>{const c=e.target.closest('.chip');if(!c||!catById(c.dataset.cat))return;chipLP={id:c.dataset.cat,fired:false,t:setTimeout(()=>{chipLP.fired=true;navigator.vibrate&&navigator.vibrate(15);catOptions(c.dataset.cat)},500)}});
['pointerup','pointercancel','pointerleave'].forEach(ev=>$('#cats').addEventListener(ev,()=>{if(chipLP)clearTimeout(chipLP.t)}));
$('#cats').addEventListener('contextmenu',e=>e.preventDefault());
$('#cats').addEventListener('click',async e=>{
  const c=e.target.closest('.chip');if(!c)return;
  if(chipLP&&chipLP.fired){chipLP=null;return}
  const id=c.dataset.cat;
  if(id==='+'){const n=await newCategory();if(n){openCategory(n)}return}
  if(id===A.cat&&catById(id)){catOptions(id);return}
  A.cat=id;render();scrollTo(0,0);
});
function nameProblem(n,exceptId){
  if(!n)return 'Escribe un nombre.';
  if(A.org.cats.some(c=>c.id!==exceptId&&c.name.toLowerCase()===n.toLowerCase()))return 'Ya tienes una categoría con ese nombre.';
  return '';
}
async function newCategory(){
  let made=null;
  const v=await sheet({title:'Nueva categoría',body:`<div class="frm"><label class="field"><span>Nombre</span><input class="inp" id="cn" maxlength="40" autocomplete="off" placeholder="Por ejemplo: Familia"></label></div><p class="err" id="cnErr"></p>`,
    actions:[{label:'Crear',kind:'primary',value:1,check:async sc=>{const n=$('#cn',sc).value.trim(),e=nameProblem(n);if(e){$('#cnErr',sc).textContent=e;return false}
      made={id:hex(rnd(6)),name:n,t:Date.now()};A.org.cats.push(made);await saveOrg();return true}},{label:'Cancelar',value:0}]});
  return v===1&&made?made.id:null;
}
async function catOptions(id){
  const c=catById(id);if(!c)return;
  const xs=A.list.filter(x=>catOf(x)===id);
  const v=await sheet({title:c.name,body:`<p>${xs.length?countText(xs):'Sin archivos todavía'}.</p>`,
    actions:[{label:'Elegir portada',kind:'primary',value:'cov'},{label:'Cambiar nombre',value:'ren'},{label:'Borrar categoría',kind:'danger',value:'del'},{label:'Cerrar',value:0}]});
  if(v==='cov'){startCoverPick(id);return}
  if(v==='ren'){
    const r=await sheet({title:'Cambiar nombre',body:`<div class="frm"><label class="field"><span>Nombre</span><input class="inp" id="cn" maxlength="40" autocomplete="off" value="${esc(c.name)}"></label></div><p class="err" id="cnErr"></p>`,
      actions:[{label:'Guardar',kind:'primary',value:1,check:async sc=>{const n=$('#cn',sc).value.trim(),e=nameProblem(n,id);if(e){$('#cnErr',sc).textContent=e;return false}c.name=n;await saveOrg();return true}},{label:'Cancelar',value:0}]});
    if(r===1){render();toast('Nombre cambiado.')}
  }else if(v==='del'){
    const acts=[{label:'Borrar solo la categoría',kind:'primary',value:'cat'}];
    if(xs.length)acts.push({label:xs.length===1?'Borrar la categoría y su archivo':`Borrar la categoría y sus ${xs.length} archivos`,kind:'danger',value:'all'});
    acts.push({label:'Cancelar',value:0});
    const d=await sheet({title:`¿Borrar «${c.name}»?`,body:xs.length?`<p>Si borras solo la categoría, ${xs.length===1?'su archivo pasa':`sus ${xs.length} archivos pasan`} a «Sin categoría». No se borra ninguna foto.</p>`:'<p>La categoría está vacía.</p>',actions:acts});
    if(d==='all'&&!(await deleteItems(xs)))return;
    if(d==='cat'||d==='all'){
      A.org.cats=A.org.cats.filter(k=>k.id!==id);for(const k in A.org.map)if(A.org.map[k]===id)delete A.org.map[k];
      await saveOrg();if(A.cat===id)await closeTop();else render();toast('Categoría borrada.');
    }
  }
}
async function moveItems(xs){
  if(!xs.length)return false;
  const cur=xs.every(x=>catOf(x)===catOf(xs[0]))?(catOf(xs[0])||''):undefined;
  const row=(v,label,n,isCur)=>`<button class="opt${isCur?' cur':''}" data-v="${v}">${esc(label)}${isCur?ICON.check:''}<small>${n}</small></button>`;
  const counts=new Map();for(const x of A.list){const c=catOf(x)||'';counts.set(c,(counts.get(c)||0)+1)}
  const body=`<div class="opts">${A.org.cats.map(c=>row(c.id,c.name,counts.get(c.id)||0,cur===c.id)).join('')}${row('','Sin categoría',counts.get('')||0,cur==='')}<button class="opt add" data-v="+">${ICON.plus}Nueva categoría</button></div>`;
  let v=await sheet({title:xs.length===1?'Mover a':`Mover ${xs.length} archivos a`,body,actions:[{label:'Cancelar',value:undefined}]});
  if(v===undefined)return false;
  if(v==='+'){v=await newCategory();if(!v)return false}
  for(const x of xs){if(v)A.org.map[x.it.id]=v;else delete A.org.map[x.it.id]}
  await saveOrg();render();
  const name=v?catById(v).name:'Sin categoría';
  toast(xs.length===1?`Se movió a «${name}».`:`Se movieron ${xs.length} archivos a «${name}».`);
  return true;
}

/* ---------------- Huellas para encontrar repetidos ---------------- */
// Huella exacta: SHA-256 de cada bloque de 4 MB y luego de todas juntas (sirve para videos enormes sin cargarlos completos)
async function sha256(u8){return C.native?new Uint8Array(await crypto.subtle.digest('SHA-256',u8)):BovedaJS.sha256(new Uint8Array(u8))}
function concatU8(arr){const n=arr.reduce((s,a)=>s+a.length,0),o=new Uint8Array(n);let p=0;for(const a of arr){o.set(a,p);p+=a.length}return o}
// Huella visual (dHash de 64 bits) sacada de la miniatura: aguanta cambios de tamaño y de compresión
async function dhashJpeg(bytes){
  const bmp=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
  try{
    const c1=document.createElement('canvas');c1.width=32;c1.height=32;const x1=c1.getContext('2d');x1.imageSmoothingQuality='high';x1.drawImage(bmp,0,0,32,32);
    const c=document.createElement('canvas');c.width=9;c.height=8;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c1,0,0,9,8);
    const d=x.getImageData(0,0,9,8).data;let hi=0,lo=0;
    for(let y=0;y<8;y++)for(let i=0;i<8;i++){
      const p=(y*9+i)*4,q=p+4,a=d[p]*299+d[p+1]*587+d[p+2]*114,b=d[q]*299+d[q+1]*587+d[q+2]*114,bit=a>b?1:0,k=y*8+i;
      if(k<32)hi=(hi*2+bit)>>>0;else lo=(lo*2+bit)>>>0;
    }
    return hi.toString(16).padStart(8,'0')+lo.toString(16).padStart(8,'0');
  }finally{bmp.close&&bmp.close()}
}
function pop32(n){n=n-((n>>>1)&0x55555555);n=(n&0x33333333)+((n>>>2)&0x33333333);return Math.imul((n+(n>>>4))&0x0F0F0F0F,0x01010101)>>>24}
async function updateMeta(x){const e=await C.enc(A.key,te.encode(JSON.stringify(x.m)),aadMeta(x.it.id));x.it.meta={iv:e.iv,ct:e.ct};await S.putItem(x.it)}
async function ensureHashes(x){
  const{it,m}=x;let ch=false;
  if(!m.dh&&it.thumb){try{m.dh=await dhashJpeg(await C.dec(A.key,it.thumb.iv,it.thumb.ct,aadThumb(it.id)));ch=true}catch(e){}}
  if(!m.sha&&!m.broken){
    try{
      const n=it.chunks.length,hs=[];
      for(let i=0;i<n;i++){const c=await S.getChunk(it.id+':'+i);hs.push(await sha256(await C.dec(A.key,it.chunks[i].iv,new Uint8Array(await c.arrayBuffer()),aadChunk(it.id,i,n))))}
      m.sha=hex(await sha256(concatU8(hs)));ch=true;
    }catch(e){}
  }
  if(ch)await updateMeta(x);
}
async function findDups(onp){
  const xs=A.list.filter(x=>!x.m.broken);
  const need=xs.filter(x=>!x.m.sha||(!x.m.dh&&x.it.thumb));
  for(let i=0;i<need.length;i++){onp&&onp(i/need.length,need.length);await ensureHashes(need[i]);if(!A.key)return[]}
  const n=xs.length,par=xs.map((_,i)=>i),nd=A.org.nodup;
  const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};
  const H=xs.map(x=>x.m.dh?[parseInt(x.m.dh.slice(0,8),16),parseInt(x.m.dh.slice(8),16)]:null);
  const R=xs.map(x=>x.m.w&&x.m.h?x.m.w/x.m.h:0),V_=xs.map(x=>isVid(x.m)),I_=xs.map(x=>isImg(x.m));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const a=xs[i].m,b=xs[j].m;let hit=false;
    if(a.sha&&a.sha===b.sha)hit=true;
    else if(H[i]&&H[j]&&V_[i]===V_[j]&&I_[i]===I_[j]){
      const d=pop32((H[i][0]^H[j][0])>>>0)+pop32((H[i][1]^H[j][1])>>>0);
      if(V_[i])hit=d<=8&&Math.abs((a.dur||0)-(b.dur||0))<=1.5;
      else hit=d<=6&&(!R[i]||!R[j]||Math.abs(R[i]-R[j])/Math.max(R[i],R[j])<0.03);
    }
    if(hit&&!nd[pairKey(xs[i].it.id,xs[j].it.id)]){const ri=find(i),rj=find(j);if(ri!==rj)par[ri]=rj}
  }
  const g=new Map();for(let i=0;i<n;i++){const r=find(i);if(!g.has(r))g.set(r,[]);g.get(r).push(xs[i])}
  const groups=[...g.values()].filter(a=>a.length>1).map(items=>({items,exact:items.every(x=>x.m.sha&&x.m.sha===items[0].m.sha)}));
  groups.sort((a,b)=>(b.exact-a.exact)||(b.items.length-a.items.length));
  return groups;
}

/* ---------------- Notas (cifradas, todas en un solo bloque) ---------------- */
const AAD_NOTES='boveda/notas/v1';
const N={cur:null,t:null,dirty:false,chain:Promise.resolve()};
const emptyNote=n=>!n.title.trim()&&!n.body.trim();
const normQ=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
async function loadNotes(){
  A.notes=[];A.notesAt=0;
  const r=await S.getK('notas');if(!r)return;
  try{const o=JSON.parse(td.decode(await C.dec(A.key,r.iv,r.ct,AAD_NOTES)));A.notes=o.notes||[];A.notesAt=o.at||0}catch(e){}
}
const notesPayload=()=>te.encode(JSON.stringify({v:1,at:A.notesAt,notes:A.notes}));
function saveNotes(key=A.key){
  if(!key)return N.chain;
  const data=notesPayload();   // se copia ahora, por si la bóveda se cierra mientras se guarda
  N.chain=N.chain.then(async()=>{const e=await C.enc(key,data,AAD_NOTES);await S.setK('notas',{iv:e.iv,ct:e.ct})}).catch(e=>console.error(e));
  return N.chain;
}
async function flushNotes(key=A.key){
  clearTimeout(N.t);
  if(!N.dirty)return;
  N.dirty=false;
  const n=N.cur;
  if(n&&emptyNote(n))A.notes=A.notes.filter(x=>x!==n);
  A.notesAt=Date.now();
  await saveNotes(key);
  if(A.key){if(N.cur===n&&!N.dirty)$('#nStat').textContent='Guardado';updateBanner()}
}
function noteDate(){const n=N.cur;$('#nDate').textContent=n&&A.notes.includes(n)?`Editada ${fmtShort(n.updated)}`:'Nota nueva'}
function growBody(){const b=$('#nBody');b.style.height='auto';b.style.height=Math.max(b.scrollHeight,Math.round(innerHeight*0.55))+'px'}
function openNote(id){
  let n=id?A.notes.find(x=>x.id===id):null;
  const isNew=!n;
  if(!n)n={id:hex(rnd(8)),title:'',body:'',created:Date.now(),updated:Date.now()};
  N.cur=n;N.dirty=false;
  $('#nTitle').value=n.title;$('#nBody').value=n.body;$('#nStat').textContent='';noteDate();
  $('#noteEd').hidden=false;$('#nScroll').scrollTop=0;growBody();
  pushLayer(()=>closeNoteNow());
  if(isNew)setTimeout(()=>{if(N.cur===n&&!$('#noteEd').contains(document.activeElement))$('#nTitle').focus()},60);
}
function onNoteInput(){
  const n=N.cur;if(!n)return;
  n.title=$('#nTitle').value;n.body=$('#nBody').value;n.updated=Date.now();
  if(!A.notes.includes(n)&&!emptyNote(n))A.notes.unshift(n);
  N.dirty=true;$('#nStat').textContent='Guardando…';noteDate();growBody();
  clearTimeout(N.t);N.t=setTimeout(()=>flushNotes(),700);
}
$('#nTitle').addEventListener('input',onNoteInput);
$('#nBody').addEventListener('input',onNoteInput);
$('#nTitle').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#nBody').focus()}});
function closeNoteNow(){
  if($('#noteEd').hidden)return;
  const n=N.cur;
  if(n&&emptyNote(n)&&A.notes.includes(n)){A.notes=A.notes.filter(x=>x!==n);N.dirty=true}
  flushNotes();
  N.cur=null;$('#noteEd').hidden=true;$('#nTitle').value='';$('#nBody').value='';$('#nStat').textContent='';
  if(A.key)render();
}
$('#nBack').addEventListener('click',()=>closeTop());
$('#nDel').addEventListener('click',async()=>{
  const n=N.cur;if(!n)return;
  if(!A.notes.includes(n)){closeTop();return}
  const v=await sheet({title:'¿Borrar esta nota?',body:'<p>Se borra de la bóveda para siempre.</p>',actions:[{label:'Borrar',kind:'danger',value:1},{label:'Cancelar',value:0}]});
  if(v!==1||N.cur!==n)return;
  clearTimeout(N.t);N.dirty=false;A.notes=A.notes.filter(x=>x!==n);A.notesAt=Date.now();N.cur=null;
  await saveNotes();await closeTop();toast('Nota borrada.');
});
function renderNotes(){
  const q=normQ($('#nSearch').value);
  const all=A.notes.slice().sort((a,b)=>(b.updated||0)-(a.updated||0));
  const list=q?all.filter(n=>normQ(n.title+'\n'+n.body).includes(q)):all;
  $('#nSearchBox').hidden=!A.notes.length;
  const L=$('#notesList');L.textContent='';
  for(const n of list){
    const lines=n.body.split('\n').map(x=>x.trim()).filter(Boolean);
    const title=n.title.trim()||lines.shift()||'Sin título';
    const b=document.createElement('button');b.className='ncard';b.dataset.id=n.id;
    b.innerHTML='<b></b><p></p><span></span>';
    b.children[0].textContent=title;
    b.children[1].textContent=(n.title.trim()?lines:lines).join(' ').slice(0,200);
    b.children[2].textContent=fmtShort(n.updated||n.created);
    L.append(b);
  }
  const none=!A.notes.length,miss=!none&&!list.length;
  $('#notesEmpty').hidden=!(none||miss);
  $('#nEmptyT').textContent=none?'Sin notas todavía':'Nada coincide';
  $('#nEmptyP').textContent=none?'Toca + para escribir una. Se guardan cifradas, igual que tus fotos.':`Ninguna nota tiene «${$('#nSearch').value.trim()}».`;
  $('#sum').textContent=A.notes.length?plural(A.notes.length,'nota','notas'):'Sin notas';
}
$('#notesList').addEventListener('click',e=>{const c=e.target.closest('.ncard');if(c)openNote(c.dataset.id)});
$('#nSearch').addEventListener('input',()=>renderNotes());
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b||b.dataset.tab===A.tab)return;A.tab=b.dataset.tab;render();scrollTo(0,0)});
addEventListener('input',()=>{A.lastAct=Date.now()},{capture:true});
function updateBanner(){
  if(!A.meta)return;
  const nb=A.list.filter(x=>!x.it.bk).length,np=(A.notesAt||0)>(A.meta.lastBackup||0);
  $('#banner').hidden=(!nb&&!np)||A.selecting||(A.tab!=='notas'&&A.cat!==null);
  $('#bannerText').textContent=nb
    ?(nb===A.list.length
      ?(nb===1?'Tu archivo todavía no está en ningún respaldo.':`Tus ${nb} archivos todavía no están en ningún respaldo.`)
      :(nb===1?'1 archivo todavía no está en ningún respaldo.':`${nb} archivos todavía no están en ningún respaldo.`))
    :'Tus notas tienen cambios que no están en ningún respaldo.';
}

/* ---------------- Lista y galería ---------------- */
async function decMeta(it){
  try{return JSON.parse(td.decode(await C.dec(A.key,it.meta.iv,it.meta.ct,aadMeta(it.id))))}
  catch(e){return{name:'Archivo dañado',type:'',size:0,mtime:0,added:0,broken:true}}
}
async function loadList(){
  const items=await S.items(),out=[],ep=A.epoch;
  await pool(items,8,async it=>{out.push({it,m:await decMeta(it)})});
  if(ep!==A.epoch)return;
  out.sort((a,b)=>(b.m.mtime-a.m.mtime)||(b.m.added-a.m.added));
  A.list=out;A.byId=new Map(out.map(x=>[x.it.id,x]));
}
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);needThumb(e.target.dataset.id,$('img',e.target))}},{rootMargin:'900px 0px'});
function render(){
  const g=$('#grid');io.disconnect();g.textContent='';
  if(A.cat!==null&&A.cat!=='none'&&!catById(A.cat))A.cat=null;
  const notes=A.tab==='notas',home=!notes&&A.cat===null,inCat=!notes&&!home;
  $$('#tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===A.tab)));
  $('#notesView').hidden=!notes;g.hidden=notes;$('#cats').hidden=true;
  if(!A.selecting){$('#topNormal').hidden=inCat;$('#topCat').hidden=!inCat;$('#tabs').hidden=inCat;$('#catBar').hidden=!inCat||!!A.pickCover;$('#coverBar').hidden=!A.pickCover}
  $('#fab').setAttribute('aria-label',notes?'Escribir una nota':'Agregar fotos y videos');
  if(notes){$('#empty').hidden=true;renderNotes();updateBanner();return}
  A.view=viewList();
  if(home){renderHome();updateBanner();return}
  g.hidden=false;
  const groups=new Map();
  for(const x of A.view){const d=new Date(x.m.mtime||x.m.added||0);const k=d.getFullYear()*12+d.getMonth();if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
  const frag=document.createDocumentFragment();
  for(const[,xs]of groups){
    const h=document.createElement('div');h.className='month';
    h.innerHTML=`<h2>${esc(fmtMonth(xs[0].m.mtime||xs[0].m.added||0))}</h2><span>${xs.length}</span>`;
    const t=document.createElement('div');t.className='tiles';
    for(const x of xs){
      const b=document.createElement('button');b.className='tile'+(isVid(x.m)?' vid':'')+(A.sel.has(x.it.id)?' sel':'');b.dataset.id=x.it.id;
      b.setAttribute('aria-label',`${kindOf(x.m)==='video'?'Video':'Foto'} del ${fmtDate(x.m.mtime)}`);
      b.innerHTML=`<img alt="" draggable="false">${isVid(x.m)?`<span class="dur">${ICON.play}${x.m.dur?fmtDur(x.m.dur):''}</span>`:''}${x.m.broken?'<span class="bad">Dañado</span>':''}<span class="chk">${ICON.check}</span>`;
      t.append(b);io.observe(b);
    }
    frag.append(h,t);
  }
  g.append(frag);
  $('#catTitle').textContent=catName(A.cat);
  $('#catSum').textContent=countText(A.view);
  $('#bShuffle').disabled=!A.view.some(x=>!x.m.broken&&(isVid(x.m)||isImg(x.m)));
  $('#empty').hidden=A.view.length>0;
  if(A.cat==='none'){$('#emptyT').textContent='Todo tiene categoría';$('#emptyP').textContent='Aquí aparecen las fotos y videos que no están en ninguna categoría.'}
  else{$('#emptyT').textContent=`«${catName(A.cat)}» está vacía`;$('#emptyP').textContent='Toca + para agregar aquí, o desde otra categoría selecciona fotos y usa Mover.'}
  updateBanner();
}
const TQ={q:[],run:0};
// (1.7.4) Las fotos ya abiertas se quedan descifradas en memoria hasta cerrar la página. El tope es para que el teléfono no se quede sin memoria.
const FULL_MAX=40;
function needThumb(id,img){TQ.q.push([id,img]);pumpThumbs()}
function pumpThumbs(){
  while(TQ.run<12&&TQ.q.length){   // 12 a la vez; (1.7.5) primero lo que está en pantalla, de arriba a abajo, y luego lo más cercano
    let k=-1,mejor=Infinity;TQ.q=TQ.q.filter(e=>e[1].isConnected);
    TQ.q.forEach((e,i)=>{const r=e[1].getBoundingClientRect(),d=r.bottom<=0?1e5-r.bottom:r.top>=innerHeight?1e5+r.top-innerHeight:r.top;if(d<mejor){mejor=d;k=i}});
    if(k<0)break;const[id,img]=TQ.q.splice(k,1)[0];TQ.run++;
    (async()=>{try{const x=A.byId.get(id);if(!x)return;const u=await thumbURL(x);if(u&&img.isConnected){img.onload=()=>img.classList.add('on');img.src=u}}catch(e){}finally{TQ.run--;pumpThumbs()}})();
  }
}
async function thumbURL(x){
  const id=x.it.id;if(A.thumbs.has(id))return A.thumbs.get(id);
  if(!x.it.thumb||!A.key)return null;
  const ep=A.epoch;
  const key=A.key,iv=x.it.thumb.iv,g=await MC.get(id);let pt=null;
  if(g&&g.iv.length===iv.length&&g.iv.every((b,i)=>b===iv[i]))pt=await C.dec(key,iv,g.ct,aadThumb(id)).catch(()=>null);
  if(!pt){const ct=await x.it.thumb.ct;pt=await C.dec(key,iv,ct,aadThumb(id));if(ep===A.epoch&&S.m.has(id))MC.put(id,{iv,ct})}
  if(ep!==A.epoch)return null;
  const u=URL.createObjectURL(new Blob([pt],{type:'image/jpeg'}));A.thumbs.set(id,u);return u;
}

/* ---------------- Agregar archivos ---------------- */
function pick(input){
  return new Promise(res=>{
    A.picking=true;input.value='';
    let settled=false;
    const done=v=>{if(settled)return;settled=true;A.picking=false;A.lastAct=Date.now();input.removeEventListener('change',onC);input.removeEventListener('cancel',onX);document.removeEventListener('visibilitychange',onV);res(v)};
    const onC=()=>done([...input.files]),onX=()=>done([]);
    const onV=()=>{if(document.visibilityState==='visible')setTimeout(()=>{if(!settled&&!input.files.length)done([])},2500)};
    input.addEventListener('change',onC);input.addEventListener('cancel',onX);document.addEventListener('visibilitychange',onV);
    input.click();
  });
}
$('#fab').addEventListener('click',async()=>{
  if(A.tab==='notas'){openNote(null);return}
  if(A.pickCover)return;
  if(A.cat===null){const c=await askCategory();if(c===undefined||!A.key)return;openCategory(c)}
  const fs=await pick($('#filePick'));if(fs.length)importFiles(fs);
});

async function importFiles(files){
  busyStart();
  const total=files.reduce((s,f)=>s+f.size,0);let doneBytes=0;
  const P=progress(files.length===1?'Guardando en la bóveda':`Guardando ${files.length} archivos`);
  const bad=[],okFiles=[];let ok=0;
  const into=A.cat&&A.cat!=='none'&&catById(A.cat)?A.cat:null;
  const seen=new Map(A.list.filter(x=>x.m.sha).map(x=>[x.m.sha,x.it.id])),again=[];
  try{
    for(let i=0;i<files.length;i++){
      const f=files[i];
      const upd=fr=>P.set(f.name||'archivo',(doneBytes+f.size*fr)/Math.max(1,total),`${i+1} de ${files.length}`,fmtSize(doneBytes+f.size*fr)+' de '+fmtSize(total));
      upd(0);
      try{
        const r=await addFile(f,upd);ok++;okFiles.push(f);
        if(into)A.org.map[r.id]=into;
        if(seen.has(r.sha))again.push(r.id);else seen.set(r.sha,r.id);
      }catch(e){console.error(e);bad.push(f.name)}
      doneBytes+=f.size;
    }
  }finally{P.close()}
  if(into&&A.key)await saveOrg();
  await loadList();render();
  busyEnd();
  if(!A.key)return;
  if(again.length){
    const v=await sheet({title:again.length===1?'Ese archivo ya estaba en la bóveda':`${again.length} archivos ya estaban en la bóveda`,
      body:`<p>${again.length===1?'Es idéntico a uno que ya tenías, así que quedó repetido.':'Son idénticos a otros que ya tenías, así que quedaron repetidos.'}</p>`,
      actions:[{label:again.length===1?'Quitar la copia nueva':'Quitar las copias nuevas',kind:'primary',value:1},{label:'Dejarlas',value:0}]});
    if(v===1&&A.key){
      for(const id of again){await S.delItem(id);delete A.org.map[id]}
      await saveOrg();ok-=again.length;await loadList();render();
      toast(again.length===1?'Se quitó la copia.':`Se quitaron ${again.length} copias.`);
    }
  }
  if(bad.length)await sheet({title:'Algunos archivos no se guardaron',body:`<p>${bad.map(esc).join('<br>')}</p><p>Intenta agregarlos otra vez. Si vuelve a pasar, puede que el celular se haya quedado sin espacio.</p>`,actions:[{label:'Entendido',kind:'primary'}]});
  if(ok&&AND&&okFiles.length&&nat('puedeBorrar')){await offerDeleteOriginals(ok,okFiles);return}
  if(ok&&!A.meta.noReminder){
    const v=await sheet({title:ok===1?'Listo: 1 archivo guardado':`Listo: ${ok} archivos guardados`,
      body:'<p>Ya están cifrados dentro de la bóveda. Los originales siguen en tu galería.</p><p>Antes de borrarlos de ahí (y de Google Fotos, si lo usas), crea un respaldo y guárdalo en otro lugar.</p>',
      actions:[{label:'Crear respaldo ahora',kind:'primary',value:'bk'},{label:'Después',value:'later'},{label:'No volver a mostrar',kind:'quiet',value:'never'}]});
    if(v==='never'){A.meta.noReminder=true;await S.setMeta(A.meta)}
    if(v==='bk')exportBackup();
  }else if(ok)toast(ok===1?'1 archivo guardado.':`${ok} archivos guardados.`);
}
async function offerDeleteOriginals(ok,files){
  const uno=files.length===1;
  const v=await sheet({title:ok===1?'Listo: 1 archivo guardado':`Listo: ${ok} archivos guardados`,
    body:`<p>Ya ${ok===1?'está cifrado':'están cifrados'} dentro de la bóveda.</p><p>¿Borrar ${uno?'el original':`los ${files.length} originales`} de tu teléfono? Se ${uno?'borra':'borran'} para siempre, sin pasar por la papelera. Si usas Google Fotos, ahí ${uno?'sigue':'siguen'} hasta que ${uno?'lo':'los'} borres.</p>`,
    actions:[{label:uno?'Borrar el original':'Borrar los originales',kind:'primary',value:'del'},{label:uno?'Dejarlo':'Dejarlos',value:0}]});
  if(!A.key)return;
  let borrados=0;
  if(v==='del'){
    A.picking=true;let r;
    try{r=await natAsync('borrarOriginales',JSON.stringify(files.map(f=>({n:f.name||'',s:f.size}))))}
    finally{A.picking=false;A.lastAct=Date.now()}
    if(!A.key)return;
    borrados=r&&r.borrados||0;
    if(r&&r.cancel&&!borrados)toast('No se borró nada.');
    else if(borrados&&borrados>=(r.total||files.length))toast(borrados===1?'Se borró el original.':`Se borraron ${borrados} originales.`);
    else await sheet({title:borrados?`Se borraron ${borrados} de ${files.length}`:'No se pudieron borrar',
      body:`<p>${borrados?'Los demás':uno?'El original':'Los originales'} ${borrados||!uno?'siguen':'sigue'} en tu teléfono. ${borrados||!uno?'Bórralos':'Bórralo'} desde tu galería si quieres.</p><p>En la bóveda todo quedó guardado.</p>`,
      actions:[{label:'Entendido',kind:'primary'}]});
  }
  if(!A.key||A.meta.noReminder)return;
  const r2=await sheet({title:'Crea un respaldo',
    body:borrados?'<p>Mientras no tengas un respaldo, la bóveda es la única copia de lo que borraste. Crea uno y guárdalo en otro lugar: la nube o tu otro celular.</p>'
                 :'<p>Antes de borrar los originales (y de Google Fotos, si lo usas), crea un respaldo y guárdalo en otro lugar.</p>',
    actions:[{label:'Crear respaldo ahora',kind:'primary',value:'bk'},{label:'Después',value:'later'},{label:'No volver a mostrar',kind:'quiet',value:'never'}]});
  if(r2==='never'){A.meta.noReminder=true;await S.setMeta(A.meta)}
  if(r2==='bk')exportBackup();
}
async function addFile(f,onp){
  const id=hex(rnd(16));
  const info={name:f.name||'archivo',type:f.type||guessType(f.name||''),size:f.size,mtime:f.lastModified||Date.now(),added:Date.now()};
  let thumb=null;
  try{thumb=await makeThumb(f,info)}catch(e){}
  if(thumb)try{info.dh=await dhashJpeg(thumb)}catch(e){}
  const n=Math.max(1,Math.ceil(f.size/CH)),chunks=[],hs=[];
  try{
    let th=null;
    if(thumb){const e=await C.enc(A.key,thumb,aadThumb(id));th={iv:e.iv,ct:e.ct}}
    S.nuevo(id,th);
    for(let i=0;i<n;i++){
      const buf=await f.slice(i*CH,Math.min(f.size,(i+1)*CH)).arrayBuffer();
      hs.push(await sha256(buf));
      const e=await C.enc(A.key,buf,aadChunk(id,i,n));
      await S.putChunk(id+':'+i,new Blob([e.ct]));
      chunks.push({iv:e.iv,len:e.ct.length});
      onp((i+1)/n);
    }
    info.sha=hex(await sha256(concatU8(hs)));
    const me=await C.enc(A.key,te.encode(JSON.stringify(info)),aadMeta(id));
    await S.putItem({id,v:1,meta:{iv:me.iv,ct:me.ct},thumb:th,chunks,bk:false});
  }catch(err){try{await S.delItem(id)}catch(e){}throw err}
  return {id,sha:info.sha};
}
async function makeThumb(f,info){
  if(isImg(info)){
    let src;
    try{src=await createImageBitmap(f,{imageOrientation:'from-image'})}
    catch(e){src=await new Promise((res,rej)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
    const w=src.width||src.naturalWidth,h=src.height||src.naturalHeight;info.w=w;info.h=h;
    const out=await drawThumb(src,w,h);if(src.close)src.close();return out;
  }
  if(isVid(info)){
    if(AND){
      try{const r=await natAsync('miniaturaOriginal',f.name||'',f.size);if(r&&r.ok&&r.jpg){if(r.dur)info.dur=r.dur;if(r.w){info.w=r.w;info.h=r.h}return B64.dec(r.jpg)}}catch(e){}
    }
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
    const u=URL.createObjectURL(f);v.src=u;
    try{
      await waitEvt(v,'loadeddata',12000);
      info.dur=isFinite(v.duration)?v.duration:0;info.w=v.videoWidth;info.h=v.videoHeight;
      const t=Math.min(1,(info.dur||0)*0.1);
      if(t>0.05){v.currentTime=t;try{await waitEvt(v,'seeked',6000)}catch(e){}}
      if(!v.videoWidth)return null;
      return await drawThumb(v,v.videoWidth,v.videoHeight);
    }finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(u)}
  }
  return null;
}
async function drawThumb(src,w,h){
  if(!w||!h)return null;
  const sc=Math.min(1,420/Math.min(w,h),900/Math.max(w,h));
  const cw=Math.max(1,Math.round(w*sc)),ch=Math.max(1,Math.round(h*sc));
  const c=document.createElement('canvas');c.width=cw;c.height=ch;
  const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,cw,ch);
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));
  c.width=c.height=0;
  return b?new Uint8Array(await b.arrayBuffer()):null;
}

/* ---------------- Abrir un archivo completo ---------------- */
async function fullBlob(x,onp){
  const{it,m}=x,n=it.chunks.length,key=A.key,ep=A.epoch;
  let blob=new Blob([],{type:m.type});
  for(let i=0;i<n;i++){
    if(ep!==A.epoch)throw new Error('cerrada');
    const c=await S.getChunk(it.id+':'+i);
    if(!c)throw new Error('Falta una parte del archivo.');
    const pt=await C.dec(key,it.chunks[i].iv,new Uint8Array(await c.arrayBuffer()),aadChunk(it.id,i,n));
    blob=new Blob([blob,pt],{type:m.type});
    onp&&onp((i+1)/n);
  }
  return blob;
}
async function download(blob,name,tipo='copia',onp){
  if(AND)return natSave(blob,name,tipo,onp);
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;a.download=name;a.rel='noopener';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),120000);
  return {ok:true,donde:'Descargas',nombre:name};
}
function b64Of(b){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const s=fr.result;res(s.slice(s.indexOf(',')+1))};fr.onerror=()=>rej(fr.error||new Error('lectura'));fr.readAsDataURL(b)})}
async function natSave(blob,name,tipo,onp){
  // tipo 'respaldo': Android pregunta dónde guardarlo (Drive, Descargas, USB…); 'copia': va directo a Descargas
  const pk=tipo!=='ver';if(pk)A.picking=true;let r;
  try{r=await natAsync('guardarAbrir',tipo,name,blob.type||guessType(name)||'application/octet-stream')}
  finally{if(pk)A.picking=false;A.lastAct=Date.now()}
  if(!r||!r.ok)return r||{ok:false};
  const STEP=3*1024*1024;
  try{
    for(let o=0;o<blob.size;o+=STEP){
      const s=await b64Of(blob.slice(o,o+STEP));
      if(!AND.guardarParte(r.h,s))throw new Error('No se pudo escribir el archivo. Puede que no haya espacio.');
      onp&&onp(Math.min(1,(o+STEP)/blob.size));
    }
  }catch(e){try{AND.guardarFin(r.h,false)}catch(_){}return {ok:false,msg:e.message||String(e)}}
  let err='';try{err=AND.guardarFin(r.h,true)||''}catch(e){err=String(e)}
  return err?{ok:false,msg:err}:{ok:true,h:r.h,donde:r.donde||'',nombre:r.nombre||name};
}
// Manda un archivo de la bóveda a Android descifrándolo por partes: nunca se arma el archivo completo en la memoria
// de la página (la página tiene poco espacio para archivos grandes; armar video tras video la llenaba).
// seguir(): si devuelve false se deja a medias (ya no hace falta) y Android borra lo que llevaba.
async function natSendItem(x,tipo,onp,seguir){
  const{it,m}=x,n=it.chunks.length,key=A.key,ep=A.epoch;
  const name=m.name||(isVid(m)?'video.mp4':'archivo');
  const mime=m.type||guessType(name)||'application/octet-stream';
  const pk=tipo!=='ver';if(pk)A.picking=true;let r;
  try{r=await(tipo==='ver'?natAsyncT(30000,'guardarAbrir',tipo,name,mime):natAsync('guardarAbrir',tipo,name,mime))}
  finally{if(pk)A.picking=false;A.lastAct=Date.now()}
  if(!r||!r.ok)return r||{ok:false};
  try{
    for(let i=0;i<n;i++){
      if(ep!==A.epoch||!A.key)throw new Error('cerrada');
      if(seguir&&!seguir())return(AND.guardarFin(r.h,false),{ok:false,cancel:true});
      const c=await S.getChunk(it.id+':'+i);
      if(!c)throw new Error('Falta una parte del archivo.');
      let pt=await C.dec(key,it.chunks[i].iv,new Uint8Array(await c.arrayBuffer()),aadChunk(it.id,i,n));
      let s=B64.enc(pt);pt=null;
      if(!AND.guardarParte(r.h,s))throw new Error('No se pudo escribir el archivo. Puede que no haya espacio.');
      s=null;onp&&onp((i+1)/n);
    }
  }catch(e){try{AND.guardarFin(r.h,false)}catch(_){}return{ok:false,msg:e.message||String(e)}}
  let err='';try{err=AND.guardarFin(r.h,true)||''}catch(e){err=String(e)}
  return err?{ok:false,msg:err}:{ok:true,h:r.h,donde:r.donde||'',nombre:r.nombre||name};
}
async function saveCopies(xs){
  const v=await sheet({title:xs.length===1?'Sacar una copia al celular':`Sacar ${xs.length} copias al celular`,
    body:'<p>La copia se guarda en Descargas <b>sin cifrar</b>, así que cualquiera con tu celular podrá verla y puede aparecer en tu galería. Lo que está en la bóveda no cambia.</p>',
    actions:[{label:'Sacar copia',kind:'primary',value:1},{label:'Cancelar',value:0}]});
  if(v!==1)return;
  busyStart();const P=progress('Preparando la copia');let saved=0,donde='';
  try{
    for(let i=0;i<xs.length;i++){
      const x=xs[i];
      const onp=fr=>P.set(x.m.name,(i+fr)/xs.length,`${i+1} de ${xs.length}`,'');
      const r=AND?await natSendItem(x,'copia',onp):await download(await fullBlob(x,onp),x.m.name||'archivo','copia');
      if(!r.ok){if(r.cancel){P.close();busyEnd();if(A.key&&saved)toast(saved===1?'Se guardó 1 copia.':`Se guardaron ${saved} copias.`);return}throw new Error(r.msg||'copia')}
      saved++;donde=r.donde;
      if(xs.length>1&&!AND)await sleep(400);
    }
  }catch(e){P.close();busyEnd();if(A.key)toast('No se pudo sacar la copia.');return}
  P.close();busyEnd();
  const en=donde==='Descargas'?' en Descargas':'';
  toast(xs.length===1?`Copia guardada${en}.`:`${xs.length} copias guardadas${en}.`);
}
async function deleteItems(xs){
  const nb=xs.filter(x=>!x.it.bk).length;
  const what=xs.length===1?(kindOf(xs[0].m)==='video'?'este video':'esta foto'):`estos ${xs.length} archivos`;
  const v=await sheet({title:`¿Borrar ${what}?`,
    body:`<p>Se borra${xs.length===1?'':'n'} de la bóveda y de tu carpeta para siempre.</p>`+(nb?`<p style="color:var(--brass2)">${nb===xs.length?(xs.length===1?'No está':'No están'):`${nb} de ellos no están`} en ningún respaldo, así que no habrá forma de recuperar${nb===1?'lo':'los'}.</p>`:''),
    actions:[{label:'Borrar',kind:'danger',value:1},{label:'Cancelar',value:0}]});
  if(v!==1)return false;
  busyStart();
  for(const x of xs){
    await S.delItem(x.it.id);
    const u=A.thumbs.get(x.it.id);if(u){URL.revokeObjectURL(u);A.thumbs.delete(x.it.id)}
    const f=A.full.get(x.it.id);if(f){URL.revokeObjectURL(f);A.full.delete(x.it.id)}
  }
  const ids=new Set(xs.map(x=>x.it.id));
  A.list=A.list.filter(x=>!ids.has(x.it.id));for(const id of ids){A.byId.delete(id);if(A.org)delete A.org.map[id]}
  if(A.org&&A.key)await saveOrg();
  busyEnd();
  toast(xs.length===1?'Se borró.':`Se borraron ${xs.length} archivos.`);
  return true;
}

/* ---------------- Selección ---------------- */
let lp=null;
const grid=$('#grid');
grid.addEventListener('pointerdown',e=>{
  const t=e.target.closest('.tile');if(!t)return;
  lp={t,x:e.clientX,y:e.clientY,fired:false,timer:setTimeout(()=>{lp.fired=true;if(!A.selecting)enterSelect();toggleSel(t);navigator.vibrate&&navigator.vibrate(15)},450)};
});
grid.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10)clearTimeout(lp.timer)});
['pointerup','pointercancel','pointerleave'].forEach(ev=>grid.addEventListener(ev,()=>{if(lp)clearTimeout(lp.timer)}));
grid.addEventListener('contextmenu',e=>e.preventDefault());
let cardLP=null;
grid.addEventListener('pointerdown',e=>{const c=e.target.closest('.ccard');if(!c||!catById(c.dataset.cat))return;cardLP={id:c.dataset.cat,x:e.clientX,y:e.clientY,fired:false,t:setTimeout(()=>{cardLP.fired=true;navigator.vibrate&&navigator.vibrate(15);catOptions(c.dataset.cat)},500)}});
grid.addEventListener('pointermove',e=>{if(cardLP&&Math.hypot(e.clientX-cardLP.x,e.clientY-cardLP.y)>10)clearTimeout(cardLP.t)});
['pointerup','pointercancel','pointerleave'].forEach(ev=>grid.addEventListener(ev,()=>{if(cardLP)clearTimeout(cardLP.t)}));
grid.addEventListener('click',async e=>{
  const card=e.target.closest('.ccard');
  if(card){
    if(cardLP&&cardLP.fired){cardLP=null;return}
    const id=card.dataset.cat;
    if(id==='+'){const n=await newCategory();if(n)openCategory(n);return}
    openCategory(id);return;
  }
  const t=e.target.closest('.tile');if(!t)return;
  if(lp&&lp.fired){lp=null;return}
  if(A.pickCover){const x=A.byId.get(t.dataset.id);if(x){if(!x.it.thumb){toast('Ese no tiene vista previa. Elige otro.');return}setCover(x)}return}
  if(A.selecting){toggleSel(t);return}
  openViewer(A.view,A.view.findIndex(x=>x.it.id===t.dataset.id));
});
function enterSelect(){
  if(A.selecting)return;A.selecting=true;A.sel.clear();
  $('#app').classList.add('selecting');$('#topNormal').hidden=true;$('#topCat').hidden=true;$('#catBar').hidden=true;$('#topSel').hidden=false;$('#fab').hidden=true;$('#selbar').hidden=false;$('#banner').hidden=true;$('#cats').hidden=true;$('#tabs').hidden=true;
  updSel();pushLayer(()=>exitSelect(true));
}
function exitSelect(fromLayer){
  if(!A.selecting)return;A.selecting=false;A.sel.clear();
  $('#app').classList.remove('selecting');$('#topSel').hidden=true;$('#fab').hidden=false;$('#selbar').hidden=true;
  $$('.tile.sel').forEach(t=>t.classList.remove('sel'));
  const inCat=A.tab!=='notas'&&A.cat!==null;
  $('#topNormal').hidden=inCat;$('#topCat').hidden=!inCat;$('#catBar').hidden=!inCat||!!A.pickCover;$('#tabs').hidden=inCat;updateBanner();
}
function toggleSel(t){const id=t.dataset.id;if(A.sel.has(id))A.sel.delete(id);else A.sel.add(id);t.classList.toggle('sel',A.sel.has(id));updSel()}
function updSel(){const n=A.sel.size;$('#selCount').textContent=n===1?'1 seleccionado':`${n} seleccionados`;$('#selSave').disabled=!n;$('#selDel').disabled=!n;$('#selMove').disabled=!n;$('#bSelAll').textContent=n&&n===A.view.length?'Ninguno':'Todo'}
$('#bSelect').addEventListener('click',()=>{if(A.pickCover)return;if(A.view.length)enterSelect();else toast('Todavía no hay nada que seleccionar.')});
$('#bSelX').addEventListener('click',()=>closeTop());
$('#bSelAll').addEventListener('click',()=>{const all=A.sel.size!==A.view.length;A.sel=new Set(all?A.view.map(x=>x.it.id):[]);$$('.tile').forEach(t=>t.classList.toggle('sel',A.sel.has(t.dataset.id)));updSel()});
const selected=()=>A.list.filter(x=>A.sel.has(x.it.id));
$('#selSave').addEventListener('click',()=>saveCopies(selected()));
$('#selDel').addEventListener('click',async()=>{if(await deleteItems(selected())){closeTop();render()}});
$('#selMove').addEventListener('click',async()=>{if(await moveItems(selected())){await closeTop();render()}});

/* ---------------- Visor ---------------- */
const V={list:[],onClose:null,i:-1,ep:0,el:null,ph:null,vurl:null,s:1,tx:0,ty:0,dx:0,dy:0,ptrs:new Map(),mode:null,start:null,pinch:null,moved:false,lastTap:0,tapT:null,layer:null};
const stage=$('#vstage');
function openViewer(list,i,onClose){
  if(i<0||!list.length)return;
  V.list=list;V.onClose=onClose||null;
  $('#viewer').hidden=false;$('#viewer').classList.remove('bare');$('#viewer').style.background='';
  V.layer=pushLayer(()=>closeViewerNow());
  showAt(i);
}
function closeViewerNow(quiet){
  if($('#viewer').hidden)return;
  clearStage();V.i=-1;V.ep++;$('#viewer').hidden=true;
  const cb=V.onClose;V.onClose=null;V.list=[];if(cb&&!quiet)cb();
}
function clearStage(){
  if(V.el&&V.el.tagName==='VIDEO'){try{V.el.pause()}catch(e){}V.el.removeAttribute('src');V.el.load()}
  if(V.vurl){URL.revokeObjectURL(V.vurl);V.vurl=null}
  stage.textContent='';V.el=null;V.ph=null;V.vblob=null;
}
function cacheFull(id,u){A.full.set(id,u);while(A.full.size>FULL_MAX){const[k,v]=A.full.entries().next().value;if(k===V.list[V.i]?.it.id)break;URL.revokeObjectURL(v);A.full.delete(k)}}
async function showAt(i,from=0){
  if(i<0||i>=V.list.length)return;
  const ep=++V.ep;V.i=i;clearStage();resetZoom();
  const x=V.list[i];
  $('#vDate').textContent=fmtShort(x.m.mtime||x.m.added);
  $('#vName').textContent=x.m.name;
  if(x.m.broken){stage.innerHTML='<p class="vmsg">Este archivo está dañado y no se puede abrir.</p>';return}
  try{const tu=await thumbURL(x);if(tu&&ep===V.ep){const ph=new Image();ph.className='vph';ph.src=tu;ph.alt='';stage.append(ph);V.ph=ph}}catch(e){}
  if(ep!==V.ep)return;
  const vid=isVid(x.m);
  let url=vid?null:A.full.get(x.it.id),loader=null;
  if(vid)url=VID.url(x);   // por pedazos
  try{
    if(!url){
      const lt=setTimeout(()=>{if(ep!==V.ep)return;loader=document.createElement('div');loader.className='vload';loader.innerHTML=`${vid?'Abriendo video':'Abriendo'}<div class="bar"><i></i></div>`;stage.append(loader)},180);
      const b=await fullBlob(x,fr=>{if(loader)$('.bar i',loader).style.width=Math.round(fr*100)+'%'});
      clearTimeout(lt);
      if(ep!==V.ep){if(!vid){cacheFull(x.it.id,URL.createObjectURL(b))}return}
      url=URL.createObjectURL(b);
      if(vid){V.vurl=url;V.vblob=b}else cacheFull(x.it.id,url);
    }
  }catch(e){if(ep===V.ep){loader&&loader.remove();stage.insertAdjacentHTML('beforeend','<p class="vmsg">No se pudo abrir este archivo.</p>')}return}
  loader&&loader.remove();
  let el;
  if(vid){el=document.createElement('video');el.controls=true;el.playsInline=true;el.preload='auto';el.autoplay=true;
    el.addEventListener('loadeddata',()=>{if(ep===V.ep&&el.paused)el.play().catch(()=>{})},{once:true})}   // se reproduce solo al abrirlo
  else if(isImg(x.m)){el=new Image();el.alt=x.m.name;el.draggable=false}
  else{stage.insertAdjacentHTML('beforeend',`<p class="vmsg">Este tipo de archivo no se puede ver aquí, pero está guardado. Puedes sacar una copia para abrirlo con otra app.</p>`);return}
  el.className='vmedia';
  el.addEventListener(vid?'loadeddata':'load',()=>{if(V.ph){V.ph.remove();V.ph=null}},{once:true});
  if(vid&&AND)el.addEventListener('loadedmetadata',()=>{if(ep===V.ep&&!el.videoWidth)nativeVideo(x,ep)},{once:true});   // se oye pero no se ve
  el.addEventListener('error',()=>{if(ep!==V.ep)return;if(vid&&AND){nativeVideo(x,ep);return}el.remove();if(V.ph){V.ph.remove();V.ph=null}stage.insertAdjacentHTML('beforeend','<p class="vmsg">Este formato no se puede mostrar aquí, pero está guardado. Puedes sacar una copia para abrirlo con otra app.</p>')},{once:true});
  el.src=url;
  if(from){el.style.transition='none';el.style.opacity='0';el.style.transform=`translateX(${from*40}px)`;requestAnimationFrame(()=>{el.style.transition='transform .2s ease,opacity .2s ease';el.style.opacity='1';el.style.transform='none';setTimeout(()=>{if(el===V.el)el.style.transition=''},220)})}
  stage.append(el);V.el=el;
  // Precargar fotos vecinas
  for(const j of[i+1,i-1]){const y=V.list[j];if(y&&isImg(y.m)&&!A.full.has(y.it.id)){fullBlob(y).then(b=>{if(V.i!==-1&&!A.full.has(y.it.id))cacheFull(y.it.id,URL.createObjectURL(b))}).catch(()=>{})}}
}
/* ---------------- Modo aleatorio (tipo TikTok) ----------------
   Prepara los 2 siguientes y guarda el anterior. Cuando salen todos, se revuelven otra vez. */
const FEED={on:false,list:[],seq:[],pos:-1,hojas:new Map(),layer:null};
function shuffled(n){const a=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function feedAt(k){
  while(FEED.seq.length<=k){
    const s=shuffled(FEED.list.length);
    if(FEED.seq.length&&s.length>1&&s[0]===FEED.seq[FEED.seq.length-1])[s[0],s[1]]=[s[1],s[0]];   // que no se repita el mismo seguido
    FEED.seq.push(...s);
  }
  return FEED.list[FEED.seq[k]];
}
const fpista=$('#fpista');
function openFeed(){
  const xs=A.view.filter(x=>!x.m.broken&&(isVid(x.m)||isImg(x.m)));
  if(!xs.length){toast('No hay fotos ni videos en esta categoría.');return}
  FEED.on=true;FEED.list=xs;FEED.seq=[];FEED.pos=-1;fpista.textContent='';$('#feedw').hidden=false;fpista.scrollTop=0;
  FEED.layer=pushLayer(()=>feedEnd());feedGo(0);
}
function feedEnd(){
  if(!FEED.on)return;FEED.on=false;for(const h of FEED.hojas.values())h.quitar();FEED.hojas.clear();
  $('#feedw').hidden=true;fpista.textContent='';VID.memo.clear();A.lastAct=Date.now();
}
function feedGo(p){
  FEED.pos=p;A.lastAct=Date.now();
  while(fpista.children.length<p+4)fpista.append(document.createElement('section'));
  for(const[k,h]of FEED.hojas)if(k<p-1||k>p+2){h.quitar();FEED.hojas.delete(k)}
  for(const k of[p,p+1,p+2,p-1])if(k>=0&&!FEED.hojas.has(k))FEED.hojas.set(k,feedHoja(feedAt(k),fpista.children[k]));
  for(const[k,h]of FEED.hojas)h.activa(k===p);
}
fpista.addEventListener('scroll',()=>{if(FEED.on){const p=Math.round(fpista.scrollTop/fpista.clientHeight);if(p!==FEED.pos)feedGo(p)}},{passive:true});
$('#feedX').addEventListener('click',()=>closeTop());
$('#bShuffle').addEventListener('click',()=>openFeed());
function feedHoja(x,sec){
  let vivo=true,act=false,url=null,vid=null;const im=new Image();im.alt='';sec.append(im);
  thumbURL(x).then(u=>{if(vivo&&u&&!im.src)im.src=u}).catch(()=>{});
  const falla=()=>{if(!vivo||$('p',sec))return;const p=document.createElement('p');p.textContent='No se pudo abrir este archivo.\nDesliza para ver otro.';sec.append(p)};
  const toca=()=>{if(act&&vid)vid.play().catch(()=>{vid.muted=true;vid.play().catch(()=>{})})};
  if(isVid(x.m)){
    vid=document.createElement('video');vid.loop=vid.playsInline=true;vid.preload='auto';
    const r=document.createElement('input'),pz=document.createElement('span');r.type='range';r.min=0;r.max=1000;r.value=0;r.setAttribute('aria-label','Avance');pz.textContent='▶';pz.hidden=true;
    vid.onloadeddata=()=>vid.classList.add('on');vid.onplay=()=>{pz.hidden=true};
    vid.ontimeupdate=()=>{if(vid.duration)r.value=vid.currentTime/vid.duration*1000};
    r.oninput=()=>{if(vid.duration)vid.currentTime=r.value/1000*vid.duration};
    vid.onclick=()=>{if(vid.paused)toca();else{vid.pause();pz.hidden=false}};
    vid.onerror=()=>{vid.classList.remove('on');falla()};
    const s=VID.url(x);if(s)vid.src=s;else fullBlob(x).then(b=>{if(vivo){vid.src=url=URL.createObjectURL(b);toca()}}).catch(falla);
    sec.append(vid,pz,r);
  }else fullBlob(x).then(b=>{if(!vivo)return;const g=new Image();g.alt='';g.onload=()=>{if(vivo)im.replaceWith(g)};g.onerror=falla;g.src=url=URL.createObjectURL(b)}).catch(falla);
  return{activa(a){if(a===act)return;act=a;if(!vid)return;if(a)toca();else{vid.pause();if(vid.readyState)vid.currentTime=0}},
    quitar(){vivo=false;if(vid){vid.onerror=null;vid.pause();vid.removeAttribute('src');vid.load()}if(url)URL.revokeObjectURL(url);sec.textContent=''}};
}

function resetZoom(){V.s=1;V.tx=V.ty=V.dx=V.dy=0;apply()}
function apply(anim){
  if(!V.el)return;
  V.el.style.transition=anim?'transform .22s ease':'';
  V.el.style.transform=`translate(${V.tx+V.dx}px,${V.ty+V.dy}px) scale(${V.s})`;
  const bg=V.dy?Math.max(.35,1-Math.abs(V.dy)/500):1;$('#viewer').style.background=`rgba(0,0,0,${bg})`;
}
function clampPan(){
  if(!V.el)return;const W=stage.clientWidth,H=stage.clientHeight;
  let cw=W,chh=H;
  if(V.el.tagName==='IMG'&&V.el.naturalWidth){const ar=V.el.naturalWidth/V.el.naturalHeight;cw=Math.min(W,H*ar);chh=cw/ar}
  const mx=Math.max(0,(cw*V.s-W)/2),my=Math.max(0,(chh*V.s-H)/2);
  V.tx=Math.max(-mx,Math.min(mx,V.tx));V.ty=Math.max(-my,Math.min(my,V.ty));
}
const rel=(x,y)=>({x:x-stage.clientWidth/2,y:y-stage.clientHeight/2});
stage.addEventListener('pointerdown',e=>{
  if(!V.el)return;
  if(V.el.tagName==='VIDEO'){const r=V.el.getBoundingClientRect();if(e.clientY>r.bottom-90)return}
  else{try{stage.setPointerCapture(e.pointerId)}catch(_){}}
  V.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(V.ptrs.size===1){V.start={x:e.clientX,y:e.clientY,tx:V.tx,ty:V.ty,t:Date.now()};V.mode=null;V.moved=false}
  else if(V.ptrs.size===2&&V.el.tagName==='IMG'){
    const[a,b]=[...V.ptrs.values()];const c=rel((a.x+b.x)/2,(a.y+b.y)/2);
    V.pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:V.s,cx:c.x,cy:c.y,tx:V.tx,ty:V.ty};V.mode='pinch';V.dx=V.dy=0;V.moved=true;
  }
});
stage.addEventListener('pointermove',e=>{
  if(!V.ptrs.has(e.pointerId))return;
  V.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(V.mode==='pinch'&&V.ptrs.size>=2){
    const[a,b]=[...V.ptrs.values()];const c=rel((a.x+b.x)/2,(a.y+b.y)/2),p=V.pinch;
    const ns=Math.max(1,Math.min(6,p.s*Math.hypot(a.x-b.x,a.y-b.y)/p.d));
    V.tx=c.x-(p.cx-p.tx)*(ns/p.s);V.ty=c.y-(p.cy-p.ty)*(ns/p.s);V.s=ns;clampPan();apply();return;
  }
  if(!V.start||V.ptrs.size!==1)return;
  const dx=e.clientX-V.start.x,dy=e.clientY-V.start.y;
  if(!V.moved&&Math.hypot(dx,dy)>8)V.moved=true;
  if(!V.moved)return;
  if(V.s>1.01){V.mode='pan';V.tx=V.start.tx+dx;V.ty=V.start.ty+dy;clampPan();apply();return}
  if(!V.mode)V.mode=Math.abs(dx)>Math.abs(dy)?'swipe':(dy>0?'down':'none');
  if(V.mode==='swipe'){const edge=(dx>0&&V.i===0)||(dx<0&&V.i===V.list.length-1);V.dx=edge?dx*.3:dx;apply()}
  else if(V.mode==='down'){V.dy=Math.max(0,dy);V.dx=dx*.3;apply()}
});
function endPtr(e){
  if(!V.ptrs.has(e.pointerId))return;
  V.ptrs.delete(e.pointerId);
  if(V.mode==='pinch'){
    if(V.ptrs.size===1){const[p]=[...V.ptrs.values()];V.start={x:p.x,y:p.y,tx:V.tx,ty:V.ty,t:Date.now()};V.mode=V.s>1.01?'pan':null}
    if(V.s<1.05){V.s=1;V.tx=V.ty=0;apply(true)}
    return;
  }
  if(V.ptrs.size)return;
  const W=stage.clientWidth;
  if(V.mode==='swipe'){
    const dt=Date.now()-V.start.t,fast=Math.abs(V.dx)>30&&dt<250,dir=V.dx<0?1:-1,ni=V.i+dir;
    if((Math.abs(V.dx)>W*0.22||fast)&&ni>=0&&ni<V.list.length){
      V.dx=-dir*W;apply(true);setTimeout(()=>showAt(ni,dir),180);
    }else{V.dx=0;apply(true)}
  }else if(V.mode==='down'){
    if(V.dy>110)closeTop();else{V.dx=V.dy=0;apply(true)}
  }else if(!V.moved&&V.el){onTap(e)}
  V.mode=null;V.start=null;
}
stage.addEventListener('pointerup',endPtr);stage.addEventListener('pointercancel',endPtr);
function onTap(e){
  if(V.el.tagName==='VIDEO')return;
  const now=Date.now();
  if(now-V.lastTap<280){
    clearTimeout(V.tapT);V.lastTap=0;
    if(V.s>1.01){V.s=1;V.tx=V.ty=0}
    else{const p=rel(e.clientX,e.clientY),ns=2.5;V.tx=p.x-(p.x-V.tx)*(ns/V.s);V.ty=p.y-(p.y-V.ty)*(ns/V.s);V.s=ns;clampPan()}
    apply(true);return;
  }
  V.lastTap=now;
  V.tapT=setTimeout(()=>$('#viewer').classList.toggle('bare'),280);
}
$('#vBack').addEventListener('click',()=>closeTop());
$('#vSave').addEventListener('click',()=>{const x=V.list[V.i];if(x)saveCopies([x])});
$('#vMove').addEventListener('click',()=>{const x=V.list[V.i];if(x)moveItems([x])});
$('#vDel').addEventListener('click',async()=>{
  const x=V.list[V.i];if(!x)return;const i=V.i;
  if(!await deleteItems([x]))return;
  V.list=V.list.filter(y=>A.byId.has(y.it.id));
  render();
  if(!V.list.length){closeTop();return}
  showAt(Math.min(i,V.list.length-1));
});
$('#vInfo').addEventListener('click',()=>{
  const x=V.list[V.i];if(!x)return;const m=x.m;const cc=catOf(x);
  sheet({title:'Detalles',body:`<dl>
    <dt>Nombre</dt><dd>${esc(m.name)}</dd>
    <dt>Categoría</dt><dd>${cc?esc(catById(cc).name):'Sin categoría'}</dd>
    <dt>Fecha</dt><dd>${esc(fmtDate(m.mtime,true))}</dd>
    ${m.w?`<dt>Tamaño</dt><dd>${m.w} × ${m.h} px</dd>`:''}
    ${m.dur?`<dt>Duración</dt><dd>${fmtDur(m.dur)}</dd>`:''}
    <dt>Peso</dt><dd>${fmtSize(m.size)}</dd>
    <dt>En la bóveda desde</dt><dd>${esc(fmtDate(m.added,true))}</dd>
    <dt>Guardado en</dt><dd>Tu carpeta cifrada</dd></dl>`,
    actions:[{label:'Cerrar',kind:'primary'}]});
});
addEventListener('keydown',e=>{
  A.lastAct=Date.now();
  if(e.key==='Escape'&&layers.length){closeTop();return}
  if($('#viewer').hidden||$('.scrim'))return;
  if(e.key==='ArrowRight'&&V.i<V.list.length-1)showAt(V.i+1,1);
  if(e.key==='ArrowLeft'&&V.i>0)showAt(V.i-1,-1);
});
addEventListener('resize',()=>{if(V.el){clampPan();apply()}});

/* ---------------- Revisar repetidos ---------------- */
const D={groups:[],i:0,keep:null,checked:0};
$('#sDups').addEventListener('click',openDups);
$('#dBack').addEventListener('click',()=>closeTop());
async function openDups(){
  const B=$('#dupBody');
  $('#dups').hidden=false;$('#dups').scrollTop=0;pushLayer(()=>{$('#dups').hidden=true});
  B.innerHTML='<div class="dprog"><p id="dpT">Buscando repetidos…</p><div class="bar"><i></i></div></div>';
  busyStart();
  let groups=[];
  try{groups=await findDups((fr,n)=>{const t=$('#dpT');if(t){t.textContent=`Preparando ${plural(n,'archivo','archivos')}…`;$('.dprog .bar i').style.width=Math.round(fr*100)+'%'}})}
  finally{busyEnd()}
  if(!A.key)return;
  D.groups=groups;D.i=0;D.checked=A.list.length;showGroup();
}
function bestOf(items){
  return items.slice().sort((a,b)=>((b.m.w||0)*(b.m.h||0)-(a.m.w||0)*(a.m.h||0))||((b.m.size||0)-(a.m.size||0))||((a.m.mtime||0)-(b.m.mtime||0))||((a.m.added||0)-(b.m.added||0)))[0];
}
function showGroup(){
  const B=$('#dupBody');$('#dups').scrollTop=0;
  while(D.i<D.groups.length&&D.groups[D.i].items.filter(x=>A.byId.has(x.it.id)).length<2)D.i++;
  if(D.i>=D.groups.length){
    B.innerHTML=D.groups.length
      ?'<div class="dempty"><h2>Listo</h2><p>Ya revisaste todos los grupos.</p></div><div class="dwrap"><button class="btn primary" id="dDone">Volver</button></div>'
      :`<div class="dempty"><h2>No hay repetidos</h2><p>Revisé ${plural(D.checked,'archivo','archivos')} y no encontré copias ni fotos casi iguales.</p></div><div class="dwrap"><button class="btn primary" id="dDone">Volver</button></div>`;
    $('#dDone').onclick=()=>closeTop();return;
  }
  const g=D.groups[D.i];g.items=g.items.filter(x=>A.byId.has(x.it.id));
  if(!D.keep||D.keep.g!==g)D.keep={g,ids:new Set([bestOf(g.items).it.id])};
  const vids=g.items.every(x=>isVid(x.m));
  const lead=g.exact?(vids?'Son el mismo video, idéntico byte por byte.':'Son el mismo archivo, idéntico byte por byte.')
    :(vids?'Se ven casi iguales: misma duración y mismas imágenes.':'Se ven casi iguales. Revisa si de verdad son la misma foto, por ejemplo una copia de WhatsApp.');
  const cards=g.items.map((x,k)=>{
    const m=x.m,keep=D.keep.ids.has(x.it.id),cc=catOf(x);
    return `<div class="dcard ${keep?'keep':'del'}" data-k="${k}">
      <button class="dthumb" data-open="${k}" aria-label="Ver en grande"><img alt="" data-id="${x.it.id}"><span class="zoom">${ICON.zoom}</span>${isVid(m)?`<span class="dur">${ICON.play}${m.dur?fmtDur(m.dur):''}</span>`:''}</button>
      <div class="dinfo"><b>${esc(fmtShort(m.mtime||m.added))}</b>${m.w?`${m.w} × ${m.h}<br>`:''}${fmtSize(m.size)}${cc?`<br>${esc(catById(cc).name)}`:''}</div>
      <button class="dtog" data-t="${k}">${keep?ICON.check+'Se queda':ICON.trash+'Se borra'}</button></div>`}).join('');
  const nDel=g.items.length-D.keep.ids.size;
  B.innerHTML=`<div class="dwrap">
    <div class="dhead"><h2>Grupo ${D.i+1} de ${D.groups.length}</h2><span class="dkind${g.exact?'':' near'}">${g.exact?'Idénticos':'Muy parecidos'}</span></div>
    <p class="dlead">${lead} Toca una para verla en grande.</p>
    <div class="dgrid">${cards}</div>
    <p class="dq">¿Son repetidos?</p>
    <div class="dacts">
      <button class="btn danger" id="dYes"${nDel?'':' disabled'}>${nDel?`Sí, borrar ${nDel===1?'el que dice «Se borra»':`los ${nDel} que dicen «Se borra»`}`:'Marca cuál se borra'}</button>
      <button class="btn" id="dNo">No, no son repetidos</button>
      <button class="btn quiet" id="dLater">Decidir después</button>
    </div></div>`;
  B.querySelectorAll('img[data-id]').forEach(img=>{const x=A.byId.get(img.dataset.id);if(x)thumbURL(x).then(u=>{if(u&&img.isConnected)img.src=u}).catch(()=>{})});
  B.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{
    const id=g.items[+b.dataset.t].it.id;
    if(D.keep.ids.has(id)){if(D.keep.ids.size===1){toast('Tiene que quedarse al menos uno.');return}D.keep.ids.delete(id)}else D.keep.ids.add(id);
    showGroup();
  });
  B.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openViewer(g.items.slice(),+b.dataset.open,()=>showGroup()));
  $('#dYes').onclick=async()=>{
    const del=g.items.filter(x=>!D.keep.ids.has(x.it.id));
    if(!await deleteItems(del))return;
    const rest=g.items.filter(x=>A.byId.has(x.it.id));
    for(let a=0;a<rest.length;a++)for(let b=a+1;b<rest.length;b++)A.org.nodup[pairKey(rest[a].it.id,rest[b].it.id)]=1;
    await saveOrg();render();D.i++;showGroup();
  };
  $('#dNo').onclick=async()=>{
    const it=g.items;for(let a=0;a<it.length;a++)for(let b=a+1;b<it.length;b++)A.org.nodup[pairKey(it[a].it.id,it[b].it.id)]=1;
    await saveOrg();toast('Listo, no te los vuelvo a mostrar.');D.i++;showGroup();
  };
  $('#dLater').onclick=()=>{D.i++;showGroup()};
}

/* ---------------- Ajustes ---------------- */
$('#bSettings').addEventListener('click',openSettings);
$('#sBack').addEventListener('click',()=>closeTop());
async function openSettings(){
  fillSettings();$('#settings').hidden=false;$('#settings').scrollTop=0;
  pushLayer(()=>{$('#settings').hidden=true});
}
async function fillSettings(){
  const m=A.meta;
  $('#sLastBk').textContent=S.ro?'Solo lectura: Chrome no dio permiso para guardar':fmtDate(S.h.creado,true);
  $$('#sAuto button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===m.autolock)));
  $('#sUsed').textContent=fmtSize(A.list.reduce((s,x)=>s+(x.m.size||0),0));
  $('#sNotes').textContent=A.notes.length?plural(A.notes.length,'nota','notas'):'Ninguna';
  $('#sEngine').textContent=(C.native?(AND?'De Android':'Del navegador'):'Incluido en la app');
  $('#sStore').textContent='En tu carpeta';
  $('#sVer').textContent=VERSION;
  $('#sQuota').textContent='…';
  $('#sQuota').textContent=fmtSize(S.items().reduce((s,it)=>s+it.p.reduce((a,p)=>a+p.len,0),0)+S.rep.reduce((s,g)=>s+g.len,0));
}
$('#sAuto').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;A.meta.autolock=+b.dataset.v;await S.setMeta(A.meta);$$('#sAuto button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
$('#sBackup').addEventListener('click',()=>exportBackup());
$('#bannerGo').addEventListener('click',()=>exportBackup());
$('#sRestore').addEventListener('click',()=>restoreFlow());
async function pideLlave(){   // clave actual → {raw,R}
  const R=await askRecoveryKey('enter',{title:'Tu clave de respaldo',lead:'<p>Primero confirma que eres tú: pega tu clave de respaldo actual de Proton Pass.</p>'});if(!R||!A.key)return null;
  let raw=await abreSin(R,A.meta.bk);
  if(!raw){   // carpeta que todavía lleva código (no se pudo guardar sin él)
    const code=await captureCode('Escribe tu código actual',async t=>{raw=await unwrapWith(bkSecret(R,t),A.meta.bk.kdf,A.meta.bk.wrap,AAD_BK);return raw?true:'La clave de respaldo o el código no coinciden.'});
    if(code===null){if(raw)raw.fill(0);return null}
  }
  if(!A.key){raw.fill(0);return null}
  return{raw,R};
}
async function cambiaLlave(k,R,msg){
  if(!R||!A.key){k.raw.fill(0);return}
  if(S.ro){k.raw.fill(0);toast('No se cambió: Chrome solo puede leer la carpeta.');return}
  A.meta.bk=await wrapBk(k.raw,R,SIN_CODIGO);await S.setMeta(A.meta);await guardaSobre(k.raw,R,true);k.raw.fill(0);await S.guardar();
  if(A.key&&!S.sucio)toast(msg);
}
$('#sRk').addEventListener('click',async()=>{
  const k=await pideLlave();if(!k)return;
  await cambiaLlave(k,await askRecoveryKey('new',{title:'Clave de respaldo nueva'}),'Clave cambiada en esta carpeta. La app de la calculadora conserva la suya.');
});
$('#sWipe').addEventListener('click',async()=>{
  const v=await sheet({title:'¿Olvidar la carpeta aquí?',body:'<p>Este navegador deja de recordar qué carpeta usas. Tus fotos y videos <b>no se borran</b>: siguen cifrados en la carpeta.</p><p>La próxima vez tendrás que elegirla y escribir tu clave.</p>',
    actions:[{label:'Olvidar',kind:'danger',value:1},{label:'Cancelar',value:0}]});
  if(v!==1||!A.key)return;
  await S.guardar();await KV.clear();lock();await MC.clear();
});

/* ---------------- Respaldo ---------------- */
function bkName(){const d=new Date(),p=n=>String(n).padStart(2,'0');return `boveda-respaldo-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.boveda`}
async function exportBackup(){
  await flushNotes();
  if(!A.list.length&&!A.notes.length){toast('Todavía no hay nada que respaldar.');return}
  if(!A.meta.bk){if(!(await setRecoveryKeyFlow(true))||!A.key)return}
  busyStart();const P=progress('Creando respaldo cifrado');
  try{
    const items=await S.items(),parts=[],hItems=[];let total=0;
    for(let k=0;k<items.length;k++){
      const it=items[k];
      P.set('Juntando archivos…',k/items.length,`${k+1} de ${items.length}`,'');
      const e={id:it.id,m:{iv:B64.enc(it.meta.iv),ct:B64.enc(it.meta.ct)},t:null,c:[]};
      if(it.thumb){e.t={iv:B64.enc(it.thumb.iv),len:it.thumb.len};parts.push(await it.thumb.ct);total+=it.thumb.len}
      for(let i=0;i<it.chunks.length;i++){
        const b=await S.getChunk(it.id+':'+i);
        if(!b||b.size!==it.chunks[i].len)throw new Error('falta una parte de '+it.id);
        parts.push(b);total+=b.size;e.c.push({iv:B64.enc(it.chunks[i].iv),len:it.chunks[i].len});
      }
      hItems.push(e);
    }
    const m=A.meta;
    const K={kdf:m.bk.kdf,wrap:m.bk.wrap,tipo:'clave+codigo'};
    const hdr={formato:'boveda',v:1,creado:Date.now(),vaultId:m.vaultId,kdf:{alg:'PBKDF2-SHA256',iter:K.kdf.iter,salt:B64.enc(K.kdf.salt)},llave:{alg:'AES-256-GCM',tipo:K.tipo,iv:B64.enc(K.wrap.iv),ct:B64.enc(K.wrap.ct)},pista:'',items:hItems};
    if(A.org){const oe=await C.enc(A.key,te.encode(JSON.stringify(A.org)),AAD_ORG);hdr.org={iv:B64.enc(oe.iv),ct:B64.enc(oe.ct)}}
    {const ne=await C.enc(A.key,notesPayload(),AAD_NOTES);hdr.notas={iv:B64.enc(ne.iv),ct:B64.enc(ne.ct)}}
    const hb=te.encode(JSON.stringify(hdr)),pre=new Uint8Array(12);pre.set(MAGIC,0);new DataView(pre.buffer).setUint32(8,hb.length,true);
    const blob=new Blob([pre,hb,...parts],{type:'application/octet-stream'});
    P.set('Guardando el archivo…',AND?0:1,'',fmtSize(blob.size));
    const name=bkName();
    const res=await download(blob,name,'respaldo',fr=>P.set('Guardando el archivo…',fr,'',fmtSize(blob.size)));
    if(!res.ok){
      P.close();busyEnd();if(!A.key)return;
      if(res.cancel)toast('No se guardó el respaldo.');
      else await sheet({title:'No se pudo guardar el respaldo',body:`<p>${esc(res.msg||'Algo falló al escribir el archivo.')}</p><p>Intenta otra vez o elige otro lugar.</p>`,actions:[{label:'Cerrar',kind:'primary'}]});
      return;
    }
    for(const it of items)if(!it.bk){it.bk=true;await S.putItem(it);const x=A.byId.get(it.id);if(x)x.it.bk=true}
    m.lastBackup=hdr.creado;await S.setMeta(m);
    P.close();busyEnd();if(!A.key)return;render();if(!$('#settings').hidden)fillSettings();
    const dondeTxt=AND?(res.donde==='Descargas'?'quedó guardado en Descargas':'quedó guardado donde lo elegiste'):'se está guardando en Descargas';
    const otroTxt=AND?'Ten otra copia en un lugar distinto: la nube, tu otro celular o tu computadora.':'Cópialo a otro lugar: tu computadora, una USB o la nube.';
    const vv=await sheet({title:'Respaldo creado',body:`<p><b>${esc(res.nombre||name)}</b> (${fmtSize(blob.size)}) ${dondeTxt}.</p><p>${otroTxt} Así, si el celular se pierde o se rompe, no pierdes nada.</p><p>Se abre con tu clave de respaldo. Te recomiendo verificarlo cuando termine de guardarse.</p>`,actions:[{label:'Verificarlo ahora',kind:'primary',value:'v'},{label:'Después',value:0}]});
    if(vv==='v')verifyFlow('f');
  }catch(e){P.close();busyEnd();if(A.key)await sheet({title:'No se pudo crear el respaldo',body:`<p>${esc(e.message||String(e))}</p>`,actions:[{label:'Cerrar',kind:'primary'}]})}
}
async function readHeader(f){
  const pre=new Uint8Array(await f.slice(0,12).arrayBuffer());
  if(pre.length<12||MAGIC.some((b,i)=>pre[i]!==b))throw new Error('formato');
  const len=new DataView(pre.buffer).getUint32(8,true);
  if(len>200*1024*1024||12+len>f.size)throw new Error('formato');
  const h=JSON.parse(td.decode(await f.slice(12,12+len).arrayBuffer()));
  if(h.formato!=='boveda'||h.v!==1||!Array.isArray(h.items))throw new Error('formato');
  h._off=12+len;
  h.kdf.salt=B64.dec(h.kdf.salt);h.llave.iv=B64.dec(h.llave.iv);h.llave.ct=B64.dec(h.llave.ct);
  h.porCodigo=h.llave.tipo==='codigo';h.porClave=h.llave.tipo==='clave+codigo';
  let sz=h._off;for(const it of h.items){if(it.t)sz+=it.t.len;for(const c of it.c)sz+=c.len}
  if(sz!==f.size)throw new Error('incompleto');
  return h;
}
// Pide lo necesario para abrir un respaldo y devuelve {raw, code} (o null si se cancela)
async function unlockBackup(h,f,title){
  const n=h.items.length;
  const info=`<p>Respaldo del ${esc(fmtDate(h.creado,true))} con ${plural(n,'archivo','archivos')} (${fmtSize(f.size)}).</p>`;
  const W={iv:h.llave.iv,ct:h.llave.ct};
  if(h.porClave){
    const R=await askRecoveryKey('enter',{title,lead:info+'<p>Pega la clave de respaldo de ese respaldo.</p>'});
    if(!R)return null;
    let raw=await unwrapWith(bkSecret(R,SIN_CODIGO),h.kdf,W,AAD_BK),code=null;
    if(raw)return{raw,code:SIN_CODIGO};   // respaldo sin código; los de antes lo siguen pidiendo
    const r=await captureCode('Escribe tu código',async t=>{raw=await unwrapWith(bkSecret(R,t),h.kdf,W,AAD_BK);if(raw){code=t;return true}return 'La clave de respaldo o el código no coinciden con este respaldo.'},{sub:'El de ese respaldo.'});
    leaveCapture();
    return r===null||!raw?null:{raw,code};
  }
  if(h.porCodigo){
    const v=await sheet({title,body:info+'<p>Ahora escribe el código de ese respaldo.</p>',actions:[{label:'Escribir el código',kind:'primary',value:1},{label:'Cancelar',value:0}]});
    if(v!==1)return null;
    let raw=null,code=null;
    const r=await captureCode('Escribe el código de ese respaldo',async t=>{raw=await unwrapWith(t,h.kdf,W,AAD_CODE);if(raw){code=t;return true}return 'Código incorrecto para este respaldo.'},{});
    leaveCapture();
    return r===null||!raw?null:{raw,code};
  }
  let raw=null;
  const v=await sheet({title,body:info+`<div class="frm">${pwField('rpw','Contraseña de ese respaldo')}</div>${h.pista?`<p class="note">Pista: «${esc(h.pista)}»</p>`:''}<p class="err" id="rErr"></p>`,
    actions:[{label:'Seguir',kind:'primary',value:1,working:'Revisando…',check:async sc=>{raw=await unwrapWith($('#rpw',sc).value,h.kdf,W,AAD_KEY);if(!raw){$('#rErr',sc).textContent='Contraseña incorrecta para este respaldo.';return false}return true}},{label:'Cancelar',value:0}]});
  return v===1&&raw?{raw,code:null}:null;
}
async function badBackupSheet(e){
  await sheet({title:'Ese archivo no sirve como respaldo',body:e.message==='incompleto'?'<p>El respaldo está incompleto: parece que no se terminó de copiar. Busca otra copia del archivo.</p>':'<p>No es un respaldo de Bóveda, o está dañado. Los respaldos terminan en <b>.boveda</b>.</p>',actions:[{label:'Cerrar',kind:'primary'}]});
}
// Revisa la carpeta completa: abre cada archivo y lo compara con su huella
async function verificaCarpeta(){
  await S.guardar();busyStart();const P=progress('Verificando tu carpeta'),xs=A.list.slice(),bad=[],tot=Math.max(1,xs.reduce((s,x)=>s+x.it.chunks.reduce((a,c)=>a+c.len,0),0));let done=0,ok=0;
  try{
    for(let k=0;k<xs.length;k++){
      const x=xs[k],c=x.it.chunks,hs=[];
      try{
        if(x.m.broken)throw 0;
        if(x.it.thumb)await C.dec(A.key,x.it.thumb.iv,x.it.thumb.ct,aadThumb(x.it.id));
        for(let i=0;i<c.length;i++){
          hs.push(await sha256(await C.dec(A.key,c[i].iv,await(await S.getChunk(x.it.id+':'+i)).arrayBuffer(),aadChunk(x.it.id,i,c.length))));
          done+=c[i].len;P.set(x.m.name,done/tot,`${k+1} de ${xs.length}`,fmtSize(done)+' de '+fmtSize(tot));if(!A.key)throw 0;
        }
        if(x.m.sha&&hex(await sha256(concatU8(hs)))!==x.m.sha)throw 0;ok++;
      }catch(e){if(!A.key)break;bad.push(x.m.name)}
    }
  }finally{P.close();busyEnd()}
  if(!A.key)return;
  if(!bad.length)await sheet({title:'Tu carpeta está bien',body:`<p>Revisé ${plural(ok,'archivo','archivos')}. Todo abre y coincide con el original.</p>`,actions:[{label:'Listo',kind:'primary'}]});
  else await sheet({title:'Hay archivos con problemas',body:`<p>${plural(bad.length,'archivo no se pudo abrir','archivos no se pudieron abrir')}; ${plural(ok,'está bien','están bien')}. Recupéralos de otra copia, por ejemplo la de Drive.</p><ul class="vres">${bad.slice(0,30).map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`,actions:[{label:'Entendido',kind:'primary'}]});
}
/* ---------- Verificar un respaldo: lo abre completo, sin cambiar nada de la bóveda ---------- */
$('#sVerify').addEventListener('click',()=>verifyFlow());
async function verifyFlow(tipo){
  if(tipo!=='f'){
    const v=await sheet({title:'Verificar respaldo',body:'<p>¿Qué tipo de respaldo vas a verificar?</p>',
      actions:[{label:'Mi carpeta',kind:'primary',value:'c'},{label:'Un archivo .boveda',value:'f'},{label:'Cancelar',value:0}]});
    if(v==='c')return verificaCarpeta();
    if(v!=='f')return;
  }
  const[f]=await pick($('#bkPick'));if(!f)return;
  let h;try{h=await readHeader(f)}catch(e){await badBackupSheet(e);return}
  const K=await unlockBackup(h,f,'Verificar respaldo');if(!K)return;
  const bkey=await C.key(K.raw);K.raw.fill(0);
  busyStart();const P=progress('Verificando respaldo');
  const n=h.items.length,tot=Math.max(1,f.size-h._off),bad=[];let ok=0,off=h._off,bytes=0,nNotes=0;
  const slice=async len=>{const u=new Uint8Array(await f.slice(off,off+len).arrayBuffer());off+=len;return u};
  try{
    for(let k=0;k<n;k++){
      const e=h.items[k],start=off,isz=(e.t?e.t.len:0)+e.c.reduce((s,c)=>s+c.len,0);let name=`Archivo ${k+1}`;
      try{
        const m=JSON.parse(td.decode(await C.dec(bkey,B64.dec(e.m.iv),B64.dec(e.m.ct),aadMeta(e.id))));name=m.name||name;
        if(e.t)await C.dec(bkey,B64.dec(e.t.iv),await slice(e.t.len),aadThumb(e.id));
        const hs=[],nn=e.c.length;
        for(let i=0;i<nn;i++){
          const pt=await C.dec(bkey,B64.dec(e.c[i].iv),await slice(e.c[i].len),aadChunk(e.id,i,nn));
          hs.push(await sha256(pt));bytes+=pt.length;
          P.set(name,(off-h._off)/tot,`${k+1} de ${n}`,fmtSize(off-h._off)+' de '+fmtSize(tot));
          if(!A.key)throw new Error('cerrada');
        }
        if(m.sha&&hex(await sha256(concatU8(hs)))!==m.sha)throw new Error('huella');
        ok++;
      }catch(err){if(!A.key)break;bad.push(name);off=start+isz}
      P.set(name,(off-h._off)/tot,`${k+1} de ${n}`,fmtSize(off-h._off)+' de '+fmtSize(tot));
    }
    if(h.org)try{await C.dec(bkey,B64.dec(h.org.iv),B64.dec(h.org.ct),AAD_ORG)}catch(e){bad.push('Las categorías')}
    if(h.notas)try{nNotes=(JSON.parse(td.decode(await C.dec(bkey,B64.dec(h.notas.iv),B64.dec(h.notas.ct),AAD_NOTES))).notes||[]).length}catch(e){bad.push('Las notas')}
  }finally{P.close();busyEnd()}
  if(!A.key)return;
  if(!bad.length)await sheet({title:'El respaldo está bien',body:`<p>Revisé ${[ok?`${plural(ok,'archivo','archivos')} (${fmtSize(bytes)})`:'',nNotes?plural(nNotes,'nota','notas'):''].filter(Boolean).join(' y ')||'el respaldo'}. Todo se puede recuperar${ok?' y coincide con el original':''}.</p><p>Tu clave de respaldo y tu código funcionan con este archivo.</p>`,actions:[{label:'Listo',kind:'primary'}]});
  else await sheet({title:'El respaldo tiene problemas',body:`<p>${bad.length===1?'Una parte no':`${bad.length} partes no`} se pudo recuperar; ${plural(ok,'archivo está bien','archivos están bien')}. Puede que la copia se haya dañado. Usa otra copia de este respaldo o crea uno nuevo.</p><ul class="vres">${bad.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`,actions:[{label:'Entendido',kind:'primary'}]});
}
// Restaurar: pregunta si es un archivo .boveda o una carpeta (respaldo partido)
async function restoreFlow(){
  const[f]=await pick($('#bkPick'));if(!f)return;
  let h;
  try{h=await readHeader(f)}catch(e){await badBackupSheet(e);return}
  const K=await unlockBackup(h,f,'Restaurar respaldo');if(!K)return;
  const offs=[];{let o=h._off;for(const e of h.items){offs.push(o);o+=(e.t?e.t.len:0)+e.c.reduce((a,c)=>a+c.len,0)}}
  const src={total:f.size-h._off,hecho:k=>(k<offs.length?offs[k]:f.size)-h._off,
    abrir(k){const e=h.items[k];let off=offs[k];const rd=async len=>{const u=new Uint8Array(await f.slice(off,off+len).arrayBuffer());off+=len;return u};
      return{thumb:()=>rd(e.t.len),chunk:i=>rd(e.c[i].len)}}};
  await restoreCore(h,K,src);
}
// Lo común de restaurar (archivo o carpeta). src: total, hecho(k), abrir(k) → {thumb(), chunk(i)}, y opcional revisar/reparar.
async function restoreCore(h,K,src){
  const n=h.items.length;
  let raw=K.raw;
  const fresh=!A.meta;let keepRaw=null;
  busyStart();
  const P=progress('Restaurando respaldo');
  let added=0,skipped=0,failed=0,nAdded=0,repaired=0;const addedIds=[];
  try{
    let bkey;
    if(fresh){
      const meta={v:1,vaultId:h.vaultId,created:Date.now(),autolock:180,lastBackup:h.creado};
      const kw={kdf:{iter:h.kdf.iter,salt:h.kdf.salt},wrap:{iv:h.llave.iv,ct:h.llave.ct}};
      if(h.porClave){meta.bk=kw;meta.code=await wrapCode(raw,K.code)}
      else if(h.porCodigo)meta.code=kw;else{meta.kdf=kw.kdf;meta.wrap=kw.wrap;meta.hint=h.pista||''}
      await S.setMeta(meta);A.meta=meta;A.key=await C.key(raw);A.epoch++;A.org=emptyOrg();A.cat=null;A.tab='fotos';A.notes=[];A.notesAt=0;
    }
    const same=A.meta.vaultId===h.vaultId;
    if(!same)bkey=await C.key(raw);
    if(fresh&&!h.porCodigo&&!h.porClave)keepRaw=raw.slice();
    raw.fill(0);
    const have=new Set((await S.items()).map(it=>it.id));
    let borg=null;
    if(h.org)try{borg=JSON.parse(td.decode(await C.dec(same?A.key:bkey,B64.dec(h.org.iv),B64.dec(h.org.ct),AAD_ORG)))}catch(e){}
    let bnotes=null;
    if(h.notas)try{bnotes=JSON.parse(td.decode(await C.dec(same?A.key:bkey,B64.dec(h.notas.iv),B64.dec(h.notas.ct),AAD_NOTES)))}catch(e){}
    const tot=Math.max(1,src.total);
    const avance=(k,extra=0)=>{const d=src.hecho(k)+extra;P.set(`${k+1} de ${n}`,d/tot,'',fmtSize(d)+' de '+fmtSize(tot))};
    for(let k=0;k<n;k++){
      const e=h.items[k];
      avance(k);
      if(have.has(e.id)){skipped++;continue}
      const id=e.id;
      for(let intento=0;intento<2;intento++)try{
        if(intento&&!(src.reparar&&src.reparar(k)))throw new Error('sin reparación');   // 2.º intento: con los archivos de reparación
        const rd=src.abrir(k);let hecho=0;
        const mIv=B64.dec(e.m.iv),mCt=B64.dec(e.m.ct);
        let meta={iv:mIv,ct:mCt},thumb=null;
        if(!same){const pt=await C.dec(bkey,mIv,mCt,aadMeta(e.id));const r=await C.enc(A.key,pt,aadMeta(id));meta={iv:r.iv,ct:r.ct}}
        else await C.dec(A.key,mIv,mCt,aadMeta(id)); // revisa que esté sano
        if(e.t){const ct=await rd.thumb(),iv=B64.dec(e.t.iv);hecho+=ct.length;
          if(same){if(src.revisar)await C.dec(A.key,iv,ct,aadThumb(id));thumb={iv,ct}}
          else{const pt=await C.dec(bkey,iv,ct,aadThumb(e.id));const r=await C.enc(A.key,pt,aadThumb(id));thumb={iv:r.iv,ct:r.ct}}}
        const chunks=[],nn=e.c.length;S.nuevo(id,thumb);
        for(let i=0;i<nn;i++){
          const ct=await rd.chunk(i),iv=B64.dec(e.c[i].iv);hecho+=ct.length;
          if(same){if(src.revisar)await C.dec(A.key,iv,ct,aadChunk(id,i,nn));await S.putChunk(id+':'+i,new Blob([ct]));chunks.push({iv,len:ct.length})}
          else{const pt=await C.dec(bkey,iv,ct,aadChunk(e.id,i,nn));const r=await C.enc(A.key,pt,aadChunk(id,i,nn));await S.putChunk(id+':'+i,new Blob([r.ct]));chunks.push({iv:r.iv,len:r.ct.length})}
          avance(k,hecho);
          if(!A.key)throw new Error('cerrada');
        }
        await S.putItem({id,v:1,meta,thumb,chunks,bk:same});
        have.add(id);added++;addedIds.push(id);
        if(intento)repaired++;
        break;
      }catch(err){
        try{await S.delItem(id)}catch(_){}
        if(!A.key)break;
        if(intento||!src.reparar){console.error(err);failed++;break}
      }
    }
    if(borg&&A.key){
      const idMap={};
      for(const c of borg.cats||[]){let ex=catById(c.id)||A.org.cats.find(k=>k.name.toLowerCase()===String(c.name).toLowerCase());if(!ex){ex={id:c.id,name:c.name,t:c.t||Date.now()};A.org.cats.push(ex)}if(c.cover&&!ex.cover&&addedIds.includes(c.cover))ex.cover=c.cover;idMap[c.id]=ex.id}
      for(const id of addedIds){const c=(borg.map||{})[id];if(c&&idMap[c])A.org.map[id]=idMap[c]}
      Object.assign(A.org.nodup,borg.nodup||{});
      await saveOrg();
    }
    if(bnotes&&A.key){
      for(const bn of bnotes.notes||[]){
        const ex=A.notes.find(x=>x.id===bn.id);
        if(!ex){A.notes.push(bn);nAdded++}
        else if((bn.updated||0)>(ex.updated||0)){Object.assign(ex,bn);nAdded++}
      }
      if(nAdded){A.notesAt=fresh?(bnotes.at||0):Date.now();await saveNotes()}
    }
  }finally{P.close()}
  await loadList();render();busyEnd();
  if(!A.key)return;
  if(fresh){await openDoor()}
  if(!$('#settings').hidden)fillSettings();
  const lines=[];
  if(added||!nAdded)lines.push(added?`Se ${added===1?'agregó 1 archivo':`agregaron ${added} archivos`}.`:'No había nada nuevo que agregar.');
  if(nAdded)lines.push(`Se ${nAdded===1?'recuperó 1 nota':`recuperaron ${nAdded} notas`}.`);
  if(skipped)lines.push(`${plural(skipped,'archivo ya estaba','archivos ya estaban')} en la bóveda.`);
  {const nr=src.reparadas?src.reparadas.size:repaired;if(nr)lines.push(nr===1?'Faltaba o venía dañada 1 parte y se reparó con los archivos de reparación.':`Faltaban o venían dañadas ${nr} partes y se repararon con los archivos de reparación.`)}
  if(failed)lines.push(`${plural(failed,'archivo venía dañado y no','archivos venían dañados y no')} se pudo recuperar.`);
  if(src.faltan&&src.faltan.size)lines.push(`Faltan ${plural(src.faltan.size,'archivo','archivos')} en la carpeta${src.faltan.size<=5?': '+[...src.faltan].join(', '):''}. Si DriveSync aún no termina de bajarlos, espera y vuelve a restaurar: solo agrega lo que falte.`);
  if(fresh)lines.push(h.porClave||h.porCodigo?'La bóveda abre con el código de ese respaldo.':'Ahora crea el código para la calculadora.');
  await sheet({title:'Respaldo restaurado',body:lines.map(l=>`<p>${esc(l)}</p>`).join(''),actions:[{label:'Entendido',kind:'primary'}]});
  if(keepRaw){if(A.key&&!A.meta.code)await askCode(keepRaw,true);keepRaw.fill(0)}
  else if(fresh&&A.key)await howToOpen();
}

/* ---------------- Cierre automático ---------------- */
['pointerdown','touchstart','wheel','scroll'].forEach(ev=>addEventListener(ev,()=>{A.lastAct=Date.now()},{passive:true,capture:true}));
setInterval(()=>{
  if(!A.key||A.busy||A.picking)return;
  if(FEED.on||(V.el&&V.el.tagName==='VIDEO'&&!V.el.paused)){A.lastAct=Date.now();return}
  if(Date.now()-A.lastAct>(A.meta.autolock||180)*1000)lock();
},5000);
function hideNow(){
  if(!A.key||A.picking)return;
  if(A.busy){document.body.classList.add('veiled');A.pendingLock=true;return}
  lock();
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hideNow();else if(A.key)document.body.classList.remove('veiled')});
addEventListener('pagehide',hideNow);
$('#bLock').addEventListener('click',()=>lock());
$('#bLockCat').addEventListener('click',()=>lock());

/* ---------------- Arranque ---------------- */
(async function boot(){
  try{C.init()}catch(e){document.body.innerHTML='<div class="fatal"><p>Este navegador no puede cifrar archivos. Abre la bóveda con Chrome actualizado.</p></div>';return}
  showLock();
})();
