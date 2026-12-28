// Shop parcels are bought for the recipient. The sender keeps their own items.
const parcelActions=new Set('giftShop giftTo giftReview giftCommit unwrap parcelInbox dailyStop squadTable squadDetail squadApply squadCancel approveJoin declineJoin'.split(' '));
let parcel=null,standingsView=null;
function shopFunds(){
 return '<b class="shopFunds"><span>Lv. '+Club.level(profile)+'</span>'+drop(profile.cash)+gems(profile.diamonds)+'</b>';
}
function giftLink(sku){
 const gift=Club.giftOffer(sku,profile,nowTime());
 return !gift||!onSite?'':btn('giftShop-'+sku,icon('daily')+' Gift','give');
}
function giftCost(v,qty=v.price){
 return v.coin==='cash'?drop(qty):gems(qty);
}
function giftVisual(sku,coin){
 if(coin)return lootArt(coin);
 const [k,i]=sku.split('-');
 if(k==='kit'&&Core.gear[+i])return thumb(+i);
 if(k==='move'&&Club.moveDefs[+i])return styleMark(Club.moveDefs[+i]);
 return icon(k==='revives'?'heart':k==='squadCards'?'shieldTeam':'riders');
}
function giftFriends(){
 const {offer,sku}=parcel;
 const friends=(network?.friends||[]).filter(f=>!network.ignored?.includes(f.id));
 const ok=profile[offer.coin]>=offer.price;
 box('giftFriends','Send a gift','<section class="parcelOffer"><div class="parcelStamp">'+giftVisual(sku,offer.transfer&&offer.coin)+'</div><div><small>'+(offer.transfer?'From your balance':'Buy for a friend')+'</small><h3>'+safeText(offer.name)+'</h3>'+giftCost(offer)+'</div></section>'+
  (ok?'<h3>Choose a friend</h3>'+(friends.length?'<input type="search" id="giftSearch" aria-label="Search friends" placeholder="Search your friends"><div id="giftRoster"></div>':'<p>Add a friend first. Only accepted friends can receive gifts.</p>'+btn('riders','Add friends','main')):
  '<p>You need '+(offer.coin==='cash'?'more Drops':'more Diamonds')+' for this gift.</p>'+btn('packs-'+Number(offer.coin==='diamonds'),'Currency store','main')));
 const search=$('giftSearch');
 if(!search)return;
 search.oninput=()=>{
   const list=friends.filter(f=>f.name.toLowerCase().includes(search.value.trim().toLowerCase()));
   html('giftRoster',list.map(f=>btn('giftTo-'+f.id,framed(f)+'<span>'+riderName(f)+'<small>'+safeText(f.id)+'</small></span>'+icon('chev'),'parcelFriend')).join('')||'<p>No matching friends.</p>');
 };
 search.oninput();
}
function giftReview(){
 const {offer,sku,friend}=parcel;
 const note=$('giftNote').value.trim();
 parcel.note=note?Club.filter(note):'';
 parcel.nonce=crypto.randomUUID();
 box('giftReview','Confirm gift','<section class="parcelConfirm"><div class="parcelStamp">'+giftVisual(sku,offer.transfer&&offer.coin)+'</div>'+
   '<h3>'+safeText(offer.name)+'</h3><small>Deliver to</small><strong>'+safeText(friend.name)+'</strong><small>'+safeText(friend.id)+'</small>'+
   (parcel.note?'<blockquote>'+safeText(parcel.note)+'</blockquote>':'')+
   '<div>From your balance <b>− '+giftCost(offer)+'</b></div><div>Remaining '+giftCost(offer,profile[offer.coin]-offer.price)+'</div>'+
   '<p>This gift goes to your friend’s Inbox. You can’t undo a delivery.</p>'+
   buttons(btn('backHome','Cancel','minor light'),btn('giftCommit','Send gift','main'))+'</section>');
}
async function postParcel(){
 if(!parcel?.nonce||modal!=='giftReview')return;
 busy=true;
 const {friend,sku,note,nonce}=parcel;
 const r=await api('mailFriend',{to:friend.id,sku,note,nonce,confirm:true});
 accept(r);
 parcel=null;
 while(['giftReview','giftFriends','giftNote'].includes(modal))goBack();
 if(modal==='styles')showBag(bagIndex,true,styleId);
 if(modal==='packs')packages(Number(sku.startsWith('pack-')&&Club.packs[+sku.slice(5)].currency==='diamonds'));
 if(modal==='special')openSpecial();
 notify('Delivered to '+friend.name+'’s Inbox');ding();
}
function wrappedGift(m){
 box('surprise','Special delivery','<div class="parcelWrap'+(prefs.reduce?' still':'')+'">'+
   '<button data-a="unwrap" class="sealed"><span class="env"><i></i><em>'+icon('daily')+'</em></span><b>'+safeText(m.title)+'</b><span>Tap to unwrap</span></button>'+
   '<div hidden class="unsealed '+(m.body?'hasNote':'')+'"><div class="presentCard"><div class="presentArt">'+giftVisual(m.sku,m.currency)+'</div>'+
   '<h2>'+safeText(m.item||(fmt(m.amount)+(m.currency==='cash'?' Drops':' Diamonds')))+'</h2></div>'+
   '<div class="presentText"><b>'+safeText(m.title)+'</b>'+(m.body?'<blockquote>'+safeText(m.body)+'</blockquote>':'')+'</div>'+
   btn('parcelInbox','Claim in Inbox','main')+'</div></div>');
}
function unwrap(){
 const root=document.querySelector('.parcelWrap');
 if(!root||root.classList.contains('opening'))return;
 root.classList.add('opening');ding();
 setTimeout(()=>{
   if(!root.isConnected)return;
   root.querySelector('button').hidden=true;
   root.querySelector('.unsealed').hidden=false;
   root.querySelector('.unsealed button').focus({preventScroll:true});
   tone(1050,.31,'sine',.065);
 },prefs.reduce?0:630);
}
function claimReady(site){return !profile.reward.includes('stop:'+site)}
function dailyCard(site){
 const ready=claimReady(site);
 return '<div class="stopCard" data-daily="'+site+'"><div>'+icon('daily')+'<span><b>Daily gift</b><small>Resets at 00:00 UTC</small></span></div>'+
  (ready?btn('dailyStop-'+site,'Claim '+drop(50),'main dot'):'<b>✓ Claimed</b>')+'</div>';
}
async function parcelAction(k,i,act){
 switch(k){
 case 'giftShop':{
  const sku=act.slice(9),offer=Club.giftOffer(sku,profile,nowTime());
  if(!offer)throw Error('Offer no longer available.');
  parcel={sku,offer};return giftFriends();
 }
 case 'giftTo':{
  const f=network.friends.find(v=>v.id===i);
  if(!f)throw Error('Refresh your friends list.');
  parcel.friend=f;
  return box('giftNote','Personalize gift','<div class="parcelConfirm">'+framed(f)+'<h3>'+riderName(f)+'</h3><p>'+safeText(parcel.offer.name)+'</p>'+
    '<label for="giftNote">Surprise message · optional</label><input id="giftNote" placeholder="A little something for you!" maxlength="100"><small>Up to 100 characters. No links or contact details.</small>'+
    btn('giftReview','Review gift','main')+'</div>');
 }
 case 'giftReview':return giftReview();
 case 'giftCommit':return postParcel();
 case 'unwrap':return unwrap();
 case 'parcelInbox':dismiss(true);return openMail();
 case 'dailyStop':{
  busy=true;accept(await api('dailyStop',{site:i}));
  if(i==='vault')packages(1);else if(i==='boxes')eventsPage();else winter();
  takeGift('+50 Drops',lootArt('cash'),'Daily gift');return;
 }
 default:return standingsAction(k,i);
 }
}

function joinRequests(g){
 if(!g.requests?.length)return '';
 return '<section class="pendingTeam"><h3>Join requests · '+g.requests.length+'</h3>'+
 (g.closed?'<small>Recruitment is closed. Reopen it to approve requests.</small>':'')+
 g.requests.map(v=>'<div class="entryRow">'+btn('person-'+v.id,framed(v),'chatPortrait')+'<b>'+riderName(v)+'</b>'+
 (g.closed?'':btn('approveJoin-'+v.id,'Accept'))+btn('declineJoin-'+v.id,'Decline','minor light')+'</div>').join('')+'</section>';
}
function squadHero(s,index){
 return '<div class="squadPlace clubCard pos'+(index+1)+'" style="'+squadColors(s.emblem)+'"><span>#'+(index+1)+'</span>'+squadBadge(s.tag,s.emblem)+'<div><strong>'+safeText(s.tag)+'</strong><small>'+s.riders.length+' rider'+(s.riders.length===1?'':'s')+' · '+(s.closed?'Invite only':s.approval?'By request':'Open')+'</small></div><b>'+fmt(s.score)+' pts</b></div>';
}
async function squadStandings(tag){
 const before=modal;
 const data=await api('squadTable');
 if(modal!==before)return;
 standingsView=data;
 const intro='<div class="teamSeason"><b>'+seasonName(data.cycle)+' · Squad standings</b>'+seasonRemaining(data.day)+'</div>';
 const list=data.rows.map((s,index)=>btn('squadDetail-'+s.tag,squadHero(s,index),'teamStanding'+(data.squad===s.tag?' teamMine':''))).join('');
 box('squadTable','Squad standings',intro+'<small>Ranked points of current members this season. Ties are sorted by squad tag.</small>'+
   (list||'<p>No squads yet. Create one and set the pace.</p>')+btn('squads',data.squad?'My squad':'Join or create a squad','minor'));
 if(tag)teamDetail(tag);
}
function teamDetail(tag){
 const {rows,squad}=standingsView,index=rows.findIndex(t=>t.tag===tag),s=rows[index];
 if(!s)throw Error('Refresh the standings.');
 const control=squad===tag?btn('squads','My squad','main'):squad?'<small>You already belong to a squad.</small>':
   s.invited?btn('yesTeam-'+tag,'Accept invitation','main'):s.requested?btn('squadCancel-'+tag,'Cancel request','minor light'):
   s.closed?'<small>Invitations only</small>':btn('squadApply-'+tag,'Request to join','main');
 box('squadDetail','Squad · '+safeText(s.tag),squadHero(s,index)+control+'<h3>Season points</h3>'+
  s.riders.map(v=>btn('person-'+v.id,framed(v)+'<span>'+riderName(v)+'<small>'+(v.leader?'Leader':v.admin?'Admin':'Member')+' · '+Club.ladder(v.rp).title+'</small></span><b>'+fmt(v.points)+' pts</b>','parcelFriend')).join(''));
}
async function standingsAction(k,i){
 if(k==='squadTable')return squadStandings();
 if(k==='squadDetail')return teamDetail(i);
 busy=true;
 if(k==='approveJoin'||k==='declineJoin'){
   accept(await api('squadDecision',{tag:teamData.group.tag,to:i,approve:k==='approveJoin'}));
   await squads();return notify(k==='approveJoin'?'Rider added':'Request declined');
 }
 accept(await api(k,{tag:i}));
 if(modal==='squadDetail'){
  standingsView.rows.find(t=>t.tag===i).requested=k==='squadApply';
  teamDetail(i);
 }else await squads($('teamQuery')?.value||'');
 notify(k==='squadApply'?'Join request sent':'Request canceled');
}
function roomBanner(r,title,count){
 const host=r.seats[0]||r.roster.find(v=>!v.bot)||{name:'Host',rp:0},tier=Club.division(host.rp||0),color=Club.divisions[tier][2];
 for(const panel of [$('overlay'),$('lobbyDock')]){
   panel.style.setProperty('--hostTint',color);
   panel.dataset.tier=tier;
 }
 return '<div class="roomBanner rankBand band'+tier+'" style="--rankInk:'+color+'">'+rankSparkles(tier)+crest(tier)+'<div><strong>'+title+'</strong><small>'+riderName(host)+' · '+Club.ladder(host.rp).title+' host</small></div><b>'+count+'</b></div>';
}
