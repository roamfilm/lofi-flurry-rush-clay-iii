async function openUsdCheckout(token){
  const pack=chosenPack, method=document.querySelector('#content [data-a="coin-'+token+'"]');
  const cents=Club.packs[pack].cents;
  busy=true;
  method?.setAttribute('aria-busy','true');
  try{
    const order=await api('openTransfer',{token,pack,cents,adult:true,...(isPeso(token)?{centavos:cents*Club.gcash.rate}:{})});
    if(modal!=='purchase'||!method?.isConnected||pack!==chosenPack)return;
    if(order.token!==token||order.pack!==pack||order.cents!==cents||(isPeso(token)&&order.amount!==Club.pesoPrice(cents)))throw Error('Reopen the pack to check the current price.');
    coinView(token,order);
  }finally{method?.removeAttribute('aria-busy')}
}
function updateDeals(){
 if(modal!=='packs')return;
 for(const el of document.querySelectorAll('#content .dealClock')){
   const n=Math.ceil((+el.dataset.end-nowTime())/1000);
   if(n<=0){packages(Number(!!document.querySelector('[data-a="packs-1"].tab.on')));return}
   el.textContent=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')+' left';
 }
}
setInterval(()=>{if(!document.hidden&&modal==='packs')updateDeals()},1000);

function newKit(){
 const ids=profile.owned.filter(i=>!profile.viewedKit?.includes(i));
 if(Club.trailClaimed(profile,0)&&!profile.viewedMerry&&!ids.includes(70))ids.push(70);
 return ids;
}
function hasNewStyle(){return !!(newKit().length||Club.fresh(profile).length)}
function shopNav(key){
 return buttons(...[['gear','Style'],['moves','Moves'],['special','Special']].map(([k,label])=>btn('shopView-'+k,label,'tab '+(key===k?'on':''))));
}
let specialOrder;
const specialCatalog=()=>[
 ['card','Name Card',Club.cardCost,profile.cards,'Change your username once in Customize profile.','riders'],
 ['revive','Revive pass',25,profile.revives||0,'Return at your crash point with one heart.','heart'],
 ['squad','Squad Rename Card',569,profile.squadCards||0,'Squad leaders can change their tag once in Leader settings.','shieldTeam']
];
function openSpecial(){
 box('special','Shop','<div class="shopbar">'+shopNav('special')+shopFunds()+'</div>'+'<div class="specialRow">'+
 specialCatalog().map(([sku,title,cost,count,desc,iconId])=>'<section class="specialItem '+sku+'"><div class="specialArt">'+icon(iconId)+'</div><h3>'+title+'</h3><small>'+count+' owned</small><p>'+desc+'</p>'+(sku==='revive'?'':changeTimer(sku))+'<div class="shopActions">'+btn('specialAsk-'+sku,'Buy · '+gems(cost),'main')+giftLink(({card:'cards',revive:'revives',squad:'squadCards'})[sku])+'</div></section>').join('')+'</div>');
}
let emblemDraft=0;
const marks=['Shield','Bolt','Peak','Crown','Wolf','Star','Wings','Shard','Water','Flame','Wave','Frost'];
const palettes=[['#83faff','#0879c8'],['#ffe374','#cd570c'],['#b2ffa3','#00816d'],['#ffe2ff','#9e43d1'],['#ffd1d7','#d31649'],['#e4f0ff','#4368da']];
// Keep all 48 legacy IDs unchanged. Four extra marks and 18 card backgrounds.
function decodeEmblem(n){
 if(n<48)return [n%8,Math.floor(n/8),0];
 const x=n-48;return [x%12,Math.floor(x/12)%6,Math.floor(x/72)];
}
function encodeEmblem([mark,col,bg]){return !bg&&mark<8?col*8+mark:48+mark+col*12+bg*72}
function emblemPicker(n){emblemDraft=n;return '<section id="emblemPick">'+pickerBody()+'</section>'}
function assistantPage(){
 if(!agentMode&&!reviewOwner)throw Error('Staff only.');
 box('virtual','Virtual Assistant','<div class="vaLead">'+icon('headset')+'<div><strong>Player care</strong><small>Private staff workspace</small></div></div><div class="vaGrid">'+
 btn('deskQueue-help',icon('chat')+'<span>Live support chat<small>Player questions and screenshots</small></span>'+icon('chev'),'vaCard')+
 btn('deskQueue-pay',icon('drop')+'<span>Payments<small>Verify a transfer and deliver a pack</small></span>'+icon('chev'),'vaCard')+
 (reviewOwner?btn('composeNews',icon('inbox')+'<span>Announcements<small>Write to all current riders</small></span>'+icon('chev'),'vaCard')+
 '<a class="vaCard" href="/owner?panel=credits">'+icon('daily')+'<span>Send a gift<small>Send currency or items to a rider</small></span>'+icon('chev')+'</a><a class="vaCard" href="/owner?panel=codes">'+icon('daily')+'<span>Redeem codes<small>Set rewards, limits and expiry dates</small></span>'+icon('chev')+'</a>':'')+'</div>');
 syncDeskDots();
}
let playerMail=[],mailPage=0,newsDraft;
async function previewLoginGift(id){
 const rider=key;
 if(mode!=='home'||modal||busy||!$('reveal').hidden)return;
 const {post}=await api('mailLogin',{id});
 if(!post||post.id!==id||post.claimed||post.purchase||key!==rider||mode!=='home'||modal||busy||!$('reveal').hidden)return;
 playerMail=[post];
 if(post.surprise)wrappedGift(post);else showPost(post);
}
async function openMail(before=0){
 const from=modal;
 const r=await api('mailList',before?{before}:{});
 if(modal!==from)return;
 mailPage=before;playerMail=r.rows;accept({pendingMail:r.pendingMail});
 box('inbox','Inbox','<small>Orders, gifts and announcements</small><div class="mailActions">'+btn('mailReadAll','Mark as read','minor light')+btn('mailClaimAll','Claim all','main')+btn('mailDeleteAsk','Delete all','minor removeMail')+'</div><div class="vaGrid">'+(r.rows.map(m=>{
   const award=(m.amount||m.item)&&!m.claimed;
   return btn('messageView-'+m.id,icon(m.amount||m.item?'daily':'inbox')+'<span>'+safeText(m.title)+'<small>'+dateOf(m.sent)+(m.amount||m.item?(award?(m.redeemed?' · Claim reward':m.purchase?' · Claim pack':' · Claim gift'):' · Claimed'):' · News')+'</small></span>'+icon('chev'),'vaCard '+(!m.opened||award?'dot':''))
 }).join('')||'<div class="emptyPost">'+icon('inbox')+'<h3>All caught up</h3><p>New orders, gifts and announcements will appear here.</p></div>')+'</div>'+
 buttons((before?btn('inbox','Newest','minor light'):''),(r.more?btn('olderMail-'+r.rows.at(-1).id,'Older messages','minor') :'')));
}
function mailArt(m){
 if(m.surprise)return giftVisual(m.sku,m.currency);
 const [kind,s]=m.sku.split('-'),id=Number(s);
 if(kind==='kit'&&Core.gear[id])return thumb(id);
 if(kind==='portrait')return face(id);
 if(kind==='border'&&Club.borders[id])return framed({avatar:profile.avatar,border:id});
 if(m.sku==='cards')return lootArt('card');
 if(m.redeemed&&['diamonds','cash'].includes(m.sku))return lootArt(m.sku);
 return icon('daily');
}
function showPost(m){
 if(m.patchNotes){
   const notes=m.body.split('\n\n').map(section=>{
     const [heading,...lines]=section.split('\n');
     return '<section><h4>'+safeText(heading)+'</h4><p>'+safeText(lines.join(' '))+'</p></section>';
   }).join('');
   return box('post','Announcement','<div class="releaseNews"><div class="releaseTitle"><small>FLURRY RUSH &nbsp; / &nbsp; '+dateOf(m.sent)+'</small><h3>'+safeText(m.title)+'</h3></div>'+notes+'</div>');
 }
 box('post',m.redeemed?'Code reward':m.purchase?'Store order':m.amount||m.item?'Gift':'Announcement','<section class="postBody"><small>FLURRY RUSH &nbsp; / &nbsp; '+dateOf(m.sent)+'</small><h3>'+safeText(m.title)+'</h3><p>'+safeText(m.body)+'</p>'+
 (m.amount||m.item?(m.item?'<div class="giftItemIcon">'+mailArt(m)+'</div>'+(m.surprise?'<h3>'+safeText(m.item)+'</h3>':''):'<div class="specialArt">'+lootArt(m.currency)+'</div><h3>'+fmt(m.amount)+(m.currency==='cash'?' Drops':' Diamonds')+'</h3>')+(m.claimed?'<small>✓ Claimed</small>':btn('giftClaim-'+m.id,m.redeemed?'Claim reward':m.purchase?'Claim pack':'Claim gift','main')):'')+'</section>');
}
const plusActions=new Set('copyNumber refreshOrders virtual special shopView rimAsk rimBuy specialAsk quantity buySpecial frameInfo logoMark logoTint logoBg inbox messageView giftClaim mailClaimAll mailReadAll mailDeleteAsk mailDeleteAll olderMail composeNews reviewNews sendNews'.split(' '));
async function moreAction(k,i){
 if(k==='refreshOrders')return loadOngoing();
 if(k==='copyNumber'&&/^\d+$/.test(i)){
   try{await navigator.clipboard.writeText('#'+i);notify('Player ID copied')}
   catch{const el=document.querySelector('.riderNumber');if(el){const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)}notify('Player ID #'+i)}
   return;
 }
 if(k==='virtual')return assistantPage();
 if(k==='shopView'){
    if(['shop','special','styles'].includes(modal))modal='';
    if(i==='gear')return shop();
    if(i==='moves')return showBag(3,true);
    return openSpecial()
 }
 if(k==='special')return openSpecial();
 if(k==='rimAsk'||k==='rimBuy'){
   const id=Number(i),rim=Club.borders[id];
   if(!rim?.[3])return;
   const owned=Club.hasBorder(profile,id);
   if(k==='rimAsk'&&!owned){
     const enough=profile.diamonds>=rim[3];
     return box('rimReview','Review purchase','<section class="postBody"><div class="giftItemIcon">'+framed({...profile,border:id})+'</div><h3>'+rim[0]+'</h3><p>Border · '+gems(rim[3])+'</p><small>Available · '+gems(profile.diamonds)+'</small>'+
       (enough?btn('rimBuy-'+id,'Buy & equip','main'):btn('packs-1','Get Diamonds','main'))+'</section>');
   }
   if(!owned&&(modal!=='rimReview'||k!=='rimBuy'))return;
   busy=true;
   accept(await api('buyRim',{item:id,purchase:true}));
   if(modal==='rimReview')goBack();
   openSpecial();return notify(rim[0]+' equipped');
 }
 if(k==='specialAsk'){
   const [sku,name,cost]=specialCatalog().find(r=>r[0]===i);
   specialOrder={sku,turn:profile.specialBuy||0,count:1};
   box('specialReview','Review purchase','<div class="postBody"><h3>'+name+'</h3><p>'+gems(cost)+' each</p><div class="quantity">'+
     btn('quantity-down','−','minor light')+'<input id="units" type="number" inputmode="numeric" min="1" max="50" step="1" aria-label="Quantity" value="1">'+btn('quantity-up','+','minor light')+
     '</div><small>1–50 per purchase</small><h3 id="orderCost"></h3><small>Available · '+gems(profile.diamonds)+'</small></div><div id="confirmUnits"></div>');
   const input=$('units');
   input.oninput=()=>quantityView(input.valueAsNumber);
   input.onchange=()=>{if(!specialOrder?.count){input.value=Core.clamp(Math.floor(input.valueAsNumber||1),1,50);quantityView(+input.value)}};
   return quantityView(1);
 }
 if(k==='quantity'&&modal==='specialReview'){
   const el=$('units');el.value=Core.clamp((+el.value||1)+(i==='up'?1:-1),1,50);return quantityView(+el.value)
 }
 if(k==='buySpecial'){
   if(modal!=='specialReview'||!specialOrder)return;
   if(!specialOrder.count||specialOrder.count!==$('units').valueAsNumber)return;
   const quantity=specialOrder.count;
   busy=true;
   const [sku,name,,,,ic]=specialCatalog().find(r=>r[0]===specialOrder.sku);
   accept(await api('buySpecial',specialOrder));specialOrder=null;goBack();openSpecial();
   return takeGift(quantity+' × '+name,icon(ic),'Purchase complete')
 }
 if(k==='frameInfo')return box('frameInfo','Peppermint Aurora','<div class="postBody"><i class="rim mintRing"></i><h3>Christmas border</h3><p>'+(profile.peppermint?'Owned · Open Customize profile to equip it.':'Find this exclusive border inside Christmas boxes.')+'</p>'+btn('backHome','Back to event')+'</div>');
 if(k==='logoMark'||k==='logoTint'||k==='logoBg'){
   const parts=decodeEmblem(emblemDraft);parts[{logoMark:0,logoTint:1,logoBg:2}[k]]=Number(i);emblemDraft=encodeEmblem(parts);
   const active=document.activeElement?.dataset.a,top=$('content').scrollTop;
   html('emblemPick',pickerBody());
   const hero=document.querySelector('.teamHero');
   if(hero){
     hero.style.cssText=squadColors(emblemDraft);
     hero.querySelector('.squadMark').outerHTML=badgeArt(emblemDraft);
   }
   $('content').scrollTop=top;
   if(active)$('emblemPick').querySelector('[data-a="'+active+'"]')?.focus({preventScroll:true});
   return
 }
 busy=true;
 if(k==='inbox'||k==='olderMail')return await openMail(+i||0);
 if(k==='mailDeleteAsk')return box('removeMail','Delete all?','<div class="postBody"><p>This removes announcements and claimed messages from your Inbox. Unclaimed gifts and purchases stay here.</p></div>'+buttons(btn('backHome','Cancel','minor light'),btn('mailDeleteAll','Delete all','main')));
 if(k==='mailReadAll'||k==='mailDeleteAll'){
   await api(k,k==='mailDeleteAll'?{confirm:true}:{});
   if(k==='mailDeleteAll'){mailPage=0;goBack()}else await openMail();
   return notify(k==='mailReadAll'?'All messages marked as read':'Inbox cleared · Unclaimed gifts kept');
 }
 if(k==='mailClaimAll'){
   let count=0,r;
   do{r=await api(k,{});accept(r);count+=r.count}while(r.more);
   await openMail();
   return count?takeGift(count+(count===1?' gift claimed':' gifts claimed'),icon('daily'),'CONGRATULATIONS'):notify('No gifts waiting to be claimed');
 }
 if(k==='messageView'){
   const m=playerMail.find(m=>m.id===+i);
   if(!m.opened){accept(await api('mailRead',{id:m.id}));m.opened=Date.now()}
   return showPost(m)
 }
 if(k==='giftClaim'){
   const m=playerMail.find(m=>m.id===+i);
   const result=await api('mailClaim',{id:m.id});accept(result);m.claimed=Date.now();showPost(m);
   if(!result.repeat&&m.item)return takeGift(m.redeemed?(m.item.length<50?m.item:'Code reward claimed'):m.surprise?m.item:m.title,mailArt(m),'CONGRATULATIONS');
   if(!result.repeat)return takeGift('+'+fmt(m.amount)+(m.currency==='cash'?' Drops':' Diamonds'),lootArt(m.currency),'CONGRATULATIONS');
   return notify('Already claimed')
 }
 if(!reviewOwner)throw Error('Owner only.');
 if(k==='composeNews')return box('editorNews','Announcement','<label>Title<input id="newsTitle" maxlength="64"></label><label>Message<textarea rows="6" maxlength="1000" id="newsBody"></textarea></label>'+btn('reviewNews','Preview announcement','main'));
 if(k==='reviewNews'){
   const title=$('newsTitle').value.trim(),body=$('newsBody').value.trim();
   if(!title||!body||/[<>]/.test(title+body))throw Error('Enter a title and message without markup.');
   if(newsDraft?.title!==title||newsDraft?.body!==body)newsDraft={title,body,confirm:true,ref:crypto.randomUUID()};
   return box('sendNews','Send to all players?','<div class="postBody"><h3>'+safeText(title)+'</h3><p>'+safeText(body)+'</p><small>Every registered rider will receive this message in their Inbox.</small></div>'+buttons(btn('backHome','Edit'),btn('sendNews','Send to all','main')));
 }
 if(k==='sendNews'&&modal==='sendNews'&&newsDraft){
   await api('mailNews',newsDraft);newsDraft=null;goBack();goBack();notify('Announcement sent to all riders.')
 }
}

const appDisplay=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
function appView(){
 return !!navigator.standalone||appDisplay.matches||(!fullViewActive()&&matchMedia('(display-mode: fullscreen)').matches);
}
function syncAppDisplay(){document.documentElement.classList.toggle('installedRush',appView())}
syncAppDisplay();
appDisplay.addEventListener?.('change',syncAppDisplay);
addEventListener('pageshow',syncAppDisplay);
addEventListener('appinstalled',syncAppDisplay);
function fullViewActive(){
 return !!(document.fullscreenElement||document.webkitFullscreenElement);
}
function fullViewUI(){
 syncAppDisplay();
 const el=$('fullHome'),on=fullViewActive();
 el.setAttribute('aria-pressed',String(on));
 el.setAttribute('aria-label',on?'Exit full view':'Full view');
 el.querySelector('span').textContent=on?'Exit':'Full view';
 el.querySelector('path').setAttribute('d',on?'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6');
 const pauseLabel=document.querySelector('.fullOption');
 if(pauseLabel)pauseLabel.textContent=on?'Exit full view':'Full view';
 requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
}
async function toggleFullView(){
 if(!fullViewActive())rotationTip(true);
 try{
  const root=document.documentElement;
  if(fullViewActive())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else if(appView()){notify('Already in app view');return}
  else if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
  else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen();
  else throw Error('unavailable');
  fullViewUI();
 }catch{
   notify(/iPhone|iPad|iPod/.test(navigator.userAgent)?'For full view, use Safari → Share → Add to Home Screen. Open the saved app.':'Open the game in your browser and try Full view or Add to Home Screen.',6);
 }
}
for(const evt of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(evt,fullViewUI);
