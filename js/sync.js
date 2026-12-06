(function(){
const {el,esc} = BP;
const KEY='bp.sync', API='https://api.github.com';
const cfg=()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch(e){ return {}; } };
const setCfg=c=>localStorage.setItem(KEY,JSON.stringify(c));
const b64=s=>btoa(unescape(encodeURIComponent(s)));
const unb64=b=>decodeURIComponent(escape(atob(b.replace(/\n/g,''))));

async function gh(path,opts={}){
  const c=cfg();
  const r=await fetch(API+path,{...opts,headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github+json','Content-Type':'application/json',...(opts.headers||{})}});
  if(r.status===404) return null;
  if(!r.ok){ const e=new Error('GitHub '+r.status); e.status=r.status; throw e; }
  return r.json();
}

/* ---------- wrapped circle image storage ---------- */
BP.wrappedImage = async (key,W,C) => {
  if(W.img) return W.img;
  try{ const u=await BP.photos.url('wc-'+key); if(u) return u; }catch(e){}
  return BP.marble(C,520,key).toDataURL();
};

/* ---------- snapshot (text only, no photo files) ---------- */
function snapshot(){
  const s=JSON.parse(JSON.stringify(BP.state));
  return {app:'the-blueprint',version:1,exportedAt:new Date().toISOString(),state:s};
}

/* ---------- push: phone -> private repo ---------- */
async function push(){
  const c=cfg(); const path=`/repos/${c.repo}/contents/state.json`;
  const cur=await gh(path);
  const body={message:'sync from phone',content:b64(JSON.stringify(snapshot())),...(cur?{sha:cur.sha}:{})};
  await gh(path,{method:'PUT',body:JSON.stringify(body)});
  c.lastPush=new Date().toISOString(); setCfg(c);
}

/* ---------- pull: private repo inbox -> phone ---------- */
async function pull(){
  const c=cfg(); c.applied=c.applied||[];
  const list=await gh(`/repos/${c.repo}/contents/inbox`);
  if(!Array.isArray(list)) return [];
  const done=[];
  const fresh=list.filter(f=>!c.applied.includes(f.sha));
  fresh.sort((a,b)=>(/\.json$/.test(a.name)?0:1)-(/\.json$/.test(b.name)?0:1)); // data first, images after
  for(const f of fresh){
    const file=await gh(`/repos/${c.repo}/contents/inbox/${encodeURIComponent(f.name)}`);
    if(!file||!file.content) continue;
    try{
      if(/\.json$/i.test(f.name)){ const msg=applyJSON(JSON.parse(unb64(file.content))); if(msg) done.push(msg); }
      else if(/^wc-\d{4}-\d{2}\.(png|jpg|jpeg)$/i.test(f.name)){
        const bin=atob(file.content.replace(/\n/g,'')); const arr=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
        await BP.photos.put(f.name.replace(/\.(png|jpe?g)$/i,''),new Blob([arr],{type:/png$/i.test(f.name)?'image/png':'image/jpeg'}));
        done.push('Artwork added');
      }
      c.applied.push(f.sha);
    }catch(e){ console.warn('skipped',f.name,e); }
  }
  setCfg(c); BP.save();
  return done;
}

function applyJSON(j){
  const S=BP.state;
  if(j.type==='wrapped'){
    S.wrappeds=S.wrappeds||{}; S.wrappeds[j.key]=j.data;
    const bp=j.data.blueprint&&j.data.blueprint.suggestions||[];
    S.suggestions=S.suggestions||[];
    bp.forEach(x=>{ const id=j.key+':'+x.id; if(!S.suggestions.some(y=>y.id===id)) S.suggestions.push({...x,id,status:'open',source:BP.monthLabel(j.key)+' Wrapped'}); });
    (j.mantras||[]).forEach(m=>{ if(m&&!S.customMessages.includes(m)) S.customMessages.push(m); });
    return BP.monthLabel(j.key)+' Wrapped is ready';
  }
  if(j.type==='restore'&&j.state&&j.state.habits){ BP.state=j.state; return 'Your data was restored'; }
  if(j.type==='blueprint'){
    S.blueprint={northStar:j.data.northStar,categories:j.data.categories.map(c=>({id:c.id,name:c.name,items:c.items.map(i=>({id:BP.uid(),title:i.title,text:i.text}))}))};
    return 'Blueprint updated';
  }
  if(j.type==='weekRead'){ S.weekReads=S.weekReads||{}; S.weekReads[j.weekStart]={...j.data,count:j.data.count||0}; return 'Weekly reflection added'; }
  if(j.type==='mantras'){ (j.list||[]).forEach(m=>{ if(m&&!S.customMessages.includes(m)) S.customMessages.push(m); }); return (j.list||[]).length+' new mantras'; }
  return null;
}

/* ---------- public API ---------- */
BP.sync = {
  configured:()=>!!(cfg().token&&cfg().repo),
  async now(){ const msgs=await pull(); await push(); return msgs; },
  async auto(){ // quiet check on app open
    if(!BP.sync.configured()||!navigator.onLine) return;
    try{ const msgs=await pull(); if(msgs.length){ BP.save(); BP.refresh(); BP.toast(msgs[0]+(msgs.length>1?` (+${msgs.length-1})`:'')); } push().catch(()=>{}); }catch(e){}
  },
};

/* ---------- start fresh ---------- */
function startFresh(){
  const S=BP.state;
  const sampleEntry=e=>e.sample||SAMPLE.journalEntries.some(x=>x.date===e.date&&x.title===e.title)||SAMPLE.weeklyPulses.some(p=>p.date===e.date&&e.text===p.transcript);
  S.journal=(S.journal||[]).filter(e=>!sampleEntry(e));
  S.moments=(S.moments||[]).filter(m=>!m.sample);
  S.wardrobe=(S.wardrobe||[]).filter(i=>!i.sample); S.outfit={}; S.locks={}; S.outfits=[];
  S.weekReads=Object.fromEntries(Object.entries(S.weekReads||{}).filter(([k,v])=>!v.sample));
  S.suggestions=(S.suggestions||[]).filter(x=>!x.sample&&x.source!=='November 2026 Wrapped');
  S.logs={}; S.habits.forEach(h=>{ S.logs[h.id]={}; });
  S.samplesHidden=true; S.wv=2;
  BP.save();
}

/* ---------- screen readout (helps fix layout on the phone) ---------- */
function screenInfo(){
  const pr=document.createElement('div'); pr.style.cssText='position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.append(pr); const cs=getComputedStyle(pr); const t=cs.paddingTop, b=cs.paddingBottom; pr.remove();
  const ph=document.getElementById('phone').getBoundingClientRect();
  return `screen ${screen.width}x${screen.height} · window ${innerWidth}x${innerHeight} · app ${Math.round(ph.width)}x${Math.round(ph.height)} · safe top ${t} bottom ${b} · standalone ${!!navigator.standalone}`;
}

/* ---------- settings sheet ---------- */
BP.openSettings = () => {
  const body=el('<div></div>'); const sh=BP.sheet('Settings',body);
  const draw=()=>{
    const c=cfg(), on=BP.sync.configured();
    body.innerHTML=`
      <span class="lbl" style="margin-top:0">Sync with your computer</span>
      ${on?`<p class="sub" style="font-size:13px;margin:0 0 10px">Connected to <b style="color:var(--text)">${esc(c.repo)}</b>.${c.lastPush?` Last sent ${new Date(c.lastPush).toLocaleString()}.`:''}</p>
        <div class="row"><button class="btn" id="now">Sync now</button><button class="btn line" id="off" style="width:auto;padding:14px 18px">Disconnect</button></div>`
      :`<p class="sub" style="font-size:12px;margin:0 0 10px">Paste the access token for your private data repo. It stays on this phone only.</p>
        <input class="field" id="repo" placeholder="owner/repo" value="${esc(c.repo||'')}" autocapitalize="off" autocorrect="off">
        <input class="field" id="tok" placeholder="Access token" type="password" autocapitalize="off" autocorrect="off">
        <button class="btn" id="save">Connect</button>`}
      <span class="lbl">This phone</span>
      <button class="btn line" id="bk">Save a backup file</button>
      ${(window.SAMPLE&&SAMPLE.clean)?'':'<button class="btn danger" id="fr" style="margin-top:10px">Start fresh (remove sample data)</button>'}
      <span class="lbl">App</span>
      <button class="btn line" id="upd">Update now</button>
      <p class="sub" style="font-size:11px;margin:14px 0 0;color:var(--dim)">Version ${esc(BP.VERSION||'?')}. Updating keeps all your entries and photos.</p>
      <p class="sub" style="font-size:10px;margin:6px 0 0;color:var(--dim)">${esc(screenInfo())}</p>`;
    const q=s=>body.querySelector(s);
    if(on){
      q('#now').onclick=async e=>{ e.target.textContent='Syncing…'; try{ const m=await BP.sync.now(); BP.toast(m.length?m.join(' · '):'Up to date'); sh.close(); BP.refresh(); }catch(err){ BP.toast('Sync failed. Check signal or token.'); draw(); } };
      q('#off').onclick=()=>{ if(confirm('Disconnect sync? Your data stays on this phone.')){ localStorage.removeItem(KEY); draw(); } };
    } else {
      q('#save').onclick=async()=>{
        const repo=q('#repo').value.trim().replace(/^https?:\/\/github\.com\//,''), token=q('#tok').value.trim();
        if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!token){ BP.toast('Enter owner/repo and the token'); return; }
        setCfg({repo,token,applied:[]});
        try{ const r=await gh(`/repos/${repo}`); if(!r) throw new Error('nf'); BP.toast('Connected'); draw(); }
        catch(e){ localStorage.removeItem(KEY); BP.toast('Could not connect. Check the repo name and token.'); }
      };
    }
    q('#upd').onclick=async()=>{
      try{ const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration(); if(r) await r.update(); const ks=await caches.keys(); await Promise.all(ks.map(k=>caches.delete(k))); }catch(e){}
      location.reload();
    };
    q('#bk').onclick=()=>{
      const blob=new Blob([JSON.stringify(snapshot(),null,1)],{type:'application/json'});
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='blueprint-backup-'+BP.today()+'.json'; document.body.append(a); a.click(); a.remove();
    };
    if(q('#fr')) q('#fr').onclick=()=>{ if(confirm('Remove all sample data (fake entries, photos, clothes, habit history)? Your own entries and Blueprint stay.')){ startFresh(); sh.close(); BP.go('home'); BP.toast('Sample data removed'); } };
  };
  draw();
};
})();
