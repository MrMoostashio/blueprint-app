(function(){
const {el,esc,ymd,parse} = BP;
let year = new Date().getFullYear();
let RH = 9;
const WD=['Su','M','Tu','W','Th','F','Sa'];

const bits = n => (n&1)+((n>>1)&1);
function level(h,k){
  const v=(BP.state.logs[h.id]||{})[k]||0;
  return h.levels===2 ? bits(v) : (v?1:0);
}
function cellClass(h,k,todayK){
  if(k>todayK) return 'future';
  const l=level(h,k);
  if(l>0) return h.levels===2 ? (l===2?'l2':'l1') : 'l2';
  return h.rest.includes(parse(k).getDay()) ? 'rest' : '';
}
const labels = h => h.levels===2 ? ['Morning','Evening'] : ['Done'];

function heatmap(h){
  const todayK=BP.today();
  const jan1=new Date(year,0,1), dec31=new Date(year,11,31);
  const offset=jan1.getDay();
  const days=Math.round((dec31-jan1)/864e5)+1;
  const rows=Math.ceil((offset+days)/7);
  const GAP=2;
  const wrap=el('<div class="hm-wrap"></div>');
  const side=el('<div class="hm-side"></div>');
  const mo=el(`<div class="hm-months" style="height:${rows*(RH+GAP)}px"></div>`);
  const right=el('<div class="hm-right"></div>');
  right.append(el(`<div class="hm-days">${['S','M','T','W','T','F','S'].map(d=>`<span>${d}</span>`).join('')}</div>`));
  const grid=el(`<div class="hm" style="grid-auto-rows:${RH}px;gap:${GAP}px"></div>`);
  for(let i=0;i<days;i++){
    const d=new Date(year,0,1+i), k=ymd(d);
    const idx=offset+i, row=Math.floor(idx/7)+1, col=(idx%7)+1;
    const c=el(`<div class="cell ${cellClass(h,k,todayK)} ${k===todayK?'today':''}" style="grid-column:${col};grid-row:${row}" data-k="${k}"></div>`);
    c.onclick=()=>monthSheet(h,k.slice(0,7));
    grid.append(c);
    if(d.getDate()===1) { const ms=el(`<span style="top:${(row-1)*(RH+GAP)}px;cursor:pointer">${BP.MONTHS[d.getMonth()].slice(0,3)}</span>`); ms.onclick=()=>monthSheet(h,k.slice(0,7)); mo.append(ms); }
  }
  side.append(mo); right.append(grid); wrap.append(side,right);
  return wrap;
}

function monthSheet(h,ym){
  let [y,m]=ym.split('-').map(Number); m-=1; let sel=null;
  const body=el('<div></div>');
  BP.sheet('',body);
  const L=labels(h);
  const toggle=(k,bit)=>{
    const logs=BP.state.logs[h.id]||(BP.state.logs[h.id]={});
    logs[k]=(logs[k]||0)^bit; if(!logs[k]) delete logs[k];
    BP.save(); refreshCells(h,k); draw();
  };
  const draw=()=>{
    const todayK=BP.today(), now=new Date();
    const dim=new Date(y,m+1,0).getDate(), off=new Date(y,m,1).getDay();
    let cells='<div></div>'.repeat(off);
    for(let d=1;d<=dim;d++){
      const k=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      cells+=`<button class="mcell ${cellClass(h,k,todayK)} ${k===todayK?'today':''} ${sel===k?'sel':''}" data-k="${k}">${d}</button>`;
    }
    const canPrev=!(y===2026&&m===0), canNext=!(y===now.getFullYear()&&m>=now.getMonth());
    const selV=sel?((BP.state.logs[h.id]||{})[sel]||0):0;
    body.innerHTML=`
      <div class="row sp" style="margin-bottom:4px"><div><div class="eyebrow">${esc(h.name)}</div><h2 style="margin:4px 0 0">${BP.MONTHS[m]} ${y}</h2></div>
        <div class="row" style="gap:6px"><button class="icon-btn" id="pm" ${canPrev?'':'disabled style="opacity:.3"'}>‹</button><button class="icon-btn" id="nm" ${canNext?'':'disabled style="opacity:.3"'}>›</button></div></div>
      <div class="mdays">${['S','M','T','W','T','F','S'].map(d=>`<span>${d}</span>`).join('')}</div>
      <div class="mgrid">${cells}</div>
      ${h.levels===2?(sel?`<div style="margin-top:18px"><div class="eyebrow" style="margin-bottom:10px">${BP.prettyDate(sel)}</div><div class="chip-row" style="gap:10px">${L.map((n,i)=>`<button class="pill ${selV&(1<<i)?'on':''}" data-b="${i}" style="flex:1;justify-content:center">${n}</button>`).join('')}</div></div>`:'<p class="sub" style="margin:16px 0 0;font-size:12px">Tap a day to log morning and evening.</p>'):'<p class="sub" style="margin:16px 0 0;font-size:12px">Tap a day to mark it done. Tap again to undo.</p>'}`;
    body.querySelector('#pm').onclick=()=>{ if(canPrev){ m--; if(m<0){m=11;y--;} sel=null; draw(); } };
    body.querySelector('#nm').onclick=()=>{ if(canNext){ m++; if(m>11){m=0;y++;} sel=null; draw(); } };
    body.querySelectorAll('.mcell').forEach(c=>c.onclick=()=>{
      const k=c.dataset.k; if(k>todayK) return;
      if(h.levels===1) toggle(k,1); else { sel=k; draw(); }
    });
    body.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>toggle(sel,1<<(+b.dataset.b)));
  };
  draw();
}
function refreshCells(h,k){
  const c=document.querySelector(`[data-hid="${h.id}"] .cell[data-k="${k}"]`);
  if(c){ const todayK=BP.today(); c.className=`cell ${cellClass(h,k,todayK)} ${k===todayK?'today':''}`; }
}

BP.todayRow = function(h){
  const todayK=BP.today();
  const v=(BP.state.logs[h.id]||{})[todayK]||0;
  const row=el(`<div class="today-row"><span class="lab">${esc(h.name)}</span></div>`);
  labels(h).forEach((n,i)=>{
    const pill=el(`<button class="pill small ${v&(1<<i)?'on':''}">${n}</button>`);
    pill.onclick=()=>{
      const L=BP.state.logs[h.id]||(BP.state.logs[h.id]={});
      L[todayK]=(L[todayK]||0)^(1<<i); if(!L[todayK]) delete L[todayK];
      BP.save(); BP.refresh();
    };
    row.append(pill);
  });
  if(h.rest.includes(new Date().getDay()) && !v) row.append(el('<span class="count" style="margin-left:4px;font-size:12px;color:var(--muted)">Rest day</span>'));
  return row;
};

function habitBlock(h){
  const todayK=BP.today();
  const isCur=year===new Date().getFullYear();
  const logs=BP.state.logs[h.id]||{};
  const count=Object.keys(logs).filter(k=>k.startsWith(year+'-')&&logs[k]).length;
  const b=el(`<section class="habit" data-hid="${h.id}">
    <div class="top"><span class="name">${esc(h.name)}</span></div></section>`);
  b.append(heatmap(h));
  const lg=h.levels===2
    ? `<span><i style="background:#26231f"></i>None</span><span><i style="background:#8c4820"></i>Once</span><span><i style="background:#ee7621"></i>Twice</span>`
    : `<span><i style="background:#26231f"></i>None</span><span><i style="background:#ee7621"></i>Done</span>`;
  b.append(el(`<div class="legend">${lg}${h.rest.length?'<span><i style="background:#34302b"></i>Rest day</span>':''}</div>`));
  return b;
}

function manage(){
  const body=el('<div></div>');
  const draw=()=>{
    const H=BP.state.habits;
    body.innerHTML=H.map((h,i)=>`
      <div class="list-item" data-i="${i}">
        <input class="field" value="${esc(h.name)}" data-name>
        <div class="row sp" style="margin-bottom:8px">
          <div class="chip-row">
            <button class="chip ${h.levels===1?'on':''}" data-lv="1">Done / not</button>
            <button class="chip ${h.levels===2?'on':''}" data-lv="2">Morning + evening</button>
          </div>
        </div>
        <div class="row" style="margin-top:12px">
          <button class="pill small ghost" data-up ${i===0?'disabled style="opacity:.3"':''}>↑ Up</button>
          <button class="pill small ghost" data-dn ${i===H.length-1?'disabled style="opacity:.3"':''}>↓ Down</button>
          <span style="flex:1"></span>
          <button class="pill small ghost" data-rm style="color:#c46a5a">Remove</button>
        </div>
      </div>`).join('') + `
      <span class="lbl">Add a habit</span>
      <div class="row"><input class="field" id="nh" placeholder="Reading, flossing, going outside…" style="margin:0"><button class="pill on" id="addh">Add</button></div>
      <button class="btn line" id="fin" style="margin-top:18px">Done</button>`;
    body.querySelectorAll('.list-item').forEach(row=>{
      const i=+row.dataset.i, h=H[i];
      row.querySelector('[data-name]').onchange=e=>{ h.name=e.target.value.trim()||h.name; BP.save(); };
      row.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{ h.levels=+b.dataset.lv; BP.save(); draw(); });
      row.querySelector('[data-up]').onclick=()=>{ if(i>0){ [H[i-1],H[i]]=[H[i],H[i-1]]; BP.save(); draw(); } };
      row.querySelector('[data-dn]').onclick=()=>{ if(i<H.length-1){ [H[i+1],H[i]]=[H[i],H[i+1]]; BP.save(); draw(); } };
      row.querySelector('[data-rm]').onclick=()=>{ if(confirm(`Remove "${h.name}" and its history?`)){ H.splice(i,1); delete BP.state.logs[h.id]; BP.save(); draw(); } };
    });
    body.querySelector('#addh').onclick=()=>{ const v=body.querySelector('#nh').value.trim(); if(!v) return; H.push({id:BP.uid(),name:v,levels:1,rest:[]}); BP.save(); draw(); };
    body.querySelector('#fin').onclick=()=>{ sh.close(); BP.refresh(); };
  };
  const sh=BP.sheet('Your habits', body);
  draw();
}

BP.pages.consistency = { render(page){
  page.innerHTML=`
    <div class="hd">
      <div><div class="eyebrow">Showing up · ${year}</div><h1>Consistency</h1></div>
      <button class="icon-btn" id="mng" aria-label="Manage habits">${BP.icon('sliders')}</button>
    </div>
    <div id="hs" class="habits"></div>`;
  const hs=page.querySelector('#hs');
  const build=()=>{ hs.innerHTML=''; BP.state.habits.forEach(h=>hs.append(habitBlock(h))); };
  build();
  // shrink the rows so the whole year fits on screen without scrolling
  requestAnimationFrame(()=>{
    const top=hs.getBoundingClientRect().top-page.getBoundingClientRect().top+page.scrollTop;
    const rows=Math.ceil((new Date(year,0,1).getDay()+365)/7);
    const avail=page.clientHeight-top-112;
    RH=Math.max(5,Math.min(14,Math.floor((avail-14-(rows-1)*2)/rows)));
    build();
  });
  page.querySelector('#mng').onclick=manage;
}};
})();
