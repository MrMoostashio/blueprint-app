(function(){
const {el,esc} = BP;

const DEFAULT = {
  northStar:'Write your North Star here. One sentence about the life you want to build.',
  categories:[
    {id:'appearance',name:'Appearance & Personal Care',items:[['Example aspiration','Tap to edit this, or add your own. Why does it matter to you?']]},
    {id:'lifestyle',name:'Lifestyle',items:[]},
    {id:'personality',name:'Personality',items:[]},
    {id:'career',name:'Career',items:[]},
  ].map(c=>({id:c.id,name:c.name,items:c.items.map(([t,d])=>({id:BP.uid(),title:t,text:d}))})),
};

function data(){ if(!BP.state.blueprint) { BP.state.blueprint=JSON.parse(JSON.stringify(DEFAULT)); BP.save(); } return BP.state.blueprint; }
let openCat='appearance';

function sugs(){
  const st=BP.state;
  if(!st.suggestions){ st.suggestions=(SAMPLE.wrapped.blueprint?.suggestions||[]).map(x=>({...x,status:'open',source:'November 2026 Wrapped',sample:true})); BP.save(); }
  return st.suggestions;
}
const openSugs=()=>sugs().filter(x=>x.status==='open');

function applySug(sg){
  const d=data();
  const cat=d.categories.find(c=>c.name===sg.category)||d.categories[0];
  if(sg.type==='add'){ cat.items.push({id:BP.uid(),title:sg.proposed.title,text:sg.proposed.text}); openCat=cat.id; }
  else { const it=cat.items.find(i=>i.title.toLowerCase()===sg.aspiration.toLowerCase()); if(it){ if(sg.proposed.title) it.title=sg.proposed.title; it.text=sg.proposed.text; openCat=cat.id; } else { cat.items.push({id:BP.uid(),title:sg.aspiration,text:sg.proposed.text}); openCat=cat.id; } }
}

BP.openSuggestions = () => {
  const body=el('<div></div>');
  const sh=BP.sheet('Suggestions', body);
  const draw=()=>{
    const list=openSugs();
    if(!list.length){ body.innerHTML='<p class="sub">Nothing waiting. Suggestions show up after a Wrapped or a weekly reflection, and nothing changes until you accept it.</p><button class="btn line" id="cl">Close</button>'; body.querySelector('#cl').onclick=()=>{ sh.close(); BP.refresh(); }; return; }
    body.innerHTML='<p class="sub" style="margin:-6px 0 14px;font-size:12px">These come from your own entries. Your Blueprint only changes if you accept.</p>'+list.map(sg=>{
      const cat=data().categories.find(c=>c.name===sg.category), cur=cat&&cat.items.find(i=>i.title.toLowerCase()===sg.aspiration.toLowerCase());
      return `<div class="list-item" data-id="${sg.id}">
        <div class="eyebrow" style="color:var(--orange)">${sg.type==='add'?'Add':'Reword'} · ${esc(sg.category)}</div>
        <div class="serif" style="font-size:19px;margin:6px 0 8px">${esc(sg.type==='add'?sg.proposed.title:sg.aspiration)}</div>
        <p class="sub" style="margin:0 0 10px;font-size:13px">${esc(sg.why)}</p>
        ${cur&&sg.type!=='add'?`<span class="lbl" style="margin:8px 0 4px">Now</span><p style="margin:0;font-size:13px;color:var(--muted);line-height:1.5">${esc(cur.text)}</p>`:''}
        <span class="lbl" style="margin:10px 0 4px">Proposed</span><p style="margin:0 0 14px;font-size:14px;line-height:1.5">${esc(sg.proposed.text)}</p>
        <div class="row"><button class="btn line" data-no>Not now</button><button class="btn" data-yes>Accept</button></div></div>`; }).join('');
    body.querySelectorAll('.list-item').forEach(row=>{
      const sg=sugs().find(x=>x.id===row.dataset.id);
      row.querySelector('[data-yes]').onclick=()=>{ applySug(sg); sg.status='accepted'; BP.save(); BP.toast('Blueprint updated'); draw(); };
      row.querySelector('[data-no]').onclick=()=>{ sg.status='dismissed'; BP.save(); draw(); };
    });
  };
  draw();
};

function editSheet(cat,item){
  const isNew=!item;
  const body=el(`<div>
    <input class="field" id="t" placeholder="Title" value="${esc(item?.title||'')}">
    <textarea class="field" id="d" placeholder="Why it matters to me…" style="min-height:130px">${esc(item?.text||'')}</textarea>
    <button class="btn" id="s">Save</button>
    ${isNew?'':'<button class="btn danger" id="x" style="margin-top:10px">Delete</button>'}
  </div>`);
  const sh=BP.sheet(isNew?'New aspiration':'Edit aspiration', body);
  body.querySelector('#s').onclick=()=>{
    const t=body.querySelector('#t').value.trim(); if(!t) return;
    const x=body.querySelector('#d').value.trim();
    if(isNew) cat.items.push({id:BP.uid(),title:t,text:x}); else { item.title=t; item.text=x; }
    BP.save(); sh.close(); BP.refresh();
  };
  const del=body.querySelector('#x');
  if(del) del.onclick=()=>{ if(confirm('Delete this aspiration?')){ cat.items=cat.items.filter(i=>i!==item); BP.save(); sh.close(); BP.refresh(); } };
}

BP.pages.blueprint = { render(page, opts){
  const d=data();
  page.innerHTML=`
    <div class="hd"><div><div class="eyebrow">Your foundation</div><h1>The Blueprint</h1></div><button class="icon-btn" id="gear" aria-label="Settings">${BP.icon('sliders')}</button></div>
    <div class="north">
      <button class="icon-btn edit" id="en" aria-label="Edit">${BP.icon('pencil')}</button>
      <div class="eyebrow" style="color:var(--orange)">North Star</div>
      <p class="q">${esc(d.northStar)}</p>
    </div>
    <div class="philo"><span>—</span><span>Peace without complacency.<br>Discipline without punishment.</span></div>
    ${openSugs().length?`<button class="quiet-sug" id="sg"><span>${openSugs().length} ${openSugs().length===1?'suggestion':'suggestions'} for your Blueprint</span><span class="dot"></span></button>`:''}
    <div id="cats"></div>
    <p class="sub" style="margin-top:22px;font-size:12px;color:var(--dim)">This page is a reminder, not a checklist. Edit it as you change.</p>`;
  page.querySelector('#en').onclick=()=>{
    const b=el(`<div><textarea class="field" style="min-height:150px">${esc(d.northStar)}</textarea><button class="btn">Save</button></div>`);
    const sh=BP.sheet('Your North Star', b);
    b.querySelector('button').onclick=()=>{ const v=b.querySelector('textarea').value.trim(); if(v){ d.northStar=v; BP.save(); } sh.close(); BP.refresh(); };
  };
  page.querySelector('#gear').onclick=BP.openSettings;
  const sgb=page.querySelector('#sg'); if(sgb) sgb.onclick=BP.openSuggestions;
  if(opts&&opts.suggest) setTimeout(BP.openSuggestions,60);
  const wrap=page.querySelector('#cats');
  d.categories.forEach(c=>{
    const sec=el(`<div class="cat ${openCat===c.id?'open':''}">
      <button class="cat-h"><span><span class="n">${esc(c.name)}</span><span class="c">${c.items.length}</span></span>${BP.icon('chev')}</button>
      <div class="cat-b"></div></div>`);
    const b=sec.querySelector('.cat-b');
    c.items.forEach(it=>{
      const a=el(`<button class="asp"><div class="t">${esc(it.title)}</div><div class="d">${esc(it.text)}</div></button>`);
      a.onclick=()=>editSheet(c,it); b.append(a);
    });
    const add=el('<button class="add-asp">+ Add an aspiration</button>'); add.onclick=()=>editSheet(c,null); b.append(add);
    sec.querySelector('.cat-h').onclick=()=>{ openCat = sec.classList.contains('open')?null:c.id; wrap.querySelectorAll('.cat').forEach(x=>x.classList.remove('open')); if(openCat) sec.classList.add('open'); };
    wrap.append(sec);
  });
}};
})();
