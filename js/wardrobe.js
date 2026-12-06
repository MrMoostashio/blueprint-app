(function(){
const {el,esc} = BP;
const SLOTS=[['hat','Hat'],['top','Top'],['bottom','Bottom'],['shoes','Shoes']];
const H={hat:78,top:150,bottom:150,shoes:78};
const CAT2SLOT={Henley:'top','T-shirt':'top','Collared shirt':'top',Sweatshirt:'top','Quarter-zip':'top',Jacket:'top',Hoodie:'top',Sweater:'top',Pants:'bottom',Jeans:'bottom',Shorts:'bottom',Shoes:'shoes'};
let seg='outfit';
Object.assign(BP.icons,{
  lock:'<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/>',
  unlock:'<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 016.6-1.6"/>',
  shuffle:'<path d="M4 7h3.5c5 0 5 10 10 10H20M4 17h3.5c1.8 0 3-.8 4-2M20 7h-2.5c-1.8 0-3 .8-4 2M17 4l3 3-3 3M17 14l3 3-3 3"/>',
});

/* ---------- placeholder garment art (used for the sample wardrobe) ---------- */
function garment(it){
  const c=it.hex||'#777', ln='rgba(255,255,255,.22)', cat=it.cat||'';
  let g='';
  const sh=(d,extra='')=>`<path d="${d}" fill="${c}" stroke="${ln}" stroke-width="1.5" stroke-linejoin="round" ${extra}/>`;
  if(it.slot==='top'){
    const long=cat==='Jacket';
    g=sh(long?'M58 36L84 26Q100 40 116 26L142 36L178 90L152 106L140 92L140 176L60 176L60 92L48 106L22 90Z':'M60 40L85 30Q100 46 115 30L140 40L172 78L148 96L138 84L138 168L62 168L62 84L52 96L28 78Z');
    if(cat==='Henley') g+=`<path d="M100 44V84" stroke="${ln}" stroke-width="2"/><circle cx="100" cy="56" r="2" fill="${ln}"/><circle cx="100" cy="68" r="2" fill="${ln}"/><circle cx="100" cy="80" r="2" fill="${ln}"/>`;
    if(cat==='Quarter-zip') g+=`<path d="M100 36V84" stroke="${ln}" stroke-width="2.5"/><path d="M86 36L100 52L114 36" fill="none" stroke="${ln}" stroke-width="2"/>`;
    if(cat==='Jacket') g+=`<path d="M100 34V176" stroke="${ln}" stroke-width="2"/><path d="M84 26L100 54L116 26" fill="none" stroke="${ln}" stroke-width="2"/><rect x="68" y="122" width="22" height="16" rx="2" fill="none" stroke="${ln}"/><rect x="110" y="122" width="22" height="16" rx="2" fill="none" stroke="${ln}"/>`;
    if(cat==='Sweatshirt') g+=`<path d="M62 158H138M28 80L52 96" stroke="${ln}" stroke-width="2" fill="none"/>`;
    if(cat==='Collared shirt') g+=`<path d="M86 30L100 52L114 30L104 28L100 34L96 28Z" fill="${ln}"/>`;
  } else if(it.slot==='bottom'){
    g=sh('M62 26H138L148 178H108L100 80L92 178H52Z');
    g+=`<path d="M62 40H138" stroke="${ln}" stroke-width="2"/>`;
    if(cat==='Jeans') g+=`<path d="M68 40Q74 62 90 62M132 40Q126 62 110 62" fill="none" stroke="${ln}" stroke-width="1.5"/>`;
  } else if(it.slot==='shoes'){
    const boot=/boot/i.test(it.name||'');
    g=sh(boot?'M52 40H92V96L150 112Q176 118 176 138V152H40V60Z':'M24 124Q24 102 46 100L86 94Q104 90 122 100L170 116Q186 122 186 138V150H24Z');
    g+=`<rect x="${boot?40:24}" y="148" width="${boot?136:162}" height="9" rx="3" fill="rgba(255,255,255,.55)"/>`;
  } else if(it.slot==='hat'){
    const bean=/beanie/i.test(it.name||it.cat||'');
    g=bean?sh('M52 132Q50 56 100 54Q150 56 148 132Z')+`<rect x="48" y="122" width="104" height="26" rx="6" fill="${c}" stroke="${ln}" stroke-width="1.5"/><path d="M64 122V148M82 122V148M100 122V148M118 122V148M136 122V148" stroke="${ln}"/>`
      :sh('M54 128Q50 62 100 60Q150 62 146 128Z')+`<path d="M52 128Q100 120 160 140Q152 152 100 148Q60 146 52 140Z" fill="${c}" stroke="${ln}" stroke-width="1.5"/>`;
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><radialGradient id="r" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#3a342e"/><stop offset="1" stop-color="#211e1b"/></radialGradient></defs><rect width="200" height="200" fill="url(#r)"/>${g}</svg>`;
  return 'data:image/svg+xml;utf8,'+encodeURIComponent(svg);
}
const cache={};
async function src(it){ if(it.img) return it.img; if(it.sample) return garment(it); if(cache[it.id]) return cache[it.id]; const u=await BP.photos.url(it.id); if(u) cache[it.id]=u; return u; }
const setImg=(img,it)=>{ src(it).then(u=>{ if(u) img.src=u; }); };

/* ---------- state ---------- */
function ensure(){
  const s=BP.state;
  if(!s.wardrobe || (s.wv||1)<2){
    const mine=(s.wardrobe||[]).filter(i=>!i.sample);           // keep anything you added yourself
    s.wardrobe=BP.CLOSET.map(c=>({id:BP.uid(),slot:c.slot,name:c.name,img:c.img,sample:true})).concat(mine);
    s.outfit={}; s.locks={}; s.outfits=[]; s.wv=2;
  }
  s.outfit=s.outfit||{}; s.locks=s.locks||{}; s.outfits=s.outfits||[];
  if(s.hatOn===undefined) s.hatOn=true;
  BP.save();
}
const pool=slot=>BP.state.wardrobe.filter(i=>i.slot===slot);
const byId=id=>BP.state.wardrobe.find(i=>i.id===id);
function roll(slot){
  const O=BP.state.outfit, p=pool(slot);
  if(!p.length){ O[slot]=null; return; }
  let c; do{ c=p[Math.floor(Math.random()*p.length)].id; }while(p.length>1&&c===O[slot]);
  O[slot]=c;
}
function rollAll(){
  SLOTS.forEach(([s])=>{
    if(BP.state.locks[s]) return;
    if(s==='hat'&&!BP.state.hatOn){ BP.state.outfit.hat=null; return; }
    roll(s);
  });
  BP.save();
}

/* ---------- page ---------- */
BP.pages.wardrobe = { render(page){
  ensure();
  page.classList.add('wd');
  page.innerHTML=`<div class="wd-grid">
    <div class="wd-left"><div class="eyebrow" style="font-size:10px">Your style</div><h1 style="font-size:25px;margin:4px 0 16px">Wardrobe</h1>
      <div class="wd-nav" id="seg">${[['outfit','Outfit'],['closet','Closet'],['saved','Saved']].map(([k,n])=>`<button class="${seg===k?'on':''}" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="wd-tools" id="tools"></div></div>
    <div class="wd-right" id="rgt"></div></div>`;
  const rgt=page.querySelector('#rgt'), tools=page.querySelector('#tools');
  const draw=()=>{ rgt.innerHTML=''; tools.innerHTML=''; rgt.classList.toggle('fill',seg==='outfit'); ({outfit:outfitTab,closet:closetTab,saved:savedTab})[seg](rgt,draw,tools); };
  page.querySelectorAll('#seg button').forEach(b=>b.onclick=()=>{ seg=b.dataset.k; page.querySelectorAll('#seg button').forEach(x=>x.classList.toggle('on',x===b)); draw(); });
  draw();
}};

/* ---------- outfit tab ---------- */
const FLEX={hat:.95,top:1.5,bottom:1.6,shoes:.95};
function outfitTab(rgt,redraw,tools){
  const S=BP.state, O=S.outfit;
  if(!SLOTS.some(([s])=>O[s]) && S.wardrobe.length) rollAll();
  const hasHats=pool('hat').length>0;
  tools.innerHTML=`<button class="chip ${S.hatOn?'on':''}" id="hat" style="width:100%">${S.hatOn?'Hat on':'Hat off'}</button>
    <div class="wd-spacer"></div><button class="btn" id="rnd" style="padding:18px 6px">Randomize</button><button class="btn line" id="sv" style="margin-top:8px;padding:12px 6px">Save</button>`;
  const stack=el('<div class="wd-stack"></div>'); rgt.append(stack);
  SLOTS.forEach(([s,label])=>{
    if(s==='hat'&&(!S.hatOn||!hasHats)){
      stack.append(el(`<div class="slot empty" style="flex:.35"><span>${hasHats?'No hat':'No hats yet'}</span></div>`)); return; }
    const it=byId(O[s]);
    const card=el(`<div class="slot" style="flex:${FLEX[s]}">
      <div class="bgb"></div>${it?`<img alt="">`:''}
      <div class="shade"></div>
      <div class="nm">${label}${it?` · ${esc(it.name||'')}`:' · none yet'}</div>
      <div class="sbtns"><button data-lock aria-label="Lock">${BP.icon(S.locks[s]?'lock':'unlock')}</button><button data-one aria-label="Shuffle this one">${BP.icon('shuffle')}</button></div></div>`);
    if(it){ const im=card.querySelector('img'), bg=card.querySelector('.bgb'); src(it).then(u=>{ if(u){ im.src=u; bg.style.backgroundImage=`url("${u}")`; } }); }
    if(S.locks[s]) card.classList.add('locked');
    card.querySelector('[data-lock]').onclick=e=>{ e.stopPropagation(); S.locks[s]=!S.locks[s]; BP.save(); redraw(); };
    card.querySelector('[data-one]').onclick=e=>{ e.stopPropagation(); roll(s); BP.save(); redraw(); };
    card.onclick=()=>pickSheet(s,label,redraw);
    stack.append(card);
  });
  tools.querySelector('#hat').onclick=()=>{ S.hatOn=!S.hatOn; if(S.hatOn&&!S.outfit.hat) roll('hat'); BP.save(); redraw(); };
  tools.querySelector('#rnd').onclick=()=>{ rollAll(); redraw(); };
  tools.querySelector('#sv').onclick=()=>{
    if(!SLOTS.some(([s])=>O[s])) return;
    S.outfits.unshift({id:BP.uid(),date:BP.today(),items:{...O}}); BP.save(); BP.toast('Outfit saved');
  };
}
function pickSheet(slot,label,redraw){
  const list=pool(slot);
  const body=el('<div></div>');
  const sh=BP.sheet(`Choose ${label.toLowerCase()}`,body);
  if(!list.length){ body.innerHTML='<p class="sub">Nothing here yet. Add some in the Closet tab.</p>'; return; }
  const grid=el('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"></div>');
  list.forEach(it=>{
    const t=el(`<button class="tile ${BP.state.outfit[slot]===it.id?'sel':''}"><img alt="" style="object-fit:${(it.sample&&!it.img)?'contain':'cover'}"><span>${esc(it.name||'')}</span></button>`);
    setImg(t.querySelector('img'),it);
    t.onclick=()=>{ BP.state.outfit[slot]=it.id; BP.save(); sh.close(); redraw(); };
    grid.append(t);
  });
  body.append(grid);
}

/* ---------- closet tab ---------- */
function closetTab(body,redraw,tools){
  tools.innerHTML=`<input type="file" id="pk" accept="image/*" multiple hidden><div class="wd-spacer"></div><button class="btn" id="add" style="padding:16px 6px">Add clothing</button>`;
  body.innerHTML=`<p class="sub" style="margin:0 0 14px;font-size:12px">Add a photo from your camera or library. Flat on a bed or floor works well.</p><div id="g"></div>`;
  const pk=tools.querySelector('#pk');
  tools.querySelector('#add').onclick=()=>pk.click();
  pk.onchange=async()=>{
    const files=[...pk.files]; pk.value='';
    const next=async i=>{ if(i>=files.length){ redraw(); return; } let blob; try{ blob=await BP.shrink(files[i],1000); }catch(e){ return next(i+1); } addSheet(blob,()=>next(i+1)); };
    next(0);
  };
  const g=body.querySelector('#g');
  SLOTS.forEach(([s,label])=>{
    const list=pool(s);
    g.append(el(`<span class="lbl">${label}s · ${list.length}</span>`));
    const grid=el('<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px"></div>');
    list.forEach(it=>{
      const t=el(`<button class="tile"><img alt="" style="object-fit:${(it.sample&&!it.img)?'contain':'cover'}"><span>${esc(it.name||'')}</span></button>`);
      setImg(t.querySelector('img'),it); t.onclick=()=>editSheet(it,redraw); grid.append(t);
    });
    if(!list.length) grid.append(el('<span class="sub" style="grid-column:1/-1;font-size:12px;margin:0">None yet</span>'));
    g.append(grid);
  });
}
function slotChips(cur){ return `<div class="chip-row" id="sl" style="margin-bottom:10px">${SLOTS.map(([s,l])=>`<button class="chip ${cur===s?'on':''}" data-s="${s}">${l}</button>`).join('')}</div>`; }
function addSheet(blob,done){
  let slot='top';
  const url=URL.createObjectURL(blob);
  const b=el(`<div><img src="${url}" alt="" style="width:100%;max-height:260px;object-fit:contain;border-radius:12px;background:var(--bg);margin-bottom:12px">
    <span class="lbl" style="margin-top:0">What is it?</span>${slotChips(slot)}
    <input class="field" id="n" placeholder="Name (optional), like Gray Henley">
    <div class="row"><button class="btn line" id="skip">Skip</button><button class="btn" id="ok">Add</button></div></div>`);
  const sh=BP.sheet('New clothing',b);
  b.querySelectorAll('#sl .chip').forEach(c=>c.onclick=()=>{ slot=c.dataset.s; b.querySelectorAll('#sl .chip').forEach(x=>x.classList.toggle('on',x===c)); });
  b.querySelector('#skip').onclick=()=>{ sh.close(); done(); };
  b.querySelector('#ok').onclick=async()=>{
    const id=BP.uid(); await BP.photos.put(id,blob);
    BP.state.wardrobe.push({id,slot,name:b.querySelector('#n').value.trim()}); BP.save(); sh.close(); done();
  };
}
function editSheet(it,redraw){
  let slot=it.slot;
  const b=el(`<div><img alt="" style="width:100%;max-height:240px;object-fit:contain;border-radius:12px;background:var(--bg);margin-bottom:12px">
    ${slotChips(slot)}<input class="field" id="n" value="${esc(it.name||'')}" placeholder="Name">
    <button class="btn" id="s">Save</button><button class="btn danger" id="d" style="margin-top:10px">Remove from closet</button></div>`);
  setImg(b.querySelector('img'),it);
  const sh=BP.sheet('Edit item',b);
  b.querySelectorAll('#sl .chip').forEach(c=>c.onclick=()=>{ slot=c.dataset.s; b.querySelectorAll('#sl .chip').forEach(x=>x.classList.toggle('on',x===c)); });
  b.querySelector('#s').onclick=()=>{ it.name=b.querySelector('#n').value.trim(); if(slot!==it.slot){ for(const k in BP.state.outfit) if(BP.state.outfit[k]===it.id) BP.state.outfit[k]=null; it.slot=slot; } BP.save(); sh.close(); redraw(); };
  b.querySelector('#d').onclick=async()=>{
    if(!confirm('Remove this item?')) return;
    if(!it.sample) await BP.photos.del(it.id);
    BP.state.wardrobe=BP.state.wardrobe.filter(x=>x!==it);
    for(const k in BP.state.outfit) if(BP.state.outfit[k]===it.id) BP.state.outfit[k]=null;
    BP.state.outfits.forEach(o=>{ for(const k in o.items) if(o.items[k]===it.id) o.items[k]=null; });
    BP.save(); sh.close(); redraw();
  };
}

/* ---------- saved tab ---------- */
function savedTab(body,redraw){
  const list=BP.state.outfits;
  if(!list.length){ body.innerHTML='<p class="sub">Outfits you save show up here. Tap Save on the Outfit tab when a combination feels right.</p>'; return; }
  list.forEach(o=>{
    const card=el(`<div class="saved"><div class="row" style="gap:6px">${SLOTS.map(([s])=>`<div class="thumb">${byId(o.items[s])?'<img alt="">':''}</div>`).join('')}</div>
      <div class="row sp" style="margin-top:10px"><span class="eyebrow">${BP.prettyDate(o.date)}</span><span class="row" style="gap:8px"><button class="pill small" data-w>Wear</button><button class="pill small ghost" data-x>Delete</button></span></div></div>`);
    card.querySelectorAll('.thumb').forEach((t,i)=>{ const it=byId(o.items[SLOTS[i][0]]); const im=t.querySelector('img'); if(it&&im){ im.style.objectFit=(it.sample&&!it.img)?'contain':'cover'; setImg(im,it); } });
    card.querySelector('[data-w]').onclick=()=>{ BP.state.outfit={...o.items}; BP.save(); seg='outfit'; BP.refresh(); };
    card.querySelector('[data-x]').onclick=()=>{ BP.state.outfits=BP.state.outfits.filter(x=>x!==o); BP.save(); redraw(); };
    body.append(card);
  });
}
})();
