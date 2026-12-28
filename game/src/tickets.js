let deskAlerts=[];
function syncDeskDots(){
 const authorized=agentMode||reviewOwner;
 syncRushAlert();
 $('assistantHome').classList.toggle('dot',authorized&&deskAlerts.length>0);
 for(const kind of ['help','pay']){
  for(const el of document.querySelectorAll('[data-a="deskQueue-'+kind+'"]'))el.classList.toggle('dot',authorized&&deskAlerts.includes(kind));
 }
}
let agentMode=false,assignTarget=null,ticketReview=null;
const deskActions=new Set('support bugReport paymentThread deskQueue ticketNew ticketSubmit ticketPick ticketMsg ticketClose ticketDelete ticketErase ticketReopen ticketFind ticketPage ticketReview ticketSend ticketOlder staffList staffFind staffGrant staffRemove'.split(' '));
async function initDesk(){
 if(rushAndroid)return;
 const role=await api('ticketRole');agentMode=role.staff;
 const inbox=new URLSearchParams(location.search).get('inbox');
 if(reviewOwner&&inbox==='owners'&&!modal){history.replaceState(null,'',location.pathname);await ownersView()}
 if(agentMode&&['help','pay'].includes(inbox)&&!modal){history.replaceState(null,'',location.pathname);await ticketList(inbox,true)}
}
function deskTabs(v){
 return agentMode||reviewOwner?btn('deskQueue-help','Live support chat',v==='help'?'selected':'')+btn('deskQueue-pay','Payments',v==='pay'?'selected':''):'';
}
function ticketAge(at){
 const min=Math.max(0,Math.floor((nowTime()-at)/60000));
 return min<1?'Just now':min<60?min+'m ago':min<1440?Math.floor(min/60)+'h ago':Math.floor(min/1440)+'d ago'
}
function deskState(){return $('deskRoot')?._ticket||null}
async function ticketList(kind,staff=false,search='',offset=0,poll=false){
 const f={kind,staff,search,offset},root=$('deskRoot');
 const r=await api('ticketList',f);
 if(poll&&(!root?.isConnected||modal!=='desk'||busy||$('ticketNumber')===document.activeElement))return;
 if(!poll){
 box('desk',kind==='pay'?'Payments':'Live Support',(staff?'<div class="talkSwitch">'+deskTabs(kind)+'</div>':'<div class="ticketHero"><b>How can we help?</b><p>Our team usually replies within 1–24 hours. Come back here to check your messages.</p>'+btn('ticketNew','New support request','main')+'</div>')+
 (staff&&r.owner?btn('staffList','Manage staff','minor light'):'')+
 '<div class="caseSearch"><input id="ticketNumber" inputmode="numeric" maxlength="9" placeholder="Ticket number" aria-label="Ticket number">'+btn('ticketFind','Search','minor')+'</div><div id="deskRoot"></div>');
 $('ticketNumber').value=search;
 }
 syncDeskDots();
 const list=$('deskRoot');list._ticket=f;
 list.innerHTML=r.list.slice(0,40).map(t=>btn('ticketPick-'+t.id,'<div><small>#'+t.id+' · '+ticketAge(t.opened)+'</small><b>'+(staff?safeText(t.alias)+' · ':'')+safeText(t.subject)+'</b></div><strong>'+(t.closed?'Closed':t.lastRole==='staff'?'Replied':'Open')+'</strong>','caseRow '+(t.closed?'closed':staff&&t.unseen&&t.lastRole==='rider'?'dot':''))).join('')||'<p>No tickets found.</p>';
 if(offset||r.list.length>40)list.innerHTML+=buttons(offset?btn('ticketPage-'+(offset-40),'Newer'):'',r.list.length>40?btn('ticketPage-'+(offset+40),'Older'):'');
}
function txUrl(token,tx){
 const origin={SUI:'https://suiscan.xyz/mainnet/tx/',SOL:'https://explorer.solana.com/tx/',ETH:'https://etherscan.io/tx/',BTC:'https://mempool.space/tx/'}[token];
 return origin+encodeURIComponent(tx);
}
function gcashProof(tx){
 return !tx?'Waiting for a receipt or the last 5 reference digits.':tx.startsWith('receipt:')?'Receipt attached in chat':'Reference ending in '+safeText(tx);
}
function orderAmount(o){return isPeso(o.token)?safeText(o.amount)+' · GCash':o.cents?money(o.cents)+' USD · '+o.token+' Mainnet':safeText(o.amount)+' '+o.token}
function deliveryAction(o,waiting=false){
 const qty=fmt(o.credit)+(o.currency==='cash'?' Drops':' Diamonds');
 return '<div class="deliveryRow"><span>Send currency<small>'+qty+' · Inbox</small></span>'+
  (waiting?'<button class="minor" disabled>Send</button>':btn('ticketReview','Send','main ticketPayout'))+'</div>';
}
function receiptPanel(t,o){
 if(!o)return '';
 return '<div class="ticketHero"><small>'+safeText(t.alias)+(t.number?' · #'+t.number:'')+' · '+t.code+'</small><b>'+safeText(o.pack)+' · '+o.credit+' '+(o.currency==='cash'?'Drops':'Diamonds')+'</b><b>'+orderAmount(o)+'</b><code>'+o.address+'</code><small>Order opened '+dateOf(o.opened)+'</small>'+
 (isPeso(o.token)?'<p>'+gcashProof(o.tx)+'</p>':o.tx?'<a class="txButton" href="'+txUrl(o.token,o.tx)+'" target="_blank" rel="noopener noreferrer">Check transaction ↗</a><code>'+safeText(o.tx)+'</code>':'<p>Awaiting a transaction ID.</p>')+
 (o.paid?'<strong>Delivered</strong>':t.closed?'':o.self?'<small>Another staff member must review this payment.</small>':o.tx?'':deliveryAction(o,true))+'</div>';
}
function placeOrderSend(t,o){
 const feed=$('caseFeed');
 feed.querySelector('.deliveryRow')?.remove();
 if(!o||o.paid||o.self||!o.tx||t.closed)return;
 // Keep the action beside the current proof. If chat moves on, pin it to the order summary.
 const last=feed.lastElementChild;
 const target=last?.matches('.caseMessage.rider')&&(last.querySelector('code')?.textContent===o.tx||
   (isPeso(o.token)&&o.tx.startsWith('receipt:')&&last.querySelector('img')))?last:$('caseOrder').firstElementChild;
 target?.insertAdjacentHTML('beforeend',deliveryAction(o));
}
function ticketMessages(messages){
 return messages.map(m=>{
 const badge=m.role==='system'?'':chatBadge(m.tier);
 return '<div class="caseMessage '+m.role+(badge?' rankMessage tone'+m.tier:'')+'"><small>'+
 (m.role==='system'?'Flurry Rush':m.role==='staff'?'Support team':'Rider')+' · '+dateOf(m.at)+badge+'</small><div>'+safeText(m.body)+'</div>'+
 (m.tx?'<code>'+safeText(m.tx)+'</code>':'')+(m.image?'<a href="/api/ticketImage?ref='+m.image+'" target="_blank" rel="noopener"><img alt="Attached screenshot" loading="lazy" src="/api/ticketImage?ref='+m.image+'"></a>':'')+'</div>';}).join('');
}
async function openCase(id,staff,poll=false){
 const root=$('deskRoot'),r=await api('ticketRead',{id,staff}),t=r.ticket;
 if(poll&&(!root?.isConnected||modal!=='ticket'||busy))return;
 if(staff&&!poll){
   const check=await api('pulse');
   deskAlerts=check.deskAlerts||[];syncDeskDots();
 }
 const old=root?._ticket;
 if(poll&&old?.ticket?.closed===t.closed){
  if(r.messages.at(-1)?.id===old.lastId)return;
  const feed=$('caseFeed'),atEnd=feed.scrollHeight-feed.clientHeight-feed.scrollTop<64;
  const fresh=r.messages.filter(x=>x.id>old.lastId);
  feed.insertAdjacentHTML('beforeend',ticketMessages(fresh));
  $('caseOrder').innerHTML=receiptPanel(t,r.order);
  placeOrderSend(t,r.order);if(atEnd)feed.scrollTop=feed.scrollHeight;
  Object.assign(old,{order:r.order,lastId:r.messages.at(-1)?.id});return
 }
 const pay=t.kind==='pay',canDelete=staff||!pay;
 box('ticket',(pay?'Payment':'Support')+' #'+id,'<div id="deskRoot"><div class="caseHeading"><b>'+safeText(t.alias)+' · '+safeText(t.subject)+'</b><small>'+ticketAge(t.opened)+'</small></div><div id="caseOrder">'+receiptPanel(t,r.order)+'</div>'+
 '<section id="caseFeed" aria-live="polite">'+(r.messages.length===80?btn('ticketOlder','Load earlier messages','minor light'):'')+ticketMessages(r.messages)+'</section>'+
 (t.closed?'<p>Closed · Your conversation is saved.</p>'+buttons(!pay?btn('ticketReopen','Reopen','minor'):'',canDelete?btn('ticketDelete','Delete conversation','minor light'):''):
 '<div class="caseForm">'+(pay&&!staff?t.gcash?'<input id="paymentTx" type="text" inputmode="numeric" autocomplete="off" aria-label="Last 5 reference digits" placeholder="Last 5 reference digits or attach receipt">':'<input id="paymentTx" placeholder="Transaction link or ID" maxlength="600" aria-label="Transaction link or ID">':'')+
 '<textarea id="caseText" rows="2" maxlength="1300" placeholder="Write a message" aria-label="Message"></textarea><div class="attachment"><label class="minor light" for="caseFile">+ Image</label><input id="caseFile" type="file" hidden accept="image/png,image/webp,image/jpeg"><small id="attached">'+(t.gcash&&!staff?'Receipt screenshot':'Optional · any aspect ratio')+'</small>'+btn('ticketMsg',pay&&staff?'Send message':'Send','minor')+'</div></div>'+
 '<small>Keep passwords, wallet keys and recovery phrases private.</small>'+btn('ticketClose','Close ticket','minor light'))+'</div>');
 $('deskRoot')._ticket={id,staff,ticket:t,order:r.order,lastId:r.messages.at(-1)?.id,before:r.messages[0]?.id};
 placeOrderSend(t,r.order);
 const feed=$('caseFeed');feed.scrollTop=feed.scrollHeight;
 if($('caseFile'))$('caseFile').onchange=e=>txt('attached',e.target.files[0]?.name||'Choose an image');
 const del=document.querySelector('[data-a=ticketDelete]');
 if(del){let hold;del.onpointerdown=()=>hold=setTimeout(()=>{if(del.isConnected)action('ticketDelete')},750);del.onpointercancel=del.onpointerup=()=>clearTimeout(hold)}
}
async function refreshDesk(){
 if(document.hidden||busy)return;
 const st=deskState();if(!st)return;
 if(modal==='desk')return ticketList(st.kind,st.staff,st.search,st.offset,true);
 if(modal==='ticket')return openCase(st.id,st.staff,true);
}
async function attachJPEG(f){
 if(!f)return;
 if(f.size>18000000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Choose a JPG, PNG or WebP under 18 MB.');
 const img=await createImageBitmap(f),c=document.createElement('canvas'),k=Math.min(1,1920/Math.max(img.width,img.height));
 c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);img.close();
 for(const quality of [.86,.68,.48,.32]){const s=c.toDataURL('image/jpeg',quality);if(s.length<1599000)return s}
 throw Error('Please choose a smaller image.');
}
async function staffPanel(){
 const r=await api('ticketTeam');
 box('staffList','Manage staff','<h3>Ticket administrators</h3><p>Admins can read all tickets and deliver verified orders. Only owners can manage staff and send gifts.</p>'+
 r.team.map(x=>btn('staffRemove-'+x.code,'Remove '+safeText(x.alias)+' · '+x.code,'minor light')).join('')+
 '<input id="staffCode" maxlength="14" placeholder="Exact player code">'+btn('staffFind','Find rider','minor'));
}
async function deskAction(k,i){
 busy=true;const state=deskState();
 if(k==='support')return ticketList('help');
 if(k==='bugReport')return bugForm();
 if(k==='deskQueue')return ticketList(i,true);
 if(k==='ticketFind')return ticketList(state.kind,state.staff,$('ticketNumber').value.trim());
 if(k==='ticketPage')return ticketList(state.kind,state.staff,state.search,+i);
 if(k==='ticketPick')return openCase(+i,state.staff);
 if(k==='ticketNew')return box('newCase','New request','<label>Subject<input id="caseSubject" maxlength="65" placeholder="What do you need help with?"></label><textarea id="caseBody" maxlength="1300" rows="4" placeholder="Tell us what happened"></textarea><p>Replies usually take 1–24 hours. You can attach a picture in the conversation.</p>'+btn('ticketSubmit','Open ticket','main'));
 if(k==='ticketSubmit'||k==='paymentThread'){
   const bug=k==='ticketSubmit'&&$('caseSubject')?.dataset.bug==='true';
   if(bug&&!$('caseBody').value.trim()){notify('Tell us what happened first.');$('caseBody').focus();return}
   const r=await api('ticketOpen',k==='ticketSubmit'?{kind:'help',subject:(bug?'Bug · ':'')+$('caseSubject').value,text:$('caseBody').value}:{kind:'pay',ref:tokenOrder.ref});
   if(k==='ticketSubmit')modal='';
   else tokenOrder.ticket=r.id;
   return openCase(r.id,false)
 }
 if(k==='ticketMsg'){
   let tx=$('paymentTx')?.value.trim();
   const file=$('caseFile').files[0];
   if(state.ticket.gcash&&tx&&!/^\d{5}$/.test(tx)){
     if(file)tx='';
     else throw Error('Enter just the last 5 reference digits, including any leading zeros.');
   }
   const image=await attachJPEG(file);
   await api('ticketPost',{id:state.id,staff:state.staff,text:$('caseText').value,image,tx});
   return openCase(state.id,state.staff)
 }
 if(k==='ticketOlder'){
   const r=await api('ticketRead',{id:state.id,staff:state.staff,before:state.before});
   const feed=$('caseFeed'),first=feed.querySelector('button'),oldHeight=feed.scrollHeight;
   first.insertAdjacentHTML('afterend',ticketMessages(r.messages));if(r.messages.length<80)first.remove();
   state.before=r.messages[0]?.id;feed.scrollTop+=feed.scrollHeight-oldHeight;return
 }
 if(k==='ticketClose'||k==='ticketReopen'){
   await api(k,{id:state.id,staff:state.staff});return openCase(state.id,state.staff);
 }
 if(k==='ticketDelete'){
   if($('deskRoot').querySelector('[data-a=ticketErase]'))return;
   $('deskRoot').insertAdjacentHTML('beforeend','<div class="ticketHero"><p>Delete this closed conversation and its attachments for everyone? This cannot be undone.</p>'+btn('ticketErase','Confirm deletion','minor')+btn('ticketPick-'+state.id,'Keep history','minor light')+'</div>');
   $('deskRoot').lastChild.scrollIntoView({block:'nearest'});return;
 }
 if(k==='ticketErase'){
   await api('ticketDelete',{id:state.id,staff:state.staff,confirm:state.id});
   if(modalHistory.at(-1)?.id==='desk')modalHistory.pop();modal='';return ticketList(state.ticket.kind,state.staff)
 }
 if(k==='ticketReview'){
   if(!state?.staff||!state.order?.tx||state.order.self||state.ticket.closed||state.order.paid)throw Error('Review an open payment with a transaction first.');
   ticketReview=state;const o=state.order;
   return box('orderReview','Confirm delivery','<div class="ticketHero"><small>Payment #'+state.id+' · '+safeText(o.pack||'Store order')+'</small><b>'+safeText(state.ticket.alias)+(state.ticket.number?' · #'+state.ticket.number:'')+' · '+state.ticket.code+'</b><b>'+fmt(o.credit)+' '+(o.currency==='cash'?'Drops':'Diamonds')+' for '+orderAmount(o)+'</b><code>'+o.address+'</code></div>'+
    (isPeso(o.token)?
    '<div class="ticketHero"><b>'+gcashProof(o.tx)+'</b><p>Open your GCash transaction history. Match the sender, recipient, time and exact peso amount to a completed payment. Check the receipt or last 5 digits against that entry before sending.</p>'+
    '<label>Full reference from GCash<input id="verifiedRef" autocomplete="off" inputmode="numeric" maxlength="40" placeholder="Staff verification only"></label></div>':
    '<p>Check the sender, destination, network, final status and transfer time. '+(o.cents?'Verify the USD value received at transfer time, excluding fees.':'Verify the original token amount.')+' A screenshot or public ID alone cannot prove who paid.</p>'+
    '<div class="ticketHero"><a class="txButton" target="_blank" rel="noopener noreferrer" href="'+txUrl(o.token,o.tx)+'">Check transaction ↗</a><code>'+safeText(o.tx)+'</code></div>')+
    '<label class="adult"><input id="verifiedPayment" type="checkbox">I verified receipt in the correct wallet and confirmed this rider paid.</label><p>This closes the ticket and sends one claimable pack to the rider’s Inbox.</p>'+buttons(btn('backHome','Cancel','minor light'),btn('ticketSend','Confirm & send','main')));
 }
 if(k==='ticketSend'&&modal==='orderReview'){
   if(!$('verifiedPayment').checked)throw Error('Check the transfer first.');
   const o=ticketReview.order;
   const reference=$('verifiedRef')?.value.replace(/[ -]/g,'');
   if(isPeso(o.token)&&(!/^\d{6,32}$/.test(reference)||(!o.tx.startsWith('receipt:')&&!reference.endsWith(o.tx))))throw Error('Enter the full matching GCash reference.');
   await api('ticketDeliver',{staff:true,id:ticketReview.id,confirm:true,tx:o.tx,verified:true,ref:o.ref,reference});
   const approved=ticketReview;ticketReview=null;
   modalHistory.pop();modal='';await openCase(approved.id,true);notify('Sent to '+approved.ticket.alias+'’s Inbox');return;
 }
 if(k==='staffList')return staffPanel();
 if(k==='staffFind'||k==='staffRemove'){
   const code=i||$('staffCode').value.trim(),r=await api('ticketTeam',{code,lookup:true});
   if(!r.alias)throw Error('Enter the player code.');
   assignTarget={code,confirm:r.alias,grant:k==='staffFind'};
   return box('staffConfirm','Review access','<p>'+safeText(r.alias)+' · '+safeText(code)+'</p><p>'+(assignTarget.grant?'Give this account access to private support tickets and payment delivery?':'Remove ticket and delivery access?')+'</p>'+buttons(btn('backHome','Cancel'),btn('staffGrant','Confirm','main')));
 }
 if(k==='staffGrant'&&modal==='staffConfirm'){
   await api('ticketTeam',assignTarget);assignTarget=null;modalHistory.pop();modal='';return staffPanel()
 }
}

let alertBuffer=null,alertPlaying=null,alertNext=0,alertDecoding=false;
function syncRushAlert(){
 const audible=!!(!raceLock.open&&!gameUpdate.open&&ac&&ac.state==='running'&&prefs.sound&&prefs.soundVolume>0&&loaded&&profile.member&&!document.hidden&&mode==='home'&&(agentMode||reviewOwner)&&deskAlerts.length);
 if(!audible){
   if(alertPlaying){alertPlaying.stop();alertPlaying=null}
   alertNext=0;return;
 }
 if(alertPlaying||alertDecoding||performance.now()<alertNext)return;
 if(!alertBuffer){
   alertDecoding=true;
   const bytes=Uint8Array.from(atob('@@alertVoice@@'.split(',')[1]),c=>c.charCodeAt(0));
   ac.decodeAudioData(bytes.buffer).then(v=>{alertBuffer=v}).catch(()=>{alertNext=performance.now()+30000}).finally(()=>{alertDecoding=false});
   return;
 }
 const src=ac.createBufferSource();
 src.buffer=alertBuffer;src.connect(soundBus);src.onended=()=>{if(src===alertPlaying)alertPlaying=null;src.disconnect()};
 alertPlaying=src;src.start();alertNext=performance.now()+6200;
}
setInterval(syncRushAlert,350);
document.addEventListener('visibilitychange',syncRushAlert);
