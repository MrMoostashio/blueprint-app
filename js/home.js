(function(){
const {$,el,esc,state} = BP;

function pool(){ return [...SAMPLE.dailyMessages, ...BP.state.customMessages.map(t=>({text:t,author:'You'}))]; }
function todaysMessage(){
  const p=pool(); const n=new Date();
  const day=Math.floor(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/864e5);
  return p[day % p.length];
}

function favsSheet(onChange){
  const body=el('<div></div>');
  const draw=()=>{
    const favs=BP.state.favorites;
    body.innerHTML=`
      <span class="lbl" style="margin-top:0">Favorites</span>
      ${favs.length? favs.map((f,i)=>`<div class="list-item row sp"><span class="serif" style="font-size:17px;line-height:1.4">${esc(f)}</span><button class="icon-btn on" data-un="${i}">${BP.icon('heart')}</button></div>`).join('') : '<p class="sub" style="margin:0 0 6px">Tap the heart on a message to keep it here.</p>'}
      <span class="lbl">Add your own mantra</span>
      <textarea class="field" id="newMsg" placeholder="Something you want to be reminded of…" style="min-height:70px"></textarea>
      <button class="btn" id="addMsg">Add to my rotation</button>
      ${BP.state.customMessages.length?`<span class="lbl">Your messages in rotation</span>`+BP.state.customMessages.map((m,i)=>`<div class="list-item row sp"><span style="font-size:14px;color:var(--muted)">${esc(m)}</span><button class="pill small ghost" data-del="${i}">Remove</button></div>`).join(''):''}`;
    body.querySelectorAll('[data-un]').forEach(b=>b.onclick=()=>{ BP.state.favorites.splice(+b.dataset.un,1); BP.save(); draw(); onChange(); });
    body.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ BP.state.customMessages.splice(+b.dataset.del,1); BP.save(); draw(); onChange(); });
    body.querySelector('#addMsg').onclick=()=>{ const v=body.querySelector('#newMsg').value.trim(); if(!v) return; BP.state.customMessages.push(v); BP.save(); BP.toast('Added to your rotation'); draw(); onChange(); };
  };
  draw();
  BP.sheet('Messages that resonate', body);
}

BP.pages.home = { render(page){
  const m=todaysMessage();
  const wk=Object.keys(BP.state.wrappeds||{}).sort(); const wr=wk.length?wk[wk.length-1]:(BP.state.samplesHidden?null:'2026-11');
  const now=new Date();
  const isFav=()=>BP.state.favorites.includes(m.text);
  const words=esc(m.text).split(' ').map((w,i)=>`<span style="animation-delay:${0.15+i*0.07}s">${w}</span>`).join(' ');
  page.classList.add('home');
  page.innerHTML=`
    <div class="hd">
      <div><div class="eyebrow">${BP.DAYS[now.getDay()]} · ${BP.MONTHS[now.getMonth()]} ${now.getDate()}</div></div>
      <button class="icon-btn" id="favs" aria-label="Favorites">${BP.icon('heart')}</button>
    </div>
    <div class="msg">
      <div class="mark-wrap"><img class="mark" src="img/mark.png" alt=""></div>
      <p class="daily serif">${words}</p>
      ${m.author&&m.author!=='Original'?`<div class="author">— ${esc(m.author)}</div>`:''}
      <div class="actions"><button class="pill ${isFav()?'on':''}" id="fav">${BP.icon('heart').replace('<svg','<svg width="16" height="16" style="stroke:currentColor;fill:'+(isFav()?'currentColor':'none')+';stroke-width:1.6"')} ${isFav()?'Kept':'Keep this one'}</button></div>
    </div>
    <div class="today-card"><div class="eyebrow" style="margin-bottom:6px">Today</div><div id="trows"></div></div>
    <div class="quiet">
      ${wr?`<button class="wrapped" id="wr">${BP.icon('film')}<span class="t">${esc(BP.monthLabel(wr))} Wrapped<span class="s">Your month is ready</span></span><span class="dot"></span></button>`:''}
      <button id="pulse">${BP.icon('mic')}<span class="t">Write an entry<span class="s">Add to this week's Pulse, or just a thought</span></span></button>
      <button id="cap">${BP.icon('camera')}<span class="t">Capture a moment<span class="s">Just for you</span></span></button>
    </div>`;
  BP.state.habits.forEach(h=>page.querySelector('#trows').append(BP.todayRow(h)));
  const favBtn=page.querySelector('#fav');
  favBtn.onclick=()=>{ const f=BP.state.favorites, i=f.indexOf(m.text); if(i>=0) f.splice(i,1); else f.push(m.text); BP.save(); BP.pages.home.render(page); };
  page.querySelector('#favs').onclick=()=>favsSheet(()=>{});
  const wb=page.querySelector('#wr'); if(wb) wb.onclick=()=>BP.go('journal',{open:'wrapped'});
  page.querySelector('#pulse').onclick=()=>BP.go('journal',{open:'pulse'});
  page.querySelector('#cap').onclick=()=>BP.go('journal',{open:'capture'});
}};
})();
