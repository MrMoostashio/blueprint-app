(function(){
const {el,esc} = BP;
const BG='#0b0a09';
const hx=h=>{ h=h.replace('#',''); const n=parseInt(h,16); return [(n>>16)&255,(n>>8)&255,n&255]; };
const mix=(a,b,t)=>{ const A=hx(a),B=hx(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
const dark=(h,t=.72)=>mix(h,BG,t);

BP.monthPhotos = (key) => BP.state.moments.filter(m=>m.date.startsWith(key)).sort((a,b)=>a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id)));
BP.monthLabel = (key) => { const [y,m]=key.split('-').map(Number); return `${BP.MONTHS[m-1]} ${y}`; };
BP.getWrapped = (key) => {
  const w=(BP.state.wrappeds||{})[key]; if(w) return {data:w,sample:false};
  if(key==='2026-11'&&!BP.state.samplesHidden) return {data:SAMPLE.wrapped,sample:true};
  return null;
};
BP.openWrapped = async (key) => {
  const rec=BP.getWrapped(key);
  if(!rec){ BP.toast('No Wrapped for that month yet'); return; }
  const W=rec.data, C=W.colors.map(c=>c.hex);
  const moms=BP.monthPhotos(key);
  const urls={};
  await Promise.all(moms.map(async m=>{ urls[m.id]=await BP.momentSrc(m); }));
  const photoList=moms.filter(m=>urls[m.id]);
  const lsKey='bp.wr.'+key;
  const MONTH=BP.monthLabel(key);
  const orbSrc=await BP.wrappedImage(key,W,C);

  const orbHTML=(size)=>`<div class="orb" style="--glow:${C[0]};width:${size}px;height:${size}px"><img src="${orbSrc}" alt=""></div>`;

  function ringSVG(){
    const [yy,mm]=key.split('-').map(Number), dim=new Date(yy,mm,0).getDate();
    const L=BP.state.logs, rings=[];
    BP.state.habits.forEach(h=>{ if(h.levels===2){ rings.push({h,bit:1,c:'#e8a06a'}); rings.push({h,bit:2,c:'#d4702a'}); } else rings.push({h,bit:1,c:C[0]}); });
    const R=[118,95,72]; let s='<svg class="ring" viewBox="-135 -135 270 270">';
    rings.slice(0,3).forEach((rg,ri)=>{
      for(let d=1;d<=dim;d++){
        const k=`${key}-${String(d).padStart(2,'0')}`;
        const v=((L[rg.h.id]||{})[k])||0, on=v&rg.bit;
        const rest=!on && (rg.h.rest||[]).includes(BP.parse(k).getDay());
        const a=(d-1)/dim*Math.PI*2-Math.PI/2;
        const x=(Math.cos(a)*R[ri]).toFixed(1), y=(Math.sin(a)*R[ri]).toFixed(1);
        const fill=on?rg.c:rest?'rgba(255,255,255,.28)':'rgba(255,255,255,.1)';
        s+=`<circle cx="${x}" cy="${y}" r="${on?4.2:3}" fill="${fill}" style="animation-delay:${(ri*.35+d*.028).toFixed(2)}s"/>`;
      }
    });
    return s+`<text x="0" y="6" text-anchor="middle" fill="#efe8dc" font-family="Georgia,serif" font-size="22">${BP.MONTHS[mm-1].slice(0,3)}</text></svg>`;
  }

  const allSlides=[
    { // 1 opening
      bg:`radial-gradient(90% 55% at 15% 8%,${C[0]}d0,transparent 62%),radial-gradient(85% 60% at 95% 92%,${C[1]}d0,transparent 62%),${BG}`,
      html:()=>`<div class="bgph" data-bg="${photoList[0]?.id||''}" style="position:absolute;inset:-6%;background-size:cover;background-position:center;opacity:.3;filter:blur(2px) saturate(1.3);animation:kb 18s ease-in-out infinite alternate"></div>
        <div style="margin-top:auto;position:relative;z-index:1">
          <div class="wr-kick wr-in" style="--d:.2s">${MONTH}</div>
          <h2 class="wr-big wr-in" style="--d:.55s;font-size:60px;margin-top:16px">${esc(W.chapterTitle)}</h2>
          <p class="wr-p wr-in serif" style="--d:1.3s;margin-top:22px;font-style:italic">A chapter of your life.</p>
        </div><div class="wr-hint">Tap to continue</div>`},
    { // 2 showing up
      bg:`linear-gradient(180deg,${dark(C[1],.55)},${BG} 70%)`,
      html:()=>`<div class="wr-kick wr-in">Showing up</div>
        <div class="wr-in" style="--d:.2s;margin-top:8px">${ringSVG()}</div>
        <div class="wr-in" style="--d:.5s;text-align:center;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.4);margin:-6px 0 18px">Each dot is a day. Outer to inner follows your habits.</div>
        ${W.showingUp.map((t,i)=>`<p class="wr-p wr-in serif" style="--d:${1.2+i*.5}s;font-size:18px;line-height:1.45;margin:0 0 14px">${esc(t)}</p>`).join('')}`},
    { // 3 eras
      skip:!(W.eras&&W.eras.length),
      bg:`linear-gradient(160deg,${dark(C[0],.78)},${BG} 55%,${dark(C[2],.8)})`,
      html:()=>`<div class="wr-kick wr-in" style="margin-bottom:30px">Your eras</div>
        ${W.eras.map((e,i)=>`<div class="era wr-in" style="--d:${.4+i*.7}s"><div class="bar" style="background:${C[i%3]}"></div><div><div class="n">${esc(e.name)}</div><p class="wr-p" style="margin:0;font-size:14px">${esc(e.description)}</p></div></div>`).join('')}`},
    { // 4 beyond the routine
      skip:!(W.beyondTheRoutine&&W.beyondTheRoutine.length),
      bg:`linear-gradient(180deg,${dark(C[2],.55)},${BG} 85%)`,
      html:()=>`<div class="wr-kick wr-in">Beyond the routine</div>
        <h2 class="wr-big wr-in" style="--d:.15s;font-size:34px;margin:12px 0 26px">The days that weren't ordinary.</h2>
        ${W.beyondTheRoutine.map((t,i)=>`<div class="bcard wr-in" style="--d:${.6+i*.45}s">${esc(t)}</div>`).join('')}`},
    { // blueprint: what lived / what to revisit
      skip:!(W.blueprint&&((W.blueprint.lived||[]).length||(W.blueprint.revisit||[]).length)),
      bg:`linear-gradient(180deg,${dark(C[2],.5)},${BG} 80%)`,
      html:()=>{ const B=W.blueprint; if(!B) return ''; return `<div class="wr-kick wr-in">Your Blueprint this month</div>
        <h2 class="wr-big wr-in" style="--d:.15s;font-size:28px;margin:10px 0 18px">Where your month matched the life you're building.</h2>
        ${(B.lived||[]).map((x,i)=>`<div class="bp wr-in" style="--d:${.5+i*.4}s"><b>${esc(x.aspiration)}</b><p>${esc(x.evidence)}</p></div>`).join('')}
        <div class="wr-kick wr-in" style="--d:${.6+(B.lived||[]).length*.4}s;margin:12px 0 10px;color:${C[0]}">Worth coming back to</div>
        ${(B.revisit||[]).map((x,i)=>`<div class="bp soft wr-in" style="--d:${.9+((B.lived||[]).length+i)*.4}s"><b>${esc(x.aspiration)}</b><p>${esc(x.note)}</p></div>`).join('')}
        <p class="wr-in" style="--d:${1.2+((B.lived||[]).length+(B.revisit||[]).length)*.4}s;font-size:11px;color:rgba(255,255,255,.4);margin:2px 0 0;line-height:1.5">${esc(B.revisitNote||'')}</p>`; }},
    { // 5 in your own words
      skip:!(W.inYourOwnWords&&W.inYourOwnWords.quote),
      bg:`radial-gradient(100% 50% at 80% 0%,${dark(C[0],.6)},transparent 70%),${BG}`,
      html:()=>`<div class="wr-kick wr-in">In your own words</div>
        <div style="margin:auto 0;padding:0 2px"><p class="wr-big" style="font-size:37px;line-height:1.18">${W.inYourOwnWords.quote.split(' ').map((w,i)=>`<span class="q-word" style="animation-delay:${.3+i*.16}s">${esc(w)}</span>`).join(' ')}</p>
        <div class="wr-in wr-p" style="--d:${.5+W.inYourOwnWords.quote.split(' ').length*.16}s;margin-top:26px;color:${C[0]};font-size:13px;letter-spacing:.1em;text-transform:uppercase">${BP.prettyDate(W.inYourOwnWords.date)}</div></div>`},
    { // 6 camera roll
      skip:!photoList.length,
      bg:'#080807', full:true,
      html:()=>{
        const list=photoList.length?photoList:[];
        const cols=[[],[],[]]; list.forEach((m,i)=>cols[i%3].push(m));
        for(let c=0;c<3;c++) if(!cols[c].length&&list.length) cols[c].push(list[c%list.length]);
        const asp=[1.28,0.92,1.5,1.05,1.38,0.85], rot=[-2,1.5,-1,2.5,-2.5,1];
        const colHTML=(arr,ci)=>{ const one=arr.map((m,i)=>`<div class="mt" data-bg="${m.id}" style="aspect-ratio:1/${asp[(i+ci*2)%6]};--r:${rot[(i+ci)%6]}deg"></div>`).join(''); return `<div class="mcol ${ci===1?'rev':''}" style="margin-top:${[-40,-190,-90][ci]}px"><div class="in">${one+one+one+one}</div></div>`; };
        const feats=(W.featuredPhotos||[]).map((f,i)=>{ const m=(f.photoNumber!=null)?moms[f.photoNumber-1]:moms.find(x=>x.id==='s'+f.captionIndex); return m&&urls[m.id]?`<div class="feat" style="--fd:${.8+i*3.2}s"><div class="ph" data-bg="${m.id}"></div><div class="cap"><b>${esc(f.callout)}</b>${m.caption?`<span>${esc(m.caption)}</span>`:''}</div></div>`:''; }).join('');
        return `<div class="mosaic">${cols.map(colHTML).join('')}</div><div class="mshade"></div>${feats}
          <div class="wr-cr-title"><div class="wr-kick">Camera roll</div></div><div class="wr-hint" style="z-index:6">Hold to pause</div>`;
      }},
    { // 7 month in color
      bg:`radial-gradient(90% 40% at 50% 14%,${dark(C[0],.6)},transparent 70%),${BG}`,
      html:()=>`<div class="wr-kick wr-in" style="text-align:center">Your month in color</div>
        <div class="wr-in" style="--d:.2s;margin-top:12px">${orbHTML(206)}</div>
        ${W.colors.map((c,i)=>`<div class="crow wr-in" style="--d:${.8+i*.55}s"><div class="sw" style="background:${c.hex};box-shadow:0 0 12px ${c.hex}"></div><div><b>${esc(c.name)}<em>${esc(c.theme)}</em></b><p>${esc(c.meaning)}</p></div></div>`).join('')}`},
    { // 8 where they meet
      skip:!(W.blends&&W.blends.length),
      bg:`linear-gradient(170deg,${dark(C[0],.7)},${dark(C[1],.75)} 55%,${dark(C[2],.7)})`,
      html:()=>{ const hexOf=n=>(W.colors.find(c=>c.name===n)||{}).hex||'#888';
        return `<div class="wr-kick wr-in" style="margin-bottom:28px">Where the colors meet</div>
        ${W.blends.map((b,i)=>`<div class="bl wr-in" style="--d:${.3+i*.6}s"><div class="pillbar" style="background:linear-gradient(90deg,${hexOf(b.between[0])},${hexOf(b.between[1])})"></div><p>${esc(b.meaning)}</p></div>`).join('')}
        <p class="wr-big wr-in" style="--d:2.3s;font-size:19px;line-height:1.5;font-style:italic;margin-top:auto;color:rgba(239,232,220,.9)">${esc(W.colorOverall)}</p>`; }},
    { // 9 insight
      skip:!W.unexpectedInsight,
      bg:`linear-gradient(180deg,${dark(C[1],.5)},${BG})`,
      html:()=>`<div class="wr-kick wr-in">An unexpected connection</div>
        <div style="margin:auto 0"><p class="wr-big wr-in" style="--d:.4s;font-size:23px;line-height:1.42;letter-spacing:-.005em">${esc(W.unexpectedInsight)}</p>
        <p class="wr-in wr-p" style="--d:1.4s;margin-top:22px;font-size:12px;color:rgba(255,255,255,.45)">A reading of your own entries. It may not be right, so ignore what doesn't fit.</p></div>`},
    { // blueprint suggestions
      skip:!(W.blueprint&&(W.blueprint.suggestions||[]).length),
      bg:`radial-gradient(90% 40% at 50% 100%,${dark(C[1],.55)},transparent 70%),${BG}`,
      html:()=>{ const B=W.blueprint; if(!B) return ''; const open=(BP.state.suggestions||[]).filter(x=>x.status==='open').length;
        return `<div class="wr-kick wr-in">Maybe the Blueprint should change</div>
        <h2 class="wr-big wr-in" style="--d:.15s;font-size:28px;margin:10px 0 22px">Your month hinted at a few updates.</h2>
        ${B.suggestions.map((x,i)=>`<div class="bp wr-in" style="--d:${.6+i*.6}s"><b>${x.type==='add'?'Add':'Reword'}: ${esc(x.type==='add'?x.proposed.title:x.aspiration)}</b><p>${esc(x.why)}</p></div>`).join('')}
        <p class="wr-in wr-p" style="--d:2s;font-size:13px;margin:6px 0 0;color:rgba(255,255,255,.55)">Nothing changes unless you accept.</p>
        <button class="btn wr-in" id="wrsg" style="--d:2.3s;margin-top:auto;position:relative;z-index:8">${open?'Review suggestions':'See Blueprint'}</button>`; }},
    { // 10 closing
      bg:`radial-gradient(90% 45% at 50% 18%,${dark(C[0],.55)},transparent 70%),${BG}`,
      html:()=>`<div class="wr-in" style="margin-top:-6px">${orbHTML(168)}</div>
        <div class="wr-kick wr-in" style="--d:.5s;text-align:center">${MONTH}</div>
        <h2 class="wr-big wr-in" style="--d:.7s;font-size:40px;text-align:center;margin:10px 0 20px">${esc(W.chapterTitle)}</h2>
        <p class="wr-p wr-in" style="--d:1.2s;font-size:14px;margin:0">${esc(W.nextChapter)}</p>
        <button class="btn line wr-in" id="wrdone" style="--d:1.8s;margin-top:auto;position:relative;z-index:8">Back to journal</button>`},
  ];

  const slides=allSlides.filter(x=>!x.skip);

  /* ---------- shell ---------- */
  const root=el(`<div class="wr"><div class="wr-prog"></div><button class="wr-x" aria-label="Close">✕</button><div class="wr-tap"></div></div>`);
  BP.$('#phone').append(root);
  const prog=root.querySelector('.wr-prog');
  slides.forEach(()=>prog.append(el('<i></i>')));
  let idx=Math.min(parseInt(localStorage.getItem(lsKey)||'0',10)||0, slides.length-2);
  let cur;
  function show(i){
    idx=Math.max(0,Math.min(slides.length-1,i));
    if(cur) cur.remove();
    const s=slides[idx];
    cur=el(`<div class="wr-slide" style="background:${s.bg}${s.full?';padding:0':''}"></div>`);
    cur.innerHTML=s.html();
    root.insertBefore(cur, root.querySelector('.wr-tap'));
    cur.querySelectorAll('[data-bg]').forEach(e=>{ const u=urls[e.dataset.bg]; if(u) e.style.backgroundImage=`url("${u}")`; });
    prog.querySelectorAll('i').forEach((b,j)=>b.classList.toggle('done',j<=idx));
    const done=cur.querySelector('#wrdone'); if(done) done.onclick=()=>close(true);
    const rs=cur.querySelector('#wrsg'); if(rs) rs.onclick=()=>{ close(); BP.go('blueprint',{suggest:true}); };
    localStorage.setItem(lsKey,String(idx));
  }
  function close(finished){ if(finished) localStorage.removeItem(lsKey); document.removeEventListener('keydown',onKey); root.remove(); }
  const onKey=e=>{ if(e.key==='ArrowRight') show(idx+1); else if(e.key==='ArrowLeft') show(idx-1); else if(e.key==='Escape') close(); };
  document.addEventListener('keydown',onKey);
  root.querySelector('.wr-x').onclick=()=>close();

  /* tap: right = next, left = back. Hold = pause. Swipe also works. */
  const tap=root.querySelector('.wr-tap'); let t0=0,x0=0,held=false,timer;
  tap.addEventListener('pointerdown',e=>{ t0=Date.now(); x0=e.clientX; held=false; timer=setTimeout(()=>{ held=true; root.classList.add('paused'); },220); });
  const end=(e,cancel)=>{ clearTimeout(timer); root.classList.remove('paused'); if(cancel||held) return;
    const dx=e.clientX-x0; if(Math.abs(dx)>50){ show(idx+(dx<0?1:-1)); return; }
    const r=tap.getBoundingClientRect(); const rel=(e.clientX-r.left)/r.width; show(idx+(rel<.35?-1:1)); };
  tap.addEventListener('pointerup',e=>end(e,false));
  tap.addEventListener('pointercancel',e=>end(e,true));
  tap.addEventListener('pointerleave',e=>{ if(t0){ clearTimeout(timer); root.classList.remove('paused'); } });

  show(idx);
};
})();
