(function(){
const BP = window.BP = { pages:{}, tabs:[] };

/* ---------- helpers ---------- */
BP.$ = (s, r=document) => r.querySelector(s);
BP.el = (html) => { const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstChild; };
BP.esc = (s) => String(s??'').replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const p2 = n => String(n).padStart(2,'0');
BP.ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
BP.parse = (s) => { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); };
BP.today = () => BP.ymd(new Date());
BP.MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
BP.DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
BP.prettyDate = (s) => { const d=BP.parse(s); return `${BP.DAYS[d.getDay()]}, ${BP.MONTHS[d.getMonth()]} ${d.getDate()}`; };
BP.uid = () => Math.random().toString(36).slice(2,9);
BP.icons = {
  home:'<path d="M4 11l8-6.5 8 6.5"/><path d="M6 10v9h12v-9"/>',
  grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  journal:'<path d="M6 4h11a1 1 0 011 1v14a1 1 0 01-1 1H6z"/><path d="M6 4v16"/><path d="M10 9h5M10 13h5"/>',
  hanger:'<path d="M12 8a2 2 0 10-2-2"/><path d="M12 8v2l8 5.5a1 1 0 01-.6 1.8H4.6A1 1 0 014 15.5L12 10"/>',
  stack:'<path d="M12 3.5L20.5 7L12 10.5L3.5 7Z"/><path d="M3.5 11L12 14.5L20.5 11"/><path d="M3.5 15L12 18.5L20.5 15"/>',
  star:'<path d="M12 3l2.4 5.6 6 .5-4.6 4 1.4 5.9L12 15.8 6.8 19l1.4-5.9-4.6-4 6-.5z"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  camera:'<path d="M4 8h3l1.6-2.2h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  film:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16M4 15h16M8 5v14M16 5v14"/>',
  pencil:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  chev:'<path d="M6 9l6 6 6-6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  sliders:'<path d="M5 8h14M5 16h14"/><circle cx="9" cy="8" r="2" fill="#0d0c0b"/><circle cx="15" cy="16" r="2" fill="#0d0c0b"/>',
};
BP.icon = (n) => `<svg viewBox="0 0 24 24">${BP.icons[n]}</svg>`;

/* ---------- state + persistence ---------- */
const KEY='bp.v1';
function seeded(seed){ let s=seed; return ()=>{ s=(s*1664525+1013904223)%4294967296; return s/4294967296; }; }

function sampleLogs(){
  const logs={brush:{},lift:{}};
  const rnd=seeded(20260);
  const start=new Date(2026,0,1), end=new Date(2026,11,6);
  const nov={ noMorn:[3,17], noEve:[2,5,10,15,19,24], noLift:[4,18,25,30] };
  for(let d=new Date(start); d<=end; d.setDate(d.getDate()+1)){
    const k=BP.ymd(d), m=d.getMonth(), day=d.getDate(), wd=d.getDay();
    let morn, eve, lift=false;
    if(m===10){ morn=!nov.noMorn.includes(day); eve=!nov.noEve.includes(day); lift=wd!==0&&!nov.noLift.includes(day); }
    else { const ramp=0.62+0.3*(m/11); morn=rnd()<ramp+0.08; eve=rnd()<ramp-0.1; lift=wd!==0&&rnd()<0.6+0.25*(m/11); }
    if(k===BP.today()){ morn=true; eve=false; lift=false; }
    const v=(morn?1:0)|(eve?2:0);
    if(v) logs.brush[k]=v;
    if(lift) logs.lift[k]=1;
  }
  return logs;
}

function defaults(){
  return {
    habits:[
      {id:'brush',name:'Brushing teeth',levels:2,rest:[]},
      {id:'lift',name:'Lifting',levels:1,rest:[0]},
    ],
    logs:(window.SAMPLE&&SAMPLE.clean)?{brush:{},lift:{}}:sampleLogs(),
    favorites:[], customMessages:[],
    blueprint:null, v:2, samplesHidden:!!(window.SAMPLE&&SAMPLE.clean),
  };
}
BP.state = (()=>{ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.habits){ if((s.v||1)<2){ const f=defaults(); s.logs=f.logs; s.v=2; const l=s.habits.find(h=>h.id==='lift'); if(l) l.rest=[0]; } return s; } }catch(e){} return defaults(); })();
BP.save = () => { try{ localStorage.setItem(KEY, JSON.stringify(BP.state)); }catch(e){ BP.toast('Storage is full'); } };
BP.resetSample = () => { BP.state=defaults(); BP.save(); };

/* ---------- sheet + toast ---------- */
BP.sheet = (title, node) => {
  const phone=BP.$('#phone');
  const back=BP.el('<div class="backdrop"></div>');
  const sh=BP.el('<div class="sheet"><div class="grab"></div></div>');
  if(title) sh.append(BP.el(`<h2>${BP.esc(title)}</h2>`));
  if(typeof node==='string') sh.insertAdjacentHTML('beforeend',node); else if(node) sh.append(node);
  const close=()=>{ back.remove(); sh.remove(); };
  back.onclick=close;
  phone.append(back,sh);
  sh.close=close; return sh;
};
let toastT;
BP.toast = (msg) => {
  const old=BP.$('.toast'); if(old) old.remove();
  const t=BP.el(`<div class="toast">${BP.esc(msg)}</div>`); BP.$('#phone').append(t);
  clearTimeout(toastT); toastT=setTimeout(()=>t.remove(),2200);
};

/* ---------- router ---------- */
BP.tabs=[
  {id:'home',label:'Home',icon:'home'},
  {id:'consistency',label:'Consistency',icon:'grid'},
  {id:'journal',label:'Journal',icon:'journal'},
  {id:'wardrobe',label:'Wardrobe',icon:'hanger'},
  {id:'blueprint',label:'Blueprint',icon:'stack'},
];
BP.current=null;
BP.go = (id, opts) => {
  const stage=BP.$('#stage');
  BP.current=id;
  stage.innerHTML='';
  const page=BP.el('<div class="page"></div>'); stage.append(page);
  (BP.pages[id]||BP.pages.stub).render(page, opts||{}, id);
  BP.$('#nav').querySelectorAll('button').forEach(b=>b.classList.toggle('on', b.dataset.id===id));
};
BP.refresh = () => { const st=BP.$('.page'); const y=st?st.scrollTop:0; BP.go(BP.current); const p=BP.$('.page'); if(p) p.scrollTop=y; };

BP.start = () => {
  const nav=BP.$('#nav');
  BP.tabs.forEach(t=>{
    const b=BP.el(`<button data-id="${t.id}">${BP.icon(t.icon)}<span>${t.label}</span></button>`);
    b.onclick=()=>BP.go(t.id); nav.append(b);
  });
  BP.go('home');
};
})();
