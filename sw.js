// A titkosított csomag visszafejtése a látogató gépén. A kulcs a kapott link # utáni részében van, a kiszolgálóhoz soha nem jut el.
const B=new URL('./',location.href).pathname,TAR='zart-'+B,TIPUS={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',txt:'text/plain; charset=utf-8',md:'text/plain; charset=utf-8',mp3:'audio/mpeg',mp4:'video/mp4',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',gltf:'model/gltf+json',bin:'application/octet-stream',wasm:'application/wasm',woff2:'font/woff2'};
let K=null,M=null;
const b64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const kulcsbol=s=>crypto.subtle.importKey('raw',b64(s),'AES-GCM',false,['decrypt']);
const nyit=async(k,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12));
const lista=async(k,b)=>JSON.parse(new TextDecoder().decode(await nyit(k,b)));
async function kulcs(){if(K)return K;const r=await(await caches.open(TAR)).match(B+'k');return K=r?await kulcsbol(await r.text()):null}
// friss=true (oldalmegnyitás): a jegyzéket újra lekéri; ha nincs net, a legutóbbi jó marad
async function jegyzek(k,friss){if(M&&!friss)return M;const t=await caches.open(TAR);
  if(friss||!await t.match(B+'m'))try{const r=await fetch(B+'m',{cache:'no-cache'});if(r.ok){const b=await r.arrayBuffer();M=await lista(k,b);await t.put(B+'m',new Response(b));return M}}catch{}
  const r=await t.match(B+'m');return M=r?await lista(k,await r.arrayBuffer()):null}
async function ad(req,u){let k=null,m=null;try{k=await kulcs();m=k&&await jegyzek(k,req.mode==='navigate')}catch{}
  const ut=decodeURIComponent(u.pathname.slice(B.length))||'index.html',nev=m?.[ut];if(!nev)return fetch(req);
  let r;for(let i=0;;i++)try{r=await fetch(B+'d/'+nev,{cache:'force-cache'});if(r.ok||r.status===404||i>1)break}catch(e){if(i>1)throw e;await new Promise(j=>setTimeout(j,500))}
  if(!r.ok)return new Response('',{status:r.status});
  const adat=await nyit(k,await r.arrayBuffer()),h={'Content-Type':TIPUS[ut.split('.').pop().toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'},n=adat.byteLength;
  // a Safari a hangot és a videót darabokban kéri
  const x=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
  if(x&&(x[1]||x[2])){const a=x[1]?+x[1]:Math.max(0,n-+x[2]),v=x[1]&&x[2]?Math.min(+x[2],n-1):n-1;if(a>v)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+n}});
    return new Response(adat.slice(a,v+1),{status:206,headers:{...h,'Content-Range':`bytes ${a}-${v}/${n}`}})}
  return new Response(adat,{headers:h})}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{const p=e.ports[0];if(!e.data?.k||!p)return;e.waitUntil((async()=>{try{const k=await kulcsbol(e.data.k),r=await fetch(B+'m',{cache:'no-cache'});if(!r.ok)return p.postMessage({halo:true});const b=await r.arrayBuffer();let m;try{m=await lista(k,b)}catch{return p.postMessage({rossz:true})}
  const t=await caches.open(TAR);await t.put(B+'k',new Response(e.data.k));await t.put(B+'m',new Response(b));K=k;M=m;p.postMessage({jo:true})}catch(x){p.postMessage(x instanceof TypeError?{halo:true}:{rossz:true})}})())});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.origin===location.origin&&u.pathname.startsWith(B)&&u.pathname!==B+'sw.js')e.respondWith(ad(e.request,u))});
