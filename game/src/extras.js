let paymentMode = 'off',
  revealTimer;
const portraitCache = new Map();
function uploadTile(url) {
  return url ? btn('savedFace',face(10,url)+'<small>My photo</small>','portrait myPortrait') : '';
}
function portraitGallery() {
  const active = gear
    .map((g, i) => i)
    .filter((i) => gear[i][1] === 2)
    .sort((a,b)=>Number(Club.portraitOwned(profile,b))-Number(Club.portraitOwned(profile,a))||a-b);
  return uploadTile(draftUpload||savedPhoto()) + active
    .map((id) => {
      let unlocked = Club.portraitOwned(profile, id),
        g = gear[id];
      if (!unlocked)
        return (
          '<button class="portrait lockedPfp" disabled>'+collectionLock(true)+face(id)+shelfTier(id)+
          shelfName(id===70?'Merry Lofi':g[0],id===70?'Christmas Trail':unlockSource(id))+'</button>'
        );
      return btn(
        'face-' + id,
        face(id) + shelfTier(id) + '<small>' + safeText(id === 70 ? 'Merry Lofi' : g[0]) + '</small>',
        'portrait',
      );
    })
    .join('');
}
function takeGift(label, art, kind = 'Reward claimed', mystery = false, sub = '') {
  clearTimeout(revealTimer);
  if(mode==='run'||mode==='queue'&&room?.phase==='run')return;
  const box = $('reveal');
  box.className = prefs.reduce ? 'quiet' : '';
  const pieces = Array.from(
    { length: 27 },
    (_, i) =>
      '<i style="--x:' +
      Math.round(190 * Math.cos(i * 2.4) * ((i % 3) / 4 + 0.65)) +
      'px;--y:' +
      Math.round(195 * Math.sin(i * 2.4)) +
      'px;--h:' +
      ((i * 133) % 360) +
      ';--d:' +
      (i % 5) * 0.047 +
      's"></i>',
  ).join('');
  box.innerHTML =
    '<section class="lootCard"><div class="glory"></div><div class="giftArt">' +
    art +
    '</div><div class="spray">' +
    pieces +
    '</div><div class="giftText"><small>' +
    kind +
    '</small><h2>' +
    safeText(label) +
    '</h2><p>' +
    safeText(sub) +
    '</p>' +
    btn('gotit', 'Continue', 'main') +
    '</div></section>';
  show('reveal', true);
  const end = () => {
    box.classList.add('shown');
    ding();
    box.querySelector('button')?.focus({ preventScroll: true });
  };
  end();
  if (!prefs.reduce) tone(880, 0.21, 'triangle', 0.048, 0.1);
}
function takeCharacterGift(label, id, kind = 'CHARACTER UNLOCKED', sub = '') {
  clearTimeout(revealTimer);
  if(mode==='run'||mode==='queue'&&room?.phase==='run')return;
  const reveal = $('reveal');
  reveal.className = prefs.reduce ? 'quiet' : '';
  reveal.innerHTML = '<section class="characterMontage"><div class="montageHalo"></div>' +
    '<canvas id="characterMontageCanvas" width="560" height="660" aria-label="Character reveal animation"></canvas>' +
    '<div class="montageTitle"><small>' + safeText(kind) + '</small><h2>' + safeText(label) + '</h2><p>' + safeText(sub) +
    '</p></div>' + btn('gotit', 'Continue', 'main') + '</section>';
  show('reveal', true);
  ding();
  const kit = profile.kit.slice(); kit[2] = id;
  const start = performance.now();
  const target = $('characterMontageCanvas');
  colorStage(target.parentElement,id);
  let lastFrame = -Infinity;
  const render = (now) => {
    if (reveal.hidden || !target.isConnected) return;
    if (!document.hidden && now + .85 >= lastFrame) {
      const interval=1000/(prefs.low?30:60);
      lastFrame=now-lastFrame>interval*1.5?now+interval:lastFrame+interval;
      const t = prefs.reduce ? 0 : (now - start) / 1000;
      const spin = Math.max(0, Math.min(1, (t - .62) / 1.08));
      const finish = Math.max(0, Math.min(1, (t - 1.8) / .98));
      try {
        world ??= mountain();
        world.preview(target, kit, .34 + .11 * Math.sin(t * 1.6), 'full', t, !!profile.hideScarf,
          { moves: profile.moves || [], t, spin: spin < 1 ? spin : 0,
            air: spin > 0 && spin < 1 ? Math.sin(Math.PI * spin) : 0,
            finish: finish<1 ? Math.sin(finish*Math.PI)*.58 : 0, lean: .12 * Math.sin(t * 3.2) });
      } catch { /* Keep rewards usable on devices without WebGL. */ }
    }
    if (!prefs.reduce || lastFrame === -Infinity) requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
  reveal.querySelector('.characterMontage')?.classList.add('shown');
  reveal.querySelector('button')?.focus({ preventScroll: true });
}
function dismissGift() {
  clearTimeout(revealTimer);
  if(nextReward())return;
  show('reveal', false);
  $('reveal').replaceChildren();
  homeSig = '';
  if (modal === 'shop' && $('model')) { dragModel = null; paint(); }
}
function lootArt(type) {
  return type === 'cash'
    ? icon('drop')
    : type === 'diamonds'
      ? '<i class="facet"></i>'
      : type === 'card'
        ? '<i class="voucher">' + icon('riders') + '</i>'
        : thumb(type);
}
function holidayArt(i) {
  if (i === 0) return face(70);
  if (i === 3) return framed({ avatar: 70, border: 10 });
  return thumb(Club.badges[i][5]);
}
function winterReady(index) {
  const w=Club.trailState(profile);
  return Club.badges.some((b,i)=>(index==null||index===i)&&!w.claimed[i]&&w.counts[i]>=b[2]);
}
function winter() {
  if(!winterOpen())return mission();
  let w = Club.trailState(profile);
  const steps = Club.badges
    .map(([k, title, goal, name, type, id], i) => {
      const won=Club.trailClaimed(profile,i),current=!won,progress=w.counts[i];
      return (
        '<div class="eventStep ' +
        (current ? 'current' : won ? 'won' : 'later') +
        '"><div class="eventItem">' +
        collectionLock(!won&&!winterReady(i),'Locked · Complete this task')+holidayArt(i) +
        '</div><div><small>' +
        type +
        ' · ' +
        name +
        '</small><b>' +
        title +
        '</b>' +
        (current
          ? '<div class="meter"><i style="width:' + (100 * progress) / goal + '%"></i></div>'
          : '') +
        '</div>' +
        (won
          ? icon('check')
          : winterReady(i)?btn('getgift-'+i,'Claim','minor dot'):'<strong>'+progress+'/'+goal+'</strong>')+
        '</div>'
      );
    })
    .join('');
  box(
    'winter',
    'Christmas Trail',
    eventNav('winter')+'<div class="eventIntro"><div>' +
      face(70) +
      '</div><div><h3>Snowbell Village</h3><small>Five free gifts · ' +
      w.step +
      ' / 5 claimed</small></div></div>' +
      '<div class="trailSteps"><span>'+icon('riders')+'<b>1 · Pair up</b>Invite a friend to Rank Race</span><span><img src="'+scenePhotos[3]+'" alt=""><b>2 · Snowbell</b>Watch the random draw</span><span>'+icon('check')+'<b>3 · Pass 30 m</b>Both of you must cross it</span></div><p class="sub">All five tasks count together when your race ends. Claim in any order.</p>' +
      '<div class="eventList">' +
      steps +
      '</div>'+dailyCard('trail') +
      buttons(btn('winterplay', 'Race now', 'main'), btn('riders', 'Friends', 'minor light')),
  );
}
let hasWatch=false, enabledNets = [],
  tokenStore = false,
  chosenPack = 0,
  shownToken = '',
  tokenOrder = null,
  lastOrders = [];
const tokenNames = { SUI: 'Sui', BTC: 'Bitcoin', ETH: 'Ethereum', SOL: 'Solana' };
const money = (n) => '$' + (n / 100).toFixed(2);
function redeemEntry(){
  return btn('redeemView',icon('daily')+'<b>Redeem code</b>','redeemEntry');
}
function enterPromo(){
  if(!connected||!profile.member)return notify('Sign in to redeem a code.');
  box('redeem','Redeem code','<section class="promoDesk">'+
    '<div class="promoStamp">'+icon('daily')+'</div><label for="promoText">Enter your reward code</label>'+
    '<input id="promoText" type="text" placeholder="Type or paste a code" autocomplete="off" spellcheck="false" maxlength="64" enterkeyhint="go" dir="auto">'+
    '<p id="promoHint" role="status">One redemption per account. Claim your reward in Inbox.</p>'+
    btn('redeemSend','Redeem','main')+'</section>');
  $('promoText').onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();action('redeemSend')}
  };
  $('promoText').focus({preventScroll:true});
}
async function submitPromo(){
  const field=$('promoText'),note=$('promoHint');
  if(!field||field.disabled)return;
  const code=field.value.trim();
  if(!code){note.textContent='Enter a code first.';field.focus();return}
  const button=$('content').querySelector('[data-a=redeemSend]');
  busy=button.disabled=field.disabled=true;
  button.textContent='Checking…';
  let reply;
  try{reply=await api('redeemCode',{code})}
  catch(e){
    field.disabled=button.disabled=false;button.textContent='Redeem';
    note.className='promoError';note.textContent=e.name==='TimeoutError'||e instanceof TypeError?
      'Connection interrupted. Check your Inbox or try again.':e.message;
    field.focus();return;
  }
  if(reply.pendingMail)accept({pendingMail:true});
  if(!field.isConnected)return;
  const status=reply.claimed?'Already claimed':reply.repeat?'Already in Inbox':'Sent to Inbox';
  const art=reply.sku==='diamonds'||reply.sku==='cash'?lootArt(reply.sku):mailArt(reply);
  box('redeem',status,'<section class="promoDesk promoResult" role="status"><div class="promoStamp">'+art+
    '</div><small>'+(reply.claimed?'COLLECTED':reply.repeat?'REWARD WAITING':'REWARD SECURED')+'</small><h3>'+safeText(reply.reward)+'</h3><p>'+(reply.claimed?'You already collected this reward.':'Open your Inbox to claim this reward.')+
    '</p>'+btn(reply.claimed?'backHome':'rewardInbox',reply.claimed?'Back to store':'Open Inbox','main')+'</section>');
  if(!reply.repeat)ding();
}
// A display preference only. Checkout, gifts and ticket totals still use the server's prices.
let storeUnit;
function displayUnit(){return storeUnit??=(read('storeUnit','USD')==='PHP'?'PHP':'USD')}
function packPrices(pack){
  const price=displayUnit()==='PHP'?Club.pesoPrice:money;
  return (pack.regular?'<s>'+price(pack.regular)+'</s>':'')+price(pack.cents);
}
function refreshStoreCurrency(){
  const button=$('switchCurrency');
  if(!button)return;
  const currency=displayUnit(),php=currency==='PHP';
  button.dataset.unit=currency;
  button.setAttribute('aria-label','Switch currency to '+(php?'US dollars':'Philippine pesos'));
  for(const chip of document.querySelectorAll('#content .packOffer [data-pack-price]')){
    const pack=Club.packs[+chip.dataset.packPrice];
    if(pack)chip.innerHTML=packPrices(pack);
  }
}
function switchStoreCurrency(){
  storeUnit=displayUnit()==='PHP'?'USD':'PHP';
  write('storeUnit',storeUnit);
  refreshStoreCurrency();
}
function packages(tab = 0) {
  let k = tab ? 'diamonds' : 'cash',
    name = tab ? 'Diamonds' : 'Drops';
  if(rushAndroid){
    return box('packs','Your balance',
      buttons(btn('packs-0',drop(profile.cash)+' Drops','tab '+(tab?'':'on')),
        btn('packs-1',gems(profile.diamonds)+' Diamonds','tab '+(tab?'on':'')+(claimReady('vault')?' dot':'')))+
      '<p>'+(tab?'Look for Diamonds during ranked races. You can also earn them through daily rewards.':'Collect Drops on the track and claim your rewards in Events.')+'</p>'+
      (tab?dailyCard('vault'):'')+redeemEntry()+btn('backHome','Back','minor light'));
  }
  let offline = (!tokenStore && paymentMode === 'off') || !connected,
    enabled = profile.member && !offline;
  const today = new Date(nowTime());
  const items = Club.shopCatalog(profile, nowTime(), k);
  box(
    'packs',
    'Currency store',
    buttons(
      btn('packs-0', drop(profile.cash) + ' Drops', 'tab ' + (tab ? '' : 'on')),
      btn('packs-1', gems(profile.diamonds) + ' Diamonds', 'tab ' + (tab ? 'on' : '')+(claimReady('vault')?' dot':'')),
    ) +
      '<div class="storeLinks">'+'<small>Review build · Purchases disabled</small>'+
      '<button id="switchCurrency" type="button" data-a="switchCurrency">'+
      '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-5-5M21 16H4l5 5"/></svg>'+
      '<b>Switch currency</b><span aria-hidden="true"><i>$ USD</i><i>₱ PHP</i></span></button></div><div class="packlist">' +
      items
        .map((p, index) => {
          let end = new Date(today);end.setUTCHours(0,0,0,0);
          while (p.days && Club.offered(p, end.getTime())) end.setUTCDate(end.getUTCDate() + 1);
          return (
            '<div class="packOffer"><button class="pack ' +
            (p.regular ? 'limited' : '') +
            '" data-a="pack-' +
            p.i +
            '" style="--delay:' +
            index * 0.036 +
            's"><div class="packIcon">' +
            lootArt(k) +
            '</div><div class="packCopy"><small class="packName">' +
            p.name +
            '</small><b>' +
            fmt(p.amount) +
            ' ' +
            name +
            '</b>' +
            (p.regular
              ? '<small class="packDeal"><span>'+Math.round((1-p.cents/p.regular)*100)+'% off</span> '+(p.first?'First purchase only':'<time class="dealClock" data-end="'+end.getTime()+'"></time>')+'</small>'
              : '') +
            '</div><span class="priceChip" data-pack-price="'+p.i+'">' +
            packPrices(p) +
            '</span></button>'+giftLink('pack-'+p.i)+'</div>'
          );
        })
        .join('') +
      '</div>' +
      '<p class="storeState">' +
      (offline
        ? 'Preview only. Payments are unavailable on this copy.'
        : !profile.member
          ? 'Sign in with a verified account to buy packs.'
          : paymentMode === 'test'
            ? 'Test checkout · No card charges.'
            : 'Choose a pack to review payment options. Claim approved orders in Inbox.') +
      '</p>' +
      ((tokenStore||hasWatch) && profile.member ? '<div id="ongoingTransfers" aria-live="polite"></div>'+btn('myorders', 'Transfer history', 'minor light') : '')+(tab?dailyCard('vault'):'')+redeemEntry()
  );
  refreshStoreCurrency();updateDeals();loadOngoing();
}
const pesoLogo=brand=>'<img class="cashIcon" alt="" src="'+pesoLogos[brand]+'">';
const isPeso=token=>token==='GCash';
const checkoutEnabled=token=>connected&&tokenStore&&profile.member&&(isPeso(token)||enabledNets.includes(token));
const payDestination=token=>isPeso(token)?{qr:gcashQr,address:Club.gcash.number}:wallets[token];
function showMethods(group){
  if(modal!=='purchase')return;
  const peso=group==='peso';
  const pack=Club.packs[chosenPack];
  txt('checkoutPrice',peso?'PHP '+Club.pesoPrice(pack.cents):'USD '+money(pack.cents));
  $('cryptoMethods').hidden=peso;
  $('pesoMethods').hidden=!peso;
  for(const tab of document.querySelectorAll('.paySwitch [data-a]'))
    tab.setAttribute('aria-pressed',String(tab.dataset.a==='payGroup-'+group));
}
const adultConfirm =
  '<label class="adult"><input type="checkbox" id="adult">I am an adult and authorize this purchase.</label>';
function packConfirm(i) {
  if (!Club.gcash.number) return notify('Purchases are disabled in this review build.');
  const p = Club.packs[i],
    card = connected && paymentMode !== 'off' && profile.member,
    live = connected && tokenStore && profile.member;
  chosenPack = i;
  tokenOrder = null;
  box(
    'purchase',
    p.name,
    '<div class="packHero"><div class="packIcon">' +
      lootArt(p.currency) +
      '</div><h3>' +
      fmt(p.amount) +
      (p.currency === 'cash' ? ' Drops' : ' Diamonds') +
      '</h3><b id="checkoutPrice">' +
      (displayUnit()==='PHP'?'PHP '+Club.pesoPrice(p.cents):'USD '+money(p.cents)) +
      '</b></div>' +
      '<h3>Choose a payment method</h3>'+
      '<div class="paySwitch" role="group" aria-label="Payment type">'+
      '<button data-a="payGroup-crypto" aria-pressed="true"><span>Crypto payment</span><b>'+money(p.cents)+'</b></button>'+
      '<button data-a="payGroup-peso" aria-pressed="false"><span>Peso payment</span><b>'+Club.pesoPrice(p.cents)+'</b></button></div>'+
      (live?adultConfirm:'')+'<div id="cryptoMethods"><div class="coinRow">' +
      ['SUI', 'BTC', 'ETH', 'SOL']
        .map((x) =>
          btn(
            'coin-' + x,
            currencyLogo(x) +
              '<b>' +
              x +
              '</b><small>' +
              (live && !enabledNets.includes(x) ? 'Unavailable' : tokenNames[x]) +
              '</small>',
            'coinOption',
          ),
        )
        .join('') +
      '</div>' +
      '<small>Send the native token on its own mainnet. Network fees are extra.</small></div>'+
      '<div id="pesoMethods" hidden><div class="pesoRow">'+
      btn('coin-GCash',pesoLogo('GCash')+'<b>GCash</b><small>Scan or copy</small>','coinOption')+
      '<button class="coinOption" disabled>'+pesoLogo('Maya')+'<b>Maya</b><small>Unavailable</small></button>'+
      '<button class="coinOption" disabled>'+pesoLogo('GoTyme')+'<b>GoTyme</b><small>Unavailable</small></button></div>'+
      '<small>Store rate · ₱'+Club.gcash.rate+' per $1. Send a receipt or the last 5 reference digits in your private ticket.</small></div>'+
      (!live?'<small>Transfers are unavailable. Do not send funds.</small>':'') +
      (card
        ? (live?'':adultConfirm) +
          btn(
            'checkout-' + i,
            paymentMode === 'test' ? 'Test card checkout' : 'Review card payment on Stripe',
            'minor',
          )
        : '') +
      btn('packs-' + Number(p.currency === 'diamonds'), 'Back to packs', 'minor light'),
  );
  if(modal==='purchase')showMethods(displayUnit()==='PHP'?'peso':'crypto');
}
function coinView(symbol, order) {
  if (!Club.gcash.number) return notify('Purchases are disabled in this review build.');
  clearCopyNotice();
  chosenPack = order.pack;
  shownToken = symbol;
  tokenOrder = order;
  const peso=isPeso(symbol),w=payDestination(symbol),p=Club.packs[chosenPack];
  const price=peso?safeText(order.amount):order.cents?money(order.cents)+' USD':safeText(order.amount)+' '+symbol;
  const live=checkoutEnabled(symbol)&&(!peso||order.amount===Club.pesoPrice(order.cents));
  const eligible=Club.offered(p,nowTime(),profile)&&order.cents===p?.cents&&order.credit===p?.amount;
  const active=live&&eligible&&order.cents&&!order.paid&&!order.detected&&!order.submitted&&!order.closed&&(!order.ticket||modal==='purchase');
  const label=order.inbox?'Sent to Inbox':order.paid?'Delivered':order.closed?'Ticket closed':order.detected||order.submitted?'In review':order.ticket?'Payment ticket opened':!order.cents?'Previous order':'Transfers unavailable';
  const info='<div class="checkoutSummary"><div><small>'+safeText(p?.name||"Store order")+'</small><strong>'+fmt(order.credit)+(order.currency==='cash'?' Drops':' Diamonds')+'</strong></div><strong class="usdPrice">'+price+'</strong></div>';
  const network=peso?'GCash':tokenNames[symbol]+' Mainnet';
  const wallet='<div class="walletCard"><div class="networkLine">'+
    (peso?pesoLogo('GCash')+'<b>GCash · '+Club.gcash.recipient+'</b>':currencyLogo(symbol)+'<b>'+network+' · '+symbol+'</b>')+'</div>'+
    '<img class="walletCode" src="'+w.qr+'" alt="Scan the '+symbol+' address">'+
    '<code id="receiveWallet" dir="ltr" tabindex="0">'+w.address+'</code>'+
    btn('copyaddress',peso?'Copy number':'Copy address','minor light')+'</div>';
  const help=peso?'<blockquote class="payNote">Scan the QR or copy the number. Check the recipient and send <b>'+price+'</b> once. Tap <b>Next</b> to share a receipt screenshot or the last 5 reference digits for review.</blockquote>':'<blockquote class="payNote">Send <b>'+price+' worth of '+symbol+'</b> on '+network+'. Scan or copy the address, then set the value in your wallet. Fees are extra. After sending once, tap Next to share proof privately.</blockquote>';
  box('transfer',symbol+' transfer',info+
    (active?wallet+help+btn('paymentThread','Next','main'):
      '<div class="ticketHero"><b>'+symbol+' · '+label+'</b><p>Keep your receipt. If you paid, share '+(peso?'a screenshot or the last 5 reference digits':'the transaction ID')+' in your private ticket. Do not pay again.</p></div>'+
      btn('paymentThread',order.ticket?'View payment ticket':'Open payment ticket','main'))+
    (modal==='orders'?'':btn('myorders','Transfer history','minor light')));
}
function clearCopyNotice(){
  if(/ (address|number) copied$/.test($('toast').textContent)){
    clearTimeout(toastTimer);
    show('toast',false);
  }
}
async function copyWalletAddress(){
  const el=$('receiveWallet');
  if(modal!=='transfer'||!el||!tokenOrder||tokenOrder.token!==shownToken||
      el.textContent!==payDestination(shownToken).address)throw Error('Reopen the selected payment method.');
  try{
    await navigator.clipboard.writeText(el.textContent);
  }catch{
    if(!el.isConnected)return;
    const selection=window.getSelection(),range=document.createRange();
    range.selectNodeContents(el);selection.removeAllRanges();selection.addRange(range);
    let copied=false;try{copied=document.execCommand('copy')}catch{}
    if(!copied)return notify('Address selected. Use Copy on your device.');
    selection.removeAllRanges();
  }
  if(el.isConnected&&modal==='transfer')notify(shownToken+(isPeso(shownToken)?' number copied':' address copied'));
}
function orderLine(o,label){
  return '<span class="orderText"><b>'+fmt(o.credit)+(o.currency==='cash'?' Drops':' Diamonds')+'</b><small>'+
    (o.cents&&!isPeso(o.token)?money(o.cents)+' USD':safeText(o.amount))+' · '+o.token+(o.ticket?' · #'+o.ticket:'')+'</small></span><strong>'+label+'</strong>'+icon('chev');
}
async function loadOngoing(){
  const node=$('ongoingTransfers');
  if(!node||!connected||modal!=='packs')return;
  const request=node.request=(node.request||0)+1;
  try{
    const r=await api('myorders',{section:'ongoing'});
    if(!node.isConnected||modal!=='packs'||request!==node.request)return;
    const list=r.ongoing??r.orders.filter(o=>o.ticket&&!o.closed&&!o.paid);
    const key=JSON.stringify(list);
    if(node.last===key)return;
    node.last=key;
    const row=o=>btn('activeOrder-'+o.ticket,orderLine(o,o.submitted||o.detected?'In review':'Awaiting proof'),'orderTile');
    node.innerHTML=!list.length?'':'<h3>Transfer ongoing</h3>'+row(list[0])+(list.length>1?
      '<details><summary>Other open transfers ('+(list.length-1)+')</summary>'+list.slice(1).map(row).join('')+'</details>':'');
  }catch{
    if(node.isConnected&&node.request===request&&!node.last)node.innerHTML=btn('refreshOrders','Reload open transfers','minor light');
  }
}
setInterval(()=>{if(!document.hidden&&modal==='packs'&&!busy)loadOngoing()},20000);
async function transferHistory() {
  const result=await api('myorders',{section:'history'});
  integrate(result);
  lastOrders=result.orders.filter(o=>o.paid||o.closed);
  if(result.save)accept(result);
  box(
    'orders',
    'Transfer history',
    lastOrders.map((o,i)=>btn('order-'+i,orderLine(o,o.inbox?'Sent to Inbox':o.paid?'Delivered':'Closed'),'orderTile finished')).join('') ||
      '<p>No completed transfers yet. Closed tickets and delivered packs will appear here.</p>',
  );
}

const tokenLogos = { SUI: '@@sui@@', BTC: '@@btc@@', ETH: '@@eth@@', SOL: '@@sol@@' };
function currencyLogo(id) {
  return '<img class="tokenBrand" alt="' + id + '" src="' + tokenLogos[id] + '">';
}
