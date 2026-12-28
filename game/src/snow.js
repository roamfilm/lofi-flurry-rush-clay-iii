let tokenDeal=null,bioDraft='',lastCarousel=0;
function winterOpen(){return new Date(nowTime()).getUTCMonth()===11}
function tokenTasks(){
  return '<section class="snowBank"><h3>Snow Tokens</h3><p>One token opens one box. Complete these daily goals outside YOU VS CPU. Progress resets at midnight UTC.</p>'+
  Club.winterTasks.map(([key,count,name],i)=>{
    const used=profile.reward.includes('snow'+i),n=Math.min(profile.stats[key]||0,count);
    return '<div class="snowRow"><div>'+name+'<small>'+n+' / '+count+'</small></div>'+(used?'Claimed':n<count?'❄ 1':btn('snowClaim-'+i,'Claim ❄ 1','minor dot'))+'</div>'
  }).join('')+buttons(btn('tokenAsk-1','❄ 1 for '+gems(25),'minor'),btn('tokenAsk-10','❄ 10 for '+gems(200),'minor'))+
  '<small>Available Dec 1–31 UTC. Leftover tokens stay in Inventory for next December.</small></section>';
}
function supplyOdds(){return '<details class="snowBank"><summary>Supply rewards and odds</summary><p>Each supply box contains one reward. These percentages apply within the supply group.</p><p>50, 100 or 150 Drops · 38%, 25%, 13%</p><p>10, 15 or 35 Diamonds · 6%, 3%, 1%</p><p>1, 2 or 3 revive passes · 9%, 4%, 1%</p></details>'}
function winterReward(id){
 if(id===3000)return '<i class="rim mintRing"></i><b>Peppermint Aurora</b>';
 if(id>=2000){
  const [k,n]=Club.treats[id-2000];
  return '<span class="stockPrize">'+(k==='cash'?drop(n):k==='diamonds'?gems(n):'♥ '+n)+'</span><b>'+(k==='cash'?'Drops':k==='diamonds'?'Diamonds':'Revive pass'+(n>1?'es':''))+'</b>'
 }
 if(id>=1000){const m=Club.moveDefs[id-1000];return styleMark(m)+'<b>'+m.name+'</b>'}
 return thumb(id)+'<b>'+gear[id][0]+'</b>'
}
function favoriteRider(p){
  const entry=Object.entries(p.characterStats||{}).filter(([id,r])=>gear[id]&&r.matches).sort((a,b)=>b[1].matches-a[1].matches)[0];
  const visits=Array.from({length:5},(_,i)=>{
    const a=p.visitors?.[i];
    return a?'<button type="button" title="'+safeText(a.name)+'" aria-label="View '+safeText(a.name)+'" data-a="person-'+a.id+'">'+framed(a)+'</button>':'<i class="emptyVisitor"></i>';
  }).join('');
  const label='<div class="recordTitle"><h3>Character record</h3><div class="visitStrip" aria-label="Recent profile visits"><small>Recent visits</small>'+visits+'</div></div>';
  if(!entry)return label+'<small>Finish a race to start your character record.</small>';
  const [id,r]=entry;
  return label+'<div class="snowRow favorite" style="--itemTint:'+gear[id][3]+'">'+thumb(+id)+'<div>Most used · '+gear[id][0]+'<small>'+fmt(r.matches)+' races · '+winPercent(r.wins,r.matches)+' finish rate</small></div></div>';
}
function movingRider(kit,moves,hide,drag=false){
 return '<canvas class="modelLoop'+(drag?' draggableRider':'')+'" width="204" height="248" data-outfit="'+kit.join(',')+'" data-tricks="'+(moves||[]).join(',')+'" data-hide="'+Number(!!hide)+'" aria-label="'+gear[kit[2]][0]+'"></canvas>'
}
document.addEventListener('pointerdown',e=>{
 const c=e.target.closest('.draggableRider');if(!c)return;
 c.setPointerCapture(e.pointerId);c.dragging=true;const x=e.clientX,yaw=c.theta||0;
 c.onpointermove=v=>{if(c.dragging){c.theta=yaw+(v.clientX-x)*.023;c.ready=false}};
 c.onlostpointercapture=()=>{c.dragging=false};
});
function carouselFrame(now,lineup=null){
 const seasons=!lineup&&modal==='ladder';
 if((!lineup&&!seasons&&!['events','person','profile'].includes(modal))||!$('reveal').hidden||now===lastCarousel)return;
 lastCarousel=now;
 const el=lineup||(seasons?$('content').querySelector('.memories'):$('content'));
 if(!el)return;
 const box=el.getBoundingClientRect();let drawn=0;
 const reduced=prefs.reduce||(seasons&&matchMedia('(prefers-reduced-motion:reduce)').matches);
 for(const cv of el.querySelectorAll('.modelLoop')){
   const b=cv.getBoundingClientRect();
   if(b.right<=box.left||b.left>=box.right||b.bottom<=box.top||b.top>=box.bottom||!b.width||(cv.ready&&reduced))continue;
   if(++drawn>5)break;
   const kit=cv.dataset.outfit.split(',').map(Number),moves=cv.dataset.tricks.split(',').map(Number);
   const time=reduced?0:now/1000+kit[2]+(seasons?Number(cv.dataset.phase||0):0);
   const first=lineup&&!cv.ready;
   const poster=first?cv.previousElementSibling:null;
   try{
     world??=mountain();world.preview(cv,kit,(cv.theta||0)+.32+.13*Math.sin(time), 'full',time,cv.dataset.hide==='1',{home:true,moves,carousel:true,reduce:reduced});
     cv.ready=true;
   }catch{cv.replaceWith(Object.assign(document.createElement('img'),{src:festivalArt.riders[kit[2]]||renders[kit[2]]}))}
   if(poster?.tagName==='IMG'){
     poster.remove();
     if(lineup.querySelector('.lineCard img + canvas'))break;
   }
 }
}
