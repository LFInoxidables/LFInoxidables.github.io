// Entrega los videos por pedazos. No guarda nada: cada pedazo se lo pide a la página, que lo descifra en memoria.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),base=new URL('v/',self.registration.scope);
  if(u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
  e.respondWith((async()=>{
    const c=await self.clients.get(e.clientId);if(!c)return new Response('',{status:404});
    const m=/^bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range')||'bytes=0-');
    const r=await new Promise(res=>{
      const ch=new MessageChannel(),t=setTimeout(()=>res(null),30000);
      ch.port1.onmessage=x=>{clearTimeout(t);res(x.data)};
      c.postMessage({id:u.pathname.slice(base.pathname.length),a:m?+m[1]:0,b:m&&m[2]?+m[2]:-1},[ch.port2]);
    });
    if(!r)return new Response('',{status:404});
    if(r.fuera)return new Response('',{status:416,headers:{'Content-Range':`bytes */${r.size}`}});
    return new Response(r.buf,{status:206,headers:{'Content-Type':r.type,'Accept-Ranges':'bytes','Cache-Control':'no-store',
      'Content-Length':String(r.buf.byteLength),'Content-Range':`bytes ${r.a}-${r.a+r.buf.byteLength-1}/${r.size}`}});
  })());
});
