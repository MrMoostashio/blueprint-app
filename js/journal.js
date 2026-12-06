(function(){
const {el,esc} = BP;
let seg='journal';
const PARTS=['Headspace','Highlights','Alignment','Adjustment'];
const PROMPTS={
  Headspace:['How have I been feeling this week?','What has been occupying my mind?','What have I been thinking about?'],
  Highlights:['What did I enjoy?','What am I proud of?','What memorable experiences did I have?','What went well?'],
  Alignment:['How have my decisions lined up with the life I want to build?','Have I been living in accordance with my Blueprint?','Is there anything I would like to change?'],
  Adjustment:['What would I like to give more attention to next week?','What would I like to approach differently?','What do I want to carry forward?'],
};

const weekStart=d=>{ const x=BP.parse(d); x.setDate(x.getDate()-x.getDay()); return BP.ymd(x); };
const sortDesc=(a,b)=>b.date.localeCompare(a.date)||0;
const monthLabel=d=>{ const x=BP.parse(d); return `${BP.MONTHS[x.getMonth()]} ${x.getFullYear()}`; };
function weekLabel(ws){
  const a=BP.parse(ws), b=new Date(a); b.setDate(b.getDate()+6);
  if(ws===weekStart(BP.today())) return 'This week';
  const m=BP.MONTHS[a.getMonth()].slice(0,3);
  return a.getMonth()===b.getMonth()?`${m} ${a.getDate()} – ${b.getDate()}`:`${m} ${a.getDate()} – ${BP.MONTHS[b.getMonth()].slice(0,3)} ${b.getDate()}`;
}

function ensure(){
  const s=BP.state;
  if(!s.journal){
    s.journal=[];
    s.weekReads=s.weekReads||{};
    (s.entries||SAMPLE.journalEntries.map(e=>({id:BP.uid(),...e}))).forEach(e=>s.journal.push({id:e.id||BP.uid(),date:e.date,title:e.title||'',text:e.text,parts:[],sample:true}));
    (s.pulses||SAMPLE.weeklyPulses.map(p=>({id:BP.uid(),...p}))).forEach(p=>{
      s.journal.push({id:p.id||BP.uid(),date:p.date,title:`Week ${p.weekNumber} Pulse`,text:p.transcript,parts:[...PARTS],sample:true});
      s.weekReads[weekStart(p.date)]={aiSummary:p.aiSummary,themes:p.themes,highlights:p.highlights,challenges:p.challenges,suggestions:p.suggestions,count:1,sample:true};
    });
    delete s.entries; delete s.pulses;
  }
  s.weekReads=s.weekReads||{};
  if(!s.moments) s.moments=SAMPLE.photoCaptions.map((c,i)=>({id:'s'+i,date:c.date,caption:c.caption,seed:c.caption+c.date,fav:false,sample:true}));
  BP.save();
}

/* ---------------- simulated reflection ---------------- */
const THEMES={
  Creativity:/draw|sketch|paint|creat|music|project|making|made|design|photograph/i,
  Connection:/friend|call|text|convers|family|people|hung out|reach|social/i,
  Structure:/routine|schedule|habit|brush|lift|gym|sleep|plan|discipline/i,
  Exploration:/walk|downtown|new place|explor|tried|visited|trip|outside/i,
  Rest:/rest|tired|relax|calm|quiet|slow|peace/i,
  Restlessness:/restless|anxious|stress|worried|overwhelm|stuck|bored/i,
};
function analyze(text){
  const sents=text.replace(/\s+/g,' ').split(/(?<=[.!?])\s+/).map(s=>s.trim()).filter(s=>s.length>12);
  const scored=Object.entries(THEMES).map(([k,re])=>[k,(text.match(new RegExp(re.source,'gi'))||[]).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  const themes=scored.slice(0,3).map(x=>x[0]); if(!themes.length) themes.push('Everyday life');
  const pick=(re,n)=>sents.filter(s=>re.test(s)).slice(0,n);
  const highlights=pick(/enjoy|proud|good|great|fun|loved|happy|went well|finally|nice/i,3);
  const challenges=pick(/hard|tired|stress|restless|struggl|difficult|worried|couldn't|didn't|overwhelm/i,3);
  const sug={Creativity:'Leave some unstructured time for making things.',Connection:'Consider reaching out to someone without needing a reason.',Structure:'Keep the routines that helped simple and visible.',Exploration:'Keep exploring, with or without a destination.',Rest:'Let rest be part of the plan rather than an interruption.',Restlessness:'It may help to name what the restlessness is pointing toward.','Everyday life':'Notice which ordinary moments you would want more of.'};
  return {
    aiSummary:`The week's entries suggest themes of ${themes.join(', ').toLowerCase()}. This is a rough reading of what you wrote, so correct or ignore anything that doesn't fit.`,
    themes, highlights:highlights.length?highlights:['No clear highlight was stated.'],
    challenges:challenges.length?challenges:['No specific challenge was mentioned.'],
    suggestions:themes.map(t=>sug[t]).filter(Boolean),
  };
}

/* ---------------- page ---------------- */
BP.pages.journal = { render(page, opts){
  ensure();
  if(opts.open){ seg = opts.open==='capture'?'moments':opts.open==='wrapped'?'wrapped':'journal'; }
  page.innerHTML=`
    <div class="hd"><div><div class="eyebrow">Your record</div><h1>Journal</h1></div></div>
    <div class="chip-row" style="margin-bottom:20px;gap:8px" id="seg">
      ${[['journal','Journal'],['moments','Moments'],['wrapped','Wrapped']].map(([k,n])=>`<button class="chip ${seg===k?'on':''}" data-k="${k}">${n}</button>`).join('')}
    </div>
    <div id="body"></div>`;
  page.querySelectorAll('#seg .chip').forEach(b=>b.onclick=()=>{ seg=b.dataset.k; page.querySelectorAll('#seg .chip').forEach(x=>x.classList.toggle('on',x===b)); draw(); });
  const body=page.querySelector('#body');
  const draw=()=>{ body.innerHTML=''; ({journal:feed,moments:momentsView,wrapped:wrappedArchive})[seg](body); };
  draw();
  if(opts.open==='pulse') entryEdit(null,[]);
  if(opts.open==='capture') setTimeout(()=>document.getElementById('picker')&&document.getElementById('picker').click(),50);
  if(opts.open==='wrapped' && BP.openWrapped) BP.openWrapped(BP.WRAPPED_KEY());
}};

/* ---------------- unified feed ---------------- */
function feed(body){
  body.innerHTML=`<button class="btn" id="ne">New entry</button>
    <p class="sub" style="margin:12px 0 22px;font-size:12px">Write whenever you like. Tag an entry Headspace, Highlights, Alignment or Adjustment to build your weekly picture as you go, or leave it untagged. Skipping is fine.</p>`;
  body.querySelector('#ne').onclick=()=>entryEdit(null,[]);
  const weeks={};
  BP.state.journal.forEach(e=>(weeks[weekStart(e.date)]||(weeks[weekStart(e.date)]=[])).push(e));
  Object.keys(weeks).sort().reverse().forEach(ws=>{
    const list=weeks[ws].sort((a,b)=>b.date.localeCompare(a.date));
    const covered=new Set(); list.forEach(e=>(e.parts||[]).forEach(p=>covered.add(p)));
    const read=BP.state.weekReads[ws];
    const sec=el(`<section style="margin-bottom:28px">
      <div class="row sp" style="margin-bottom:10px"><span class="serif" style="font-size:20px">${weekLabel(ws)}</span><span class="count" style="font-size:12px;color:var(--muted)">${list.length} ${list.length===1?'entry':'entries'}</span></div>
      <div class="chip-row" style="gap:6px;margin-bottom:12px">${PARTS.map(p=>`<span class="chip ${covered.has(p)?'on':''}" style="height:26px;min-width:0;font-size:11px;padding:0 9px">${p}</span>`).join('')}</div>
      <button class="pill small ghost" data-read style="margin-bottom:8px">${read?'View this week\'s reflection':'Reflect on this week'}</button></section>`);
    sec.querySelector('[data-read]').onclick=()=>weekRead(ws,list);
    list.forEach(e=>{
      const c=el(`<button class="asp"><div class="eyebrow">${BP.prettyDate(e.date)}${(e.parts&&e.parts.length&&e.parts.length<4)?' · '+e.parts.join(' + '):e.parts&&e.parts.length===4?' · Full Pulse':''}</div>${e.title?`<div class="t serif" style="font-size:18px;margin-top:6px;font-weight:400">${esc(e.title)}</div>`:''}<div class="d" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(e.text)}</div></button>`);
      c.onclick=()=>entryEdit(e); sec.append(c);
    });
    body.append(sec);
  });
}

function weekRead(ws,list){
  const make=()=>{
    const text=list.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(e=>e.text).join('\n\n');
    BP.state.weekReads[ws]={...analyze(text),count:list.length}; BP.save();
  };
  if(!BP.state.weekReads[ws]) make();
  const draw=()=>{
    const r=BP.state.weekReads[ws];
    const sec=(t,arr)=>arr&&arr.length?`<span class="lbl">${t}</span><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.6">${arr.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:'';
    const missing=PARTS.filter(p=>!list.some(e=>(e.parts||[]).includes(p)));
    body.innerHTML=`<div class="eyebrow">${weekLabel(ws)} · ${list.length} ${list.length===1?'entry':'entries'} read</div>
      <div style="margin-top:14px;padding:16px;border:1px dashed var(--line);border-radius:14px;background:var(--bg)">
        <div class="eyebrow" style="color:var(--orange)">Interpretation · simulated, not real AI</div>
        <p style="font-size:14px;line-height:1.6;margin:10px 0 0">${esc(r.aiSummary)}</p>
        ${sec('Themes',r.themes)}${sec('Highlights',r.highlights)}${sec('Challenges',r.challenges)}${sec('Worth considering',r.suggestions)}
      </div>
      ${missing.length&&missing.length<4?`<p class="sub" style="margin-top:14px;font-size:12px">No ${missing.join(' or ')} entry this week yet. That's optional.</p>`:''}
      ${r.sample?'':`<button class="btn line" id="rf" style="margin-top:16px">Refresh from this week's entries</button>`}`;
    const rf=body.querySelector('#rf'); if(rf) rf.onclick=()=>{ make(); draw(); BP.toast('Updated'); };
  };
  const body=el('<div></div>'); const sh=BP.sheet('Week reflection', body); draw();
}

function entryEdit(e,preParts){
  const isNew=!e;
  const parts=new Set(e?e.parts||[]:preParts||[]);
  const key='bp.draft.entry';
  const b=el(`<div>
    <div class="chip-row" id="pt" style="margin-bottom:10px">${PARTS.map(p=>`<button class="chip ${parts.has(p)?'on':''}" data-p="${p}">${p}</button>`).join('')}</div>
    <div id="pq" style="font-size:13px;color:var(--muted);line-height:1.7;margin-bottom:12px"></div>
    <input class="field" id="t" placeholder="Title (optional)" value="${esc(e?.title||'')}">
    <textarea class="field" id="x" placeholder="Tap the microphone on your keyboard and start talking, or type…" style="min-height:220px">${esc(e?e.text:(localStorage.getItem(key)||''))}</textarea>
    <p class="sub" style="font-size:11px;margin:0 0 12px;color:var(--dim)">Only the text is saved. No audio is ever stored.</p>
    <button class="btn" id="s">Save</button>${isNew?'':'<button class="btn danger" id="d" style="margin-top:10px">Delete</button>'}</div>`);
  const sh=BP.sheet(isNew?'New entry':BP.prettyDate(e.date), b);
  const showQ=()=>{ b.querySelector('#pq').innerHTML=parts.size?[...parts].map(p=>`<b style="color:var(--text);font-weight:500">${p}</b><br>${PROMPTS[p].map(q=>'· '+q).join('<br>')}`).join('<br><br>'):'<span style="color:var(--dim)">Pick a part for prompts, or just write.</span>'; };
  b.querySelectorAll('#pt .chip').forEach(c=>c.onclick=()=>{ const p=c.dataset.p; parts.has(p)?parts.delete(p):parts.add(p); c.classList.toggle('on',parts.has(p)); showQ(); });
  showQ();
  const tx=b.querySelector('#x'); if(isNew) tx.oninput=()=>localStorage.setItem(key,tx.value);
  b.querySelector('#s').onclick=()=>{
    const text=tx.value.trim(); if(!text){ BP.toast('Write something first'); return; }
    const title=b.querySelector('#t').value.trim(), ps=PARTS.filter(p=>parts.has(p));
    if(isNew){ BP.state.journal.push({id:BP.uid(),date:BP.today(),title,text,parts:ps}); localStorage.removeItem(key); }
    else { e.title=title; e.text=text; e.parts=ps; }
    delete BP.state.weekReads[weekStart(isNew?BP.today():e.date)]?.count; // reflection can be refreshed
    BP.save(); sh.close(); BP.refresh();
  };
  const d=b.querySelector('#d'); if(d) d.onclick=()=>{ if(confirm('Delete this entry?')){ BP.state.journal=BP.state.journal.filter(x=>x!==e); BP.save(); sh.close(); BP.refresh(); } };
}

/* ---------------- moments ---------------- */
let onlyFav=false;
function momentsView(body){
  body.innerHTML=`
    <input type="file" id="picker" accept="image/*" multiple hidden>
    <div class="row sp" style="margin-bottom:16px"><button class="pill on" id="cap">${BP.icon('camera').replace('<svg','<svg width="16" height="16" style="stroke:currentColor;fill:none;stroke-width:1.7"')} Add photos</button>
    <button class="chip ${onlyFav?'on':''}" id="ff">Favorites</button></div><div id="g"></div>`;
  const picker=body.querySelector('#picker');
  body.querySelector('#cap').onclick=()=>picker.click();
  body.querySelector('#ff').onclick=()=>{ onlyFav=!onlyFav; body.innerHTML=''; momentsView(body); };
  picker.onchange=async()=>{
    let n=0;
    for(const f of picker.files){ try{ const blob=await BP.shrink(f); const id=BP.uid(); await BP.photos.put(id,blob); BP.state.moments.push({id,date:BP.today(),caption:'',fav:false}); n++; }catch(e){} }
    BP.save(); if(n){ BP.toast(`${n} saved`); BP.refresh(); }
  };
  const groups={};
  BP.state.moments.filter(m=>!onlyFav||m.fav).slice().sort(sortDesc).forEach(m=>(groups[monthLabel(m.date)]||(groups[monthLabel(m.date)]=[])).push(m));
  const g=body.querySelector('#g');
  if(!Object.keys(groups).length) g.innerHTML='<p class="sub">Nothing here yet.</p>';
  for(const [month,list] of Object.entries(groups)){
    g.append(el(`<span class="lbl">${month}</span>`));
    const grid=el('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:10px"></div>');
    list.forEach(m=>{
      const t=el(`<button style="aspect-ratio:1;border-radius:4px;overflow:hidden;background:var(--card)"><img style="width:100%;height:100%;object-fit:cover" alt=""></button>`);
      loadImg(m,t.querySelector('img')); t.onclick=()=>viewMoment(m); grid.append(t);
    });
    g.append(grid);
  }
}
BP.momentSrc = async (m) => m.sample ? BP.art(m.seed) : (await BP.photos.url(m.id));
function loadImg(m,img){ BP.momentSrc(m).then(u=>{ if(u) img.src=u; }); }
function viewMoment(m){
  const ov=el(`<div style="position:absolute;inset:0;background:#000;z-index:25;display:flex;flex-direction:column;animation:fade .2s both">
    <div class="row sp" style="padding:max(env(safe-area-inset-top),16px) 16px 8px"><button class="icon-btn" id="x">✕</button><button class="icon-btn ${m.fav?'on':''}" id="f">${BP.icon('heart')}</button></div>
    <div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0"><img style="max-width:100%;max-height:100%;object-fit:contain"></div>
    <div style="padding:14px 22px 26px"><div class="eyebrow">${BP.prettyDate(m.date)}</div>
    <input class="field" id="c" placeholder="Add a caption…" value="${esc(m.caption)}" style="margin:8px 0 10px"><button class="pill small ghost" id="d" style="color:#c46a5a">Delete</button></div></div>`);
  BP.$('#phone').append(ov);
  loadImg(m,ov.querySelector('img'));
  ov.querySelector('#x').onclick=()=>{ ov.remove(); BP.refresh(); };
  ov.querySelector('#f').onclick=e=>{ m.fav=!m.fav; BP.save(); e.currentTarget.classList.toggle('on',m.fav); };
  ov.querySelector('#c').onchange=e=>{ m.caption=e.target.value.trim(); BP.save(); };
  ov.querySelector('#d').onclick=async()=>{ if(confirm('Delete this photo?')){ if(!m.sample) await BP.photos.del(m.id); BP.state.moments=BP.state.moments.filter(x=>x!==m); BP.save(); ov.remove(); BP.refresh(); } };
}

/* ---------------- wrapped archive ---------------- */
BP.WRAPPED_KEY=(()=>{ const ks=Object.keys(BP.state.wrappeds||{}).sort(); return ks.length?ks[ks.length-1]:'2026-11'; });
function wrappedArchive(body){
  const items=[];
  Object.keys(BP.state.wrappeds||{}).forEach(k=>{ const w=BP.state.wrappeds[k]; items.push({key:k,month:BP.monthLabel(k),chapterTitle:w.chapterTitle,colors:w.colors.map(c=>c.hex),real:true}); });
  if(!BP.state.samplesHidden){
    if(!items.some(i=>i.key==='2026-11')) items.push({key:'2026-11',month:'November 2026',chapterTitle:SAMPLE.wrapped.chapterTitle,colors:SAMPLE.wrapped.colors.map(c=>c.hex),img:SAMPLE.wrapped.img,fresh:true});
    SAMPLE.archiveMonths.forEach(a=>items.push({...a,key:'x-'+a.month}));
  }
  items.sort((a,b)=>(b.key.startsWith('x-')?'0':b.key).localeCompare(a.key.startsWith('x-')?'0':a.key));
  if(!items.length){ body.innerHTML='<p class="sub">Your monthly Wrapped will appear here after your first handoff. A quiet month is still a chapter.</p>'; return; }
  body.innerHTML=`<p class="sub" style="margin-bottom:18px">Each month becomes a chapter. A quiet month is still a chapter.</p><div id="wg" style="display:grid;grid-template-columns:1fr 1fr;gap:20px 14px"></div>`;
  const wg=body.querySelector('#wg');
  items.forEach(a=>{
    const t=el(`<button style="text-align:left"><div class="mz" style="width:100%;aspect-ratio:1;border-radius:50%;overflow:hidden;position:relative"></div>
      <div class="eyebrow" style="margin-top:10px">${esc(a.month)}</div><div class="serif" style="font-size:17px;margin-top:3px">${esc(a.chapterTitle)}</div></button>`);
    const mz=t.querySelector('.mz');
    const fallback=()=>{ mz.innerHTML=''; if(BP.marble) mz.append(BP.marble(a.colors,200,a.month)); else mz.style.background=`conic-gradient(${a.colors.join(',')},${a.colors[0]})`; };
    if(a.img) mz.innerHTML=`<img src="${a.img}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">`;
    else if(a.real) BP.photos.url('wc-'+a.key).then(u=>{ if(u) mz.innerHTML=`<img src="${u}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">`; else fallback(); }).catch(fallback);
    else fallback();
    t.onclick=()=>{ if(a.real||a.fresh) BP.openWrapped(a.key); else BP.toast('Only a full Wrapped can be opened'); };
    wg.append(t);
  });
}
})();
