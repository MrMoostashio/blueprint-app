(function(){
/* Placeholder photo art, generated from a seed so sample photos look distinct. */
function rng(seed){ let s=0; for(const c of String(seed)) s=(s*31+c.charCodeAt(0))>>>0; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
const PALS=[
  ['#2b3a4a','#d98b4a','#f0c58a'],['#1f2a24','#7f9470','#d2c9a8'],['#3a2a2a','#c96a43','#efc9a0'],
  ['#222a3a','#6b86a8','#d9d2c0'],['#2d2622','#b58a5a','#e8d9bd'],['#1c2530','#8a6fa0','#e7b9a0'],
];
BP.art = (seed, w=300, h=400) => {
  const r=rng(seed), p=PALS[Math.floor(r()*PALS.length)];
  const hz=h*(0.52+r()*0.18);
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient>
  <filter id="b"><feGaussianBlur stdDeviation="${w*0.025}"/></filter></defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <circle cx="${w*(0.25+r()*0.5)}" cy="${hz-h*0.12}" r="${w*(0.1+r()*0.08)}" fill="${p[2]}" opacity=".85" filter="url(#b)"/>`;
  let x=0; while(x<w){ const bw=w*(0.07+r()*0.14), bh=h*(0.08+r()*0.28); s+=`<rect x="${x}" y="${hz-bh}" width="${bw}" height="${bh+h}" fill="${p[0]}" opacity="${0.55+r()*0.4}"/>`; x+=bw*(0.85); }
  s+=`<rect y="${hz+h*0.04}" width="${w}" height="${h}" fill="#0d0c0b" opacity=".45"/></svg>`;
  return 'data:image/svg+xml;utf8,'+encodeURIComponent(s);
};

/* ---- photo storage (IndexedDB) ---- */
let dbp;
const open=()=>dbp||(dbp=new Promise((res,rej)=>{ const q=indexedDB.open('blueprint',1); q.onupgradeneeded=()=>q.result.createObjectStore('photos'); q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error); }));
const tx=(mode,fn)=>open().then(db=>new Promise((res,rej)=>{ const t=db.transaction('photos',mode); const r=fn(t.objectStore('photos')); t.oncomplete=()=>res(r&&r.result); t.onerror=()=>rej(t.error); }));
BP.photos={
  put:(id,blob)=>tx('readwrite',s=>s.put(blob,id)),
  get:(id)=>tx('readonly',s=>s.get(id)),
  del:(id)=>tx('readwrite',s=>s.delete(id)),
  url:async(id)=>{ const b=await BP.photos.get(id); return b?URL.createObjectURL(b):null; },
};
BP.shrink = (file, max=1600) => new Promise((res,rej)=>{
  const img=new Image(), u=URL.createObjectURL(file);
  img.onload=()=>{ const k=Math.min(1,max/Math.max(img.width,img.height)); const c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(u); c.toBlob(b=>b?res(b):rej(new Error('encode')),'image/jpeg',0.82); };
  img.onerror=()=>rej(new Error('load')); img.src=u;
});
})();
