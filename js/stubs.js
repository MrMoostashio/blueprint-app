(function(){
const stub=(label,line)=>({ render(page){
  page.innerHTML=`<div class="stub"><div class="eyebrow">Coming in a later stage</div><div class="big">${label}</div><div>${line}</div></div>`;
}});
if(!BP.pages.journal)  BP.pages.journal  = stub('Journal','Weekly Pulse, entries, Moments and Monthly Wrapped.');
if(!BP.pages.wardrobe) BP.pages.wardrobe = stub('Wardrobe','Your clothes, outfit builder and random outfits.');
BP.pages.stub = stub('Soon','');
})();
