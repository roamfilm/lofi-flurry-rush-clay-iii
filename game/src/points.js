// Tabs share a single modal. A completed round opens one layer deeper.
const pointsNav=past=>tabsRow([['ranks','Ongoing'],['ptsPast','Past records']],past?'ptsPast':'ranks');
const ptsDate=stamp=>new Date(stamp+28800000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});
function pointsClock(end){
 const left=Math.max(0,Math.ceil((end-nowTime())/1000));
 const pad=n=>String(Math.floor(n)%60).padStart(2,'0');
 return Math.floor(left/86400)+'d '+String(Math.floor(left/3600)%24).padStart(2,'0')+'h '+pad(left/60)+'m '+pad(left)+'s';
}
function roundStamp(r,done){
 return '<div class="pointHead"><div><small>PTS LEADERBOARD</small><strong>Round '+(r.round+1)+'</strong></div>'+
   '<div><b>'+(done?'Final results':'<span id="ptsClock">'+pointsClock(r.end)+'</span>')+'</b><small>'+(done?'Closed ':'Ends ')+ptsDate(r.end)+' · 8 AM PHT</small></div></div>';
}
function pastBoards(offset=0){
 const n=Club.ptsRound(serverDay), end=Math.min(n,Math.max(0,offset)), cards=[];
 for(let j=n-1-end;j>=0&&cards.length<8;j--){
   const r=Club.ptsPeriod(j), mine=profile.ptsLog?.[j]?.points||0;
   cards.push(btn('ptsAt-'+j,'<i>'+icon('ranks')+'</i><span><b>Round '+(j+1)+'</b><small>'+ptsDate(r.start)+' – '+ptsDate(r.end)+'</small></span><strong>'+pointsLabel(mine)+'<small>Your score</small></strong>','pointArchive'));
 }
 box('ranks','PTS leaderboard',pointsNav(true)+'<div class="pointRecords">'+(cards.join('')||'<div class="pointEmpty">'+icon('ranks')+'<b>Round 1 is underway</b><small>Final standings will appear here on '+ptsDate(Club.ptsPeriod(n).end)+' at 8 AM PHT.</small></div>')+
   (end>0||n>8?buttons(end?btn('ptsOlder-'+Math.max(0,end-8),'Newer','minor light'):'',end+8<n?btn('ptsOlder-'+(end+8),'Older','minor light'):''):'')+'</div>');
}
function pointRows(rows){
 return rows.map((p,i)=>btn('person-'+p.id,'<span class="ptsPlace">'+(i+1)+'</span>'+framed(p)+'<b>'+riderName(p)+'</b><strong>'+pointsLabel(p.points)+'</strong>','ptsRider'+(p.id===profile.code?' ptsSelf':''))).join('')||
  '<div class="pointEmpty"><b>No finishers yet</b><small>Finish a Rank Race solo or with friends to earn PTS.</small></div>';
}
function renderPointRows(node,rows,score,my){
 const content=pointRows(rows);
 if(node._shown!==content){node.innerHTML=content;node._shown=content}
 txt('ptsMyScore',pointsLabel(score));
 txt('ptsMyPos',my?'#'+fmt(my):'Unplaced');
}
function refreshPointBoard(){
 const node=$('ptsRows');
 if(!node||modal!=='ranks'||!node.dataset.end)return;
 if(Number(node.dataset.end)!==Club.ptsPeriod(Club.ptsRound(serverDay)).end){
   boards().catch(e=>notify(e.message));return
 }
 const place=network.top.findIndex(p=>p.id===profile.code)+1;
 const my=place||(total(profile)>0&&+node.dataset.my>100?+node.dataset.my:0);
 renderPointRows(node,network.top,total(profile),my);
}
setInterval(()=>{
 const label=$('ptsClock'),node=$('ptsRows');
 if(modal!=='ranks'||!node?.dataset.end||!label)return;
 const end=+node.dataset.end;
 if(end<=nowTime()&&!busy&&nowTime()-(+node.dataset.retry||0)>5000){
   node.dataset.retry=nowTime();
   if(!polling)pulse();
 }
 label.textContent=pointsClock(end);
},1000);
async function boards(round){
 const done=Number.isInteger(round), id=done?'ptsDetail':'ranks';
 box(id,done?'Round '+(round+1):'PTS leaderboard',(done?'':pointsNav(false))+'<div id="ptsLoad" role="status">Loading standings…</div>');
 const request=$('ptsLoad');
 try{
   const r=await api('board',done?{round}:{});
   if(modal!==id||request!==$('ptsLoad'))return;
   if(r.now)timeOffset=r.now-Date.now();
   serverDay=r.day;
   if(!done)network.top=r.rows;
   request.outerHTML='<section class="ptsPage">'+roundStamp(r,done)+
     '<div class="ptMe"><span>Your place <b id="ptsMyPos"></b></span><span>Your score <b id="ptsMyScore"></b></span></div>'+
     '<div class="ptsLegend"><b>Standings</b><span>'+fmt(r.count)+' rider'+(r.count===1?'':'s')+(r.count>100?' · Top 100 shown':'')+'</span></div>'+
     '<div id="ptsRows"></div>'+(done?'':'<p class="pointsHow"><b>Rank Race · All four worlds</b>Finish solo or with friends. Places 1–5 earn 5, 4, 3, 2 and 1 PTS. Each Out costs 2 PTS, down to zero. This board resets every 15 days.</p>'+btn('play','Play','main'))+'</section>';
   const node=$('ptsRows');
   if(!done){node.dataset.end=r.end;node.dataset.my=r.my}
   renderPointRows(node,r.rows,r.score,r.my);
 }catch(e){
   if(request===$('ptsLoad'))request.innerHTML='<p>Could not load standings.</p>'+btn(done?'ptsAt-'+round:'ranks','Try again');
 }
}
