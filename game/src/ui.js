const stableRows=new WeakMap();
const $ = (id) => document.getElementById(id),
  txt = (id,val)=>{const e=$(id);if(e.textContent!==String(val))e.textContent=val},
  html = (id, val) => {
    const element=$(id);
    // Keep click targets attached while invitations and presence refresh.
    if(['requests','contacts','riderList','leaders','invitations','dock','messages','myface','name','rankBadge'].includes(id)){
      if(stableRows.get(element)===val)return;
      stableRows.set(element,val)
    }
    element.innerHTML=val;
  },
  show = (id, on) => ($(id).hidden = !on);
const buttons = (...b) => '<div class="buttons">' + b.join('') + '</div>';
const btn = (act, label, cl = 'minor') =>
  '<button data-a="' + act + '" class="' + cl + '">' + label + '</button>';
const drop = (n) => '<span class="cost">' + icon('drop') + fmt(n) + '</span>',
  fmt = (n) => Math.floor(n).toLocaleString('en-US'),
  clock = (t) =>
    Math.floor(t / 3600) +
    ':' +
    (Math.floor(t / 60) % 60).toString().padStart(2, '0') +
    '.' +
    Math.floor(((t % 60) * 100) / 60)
      .toString()
      .padStart(2, '0');
const currentDay = () => new Date().toISOString().slice(0, 10),
  randKey = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('');
const read = (key, d) => {
    try {
      return JSON.parse(localStorage.getItem('fr3:' + key)) ?? d;
    } catch {
      return d;
    }
  },
  write = (key, v) => {
    try {
      for(;;)try{localStorage.setItem('fr3:' + key, JSON.stringify(v));break}
      catch(err){if(key!=='arena2'||!Object.keys(v.archives||{}).length)throw err;delete v.archives[Object.keys(v.archives)[0]]}
    } catch {
      if ($('toast')) notify('Storage full. Progress is temporary.');
    }
  };
const hosted = location.protocol.startsWith('http'),
  C = Core.courses;
let guest = read('guest', '') || randKey();
write('guest', guest);
let key = read('active', guest),
  prefs = read('settings', {
    sound: true,
    music: true,
    low:false,
    reduce: matchMedia('(prefers-reduced-motion:reduce)').matches,
  });
if(!prefs.fpsChoice && matchMedia('(pointer: coarse)').matches)prefs.low=false;
prefs.musicVolume ??= 32;
prefs.soundVolume ??= 72;
let device = read('device', '') || randKey();
write('device', device);
const gear = Core.gear,
  total = Club.livePTS;
let profile = Club.initUser(key, currentDay(), read(key, null)).save;
let cp = { sequenceNumber: 356210668, digest: Core.base, timestamp: '2026-12-15T11:26:29.848Z' },
  serverDay = currentDay(),
  connected = false,
  players = [],
  polling = false,
  busy = false,
  toastTimer;
let mode = 'home',
  modal = '',
  selection = read('course', 0),
  game,
  world,
  ready = 0,
  record = [],
  paused = false,
  last = 0,
  acc = 0,
  input = 0,
  held = 0,
  repeatAt = 0,
  callTimer = 0,
  tipTimer = 0,
  session = 0,
  stageTick = 0;
let modalHistory = [], profileTab = 'stats';
// Avoid silently truncating a long invite to another player's username.
const invitation=(new URLSearchParams(location.search).get('invite')||'').normalize('NFC').trim().replace(/ +/g,' ');
let room,
  all = [],
  me = 0,
  netRun = false,
  elapsed = 0,
  seq = 0,
  matchStart = 0,
  batch = Promise.resolve(),
  lastSent = 0;
let profileCanvas = null, showcaseDraft = [];
const tasks = () => Club.tasks(serverDay);
let localStore = read('arena2', {}),
  loaded = false;
function notify(msg) {
  clearTimeout(toastTimer);
  txt('toast', msg);
  show('toast', true);
  toastTimer = setTimeout(() => show('toast', false), 2450);
}
// Sample actual application round trips. No synthetic number for local play.
const connectionMeter={samples:[],at:0,failed:false,drawn:0,delay:0};
function paintLatency(force=false){
 const n=connectionMeter,now=performance.now();
 if(!force&&now-n.drawn<360)return;
 n.drawn=now;
 const local=!hosted,offline=!local&&(!navigator.onLine||n.failed||n.at&&now-n.at>8500);

 const ms=Math.max(1,Math.round(n.delay));
 const label=local?'Local':offline?'Offline':n.at?ms+' ms':'— ms';
 const level=local?'local':offline?'slow':!n.at?'waiting':ms<100?'fast':ms<200?'fair':'slow';
 for(const el of document.querySelectorAll('.latency')){
  if(el.dataset.quality!==level)el.dataset.quality=level;
  if(el.lastChild.textContent!==label)el.lastChild.textContent=label;
  el.title=local?'Local play without a server':offline?'Cannot reach the race server':'Ping · lower is faster · green under 100 ms, amber under 200 ms, red from 200 ms';
 }
}
function latencySample(dt){
 const n=connectionMeter,now=performance.now();
 if(!n.at||now-n.at>8000||n.failed)n.samples.length=0;
 n.failed=false;n.at=now;n.samples.push(dt);if(n.samples.length>4)n.samples.shift();
 n.delay=n.samples.reduce((v,q)=>v+q,0)/n.samples.length;
 paintLatency();
}
addEventListener('offline',()=>paintLatency(true));
addEventListener('online',()=>{paintLatency(true);if(loaded)pulse()});
setInterval(()=>{if(loaded&&hosted)paintLatency()},1600);
// Each document has its own seat ID, including tabs duplicated by the browser.
let raceTab=randKey();
const raceLock=$('raceLock'),playHere=$('playHere');
const raceRequests=new Set(['hello','pulse','presence','join','sync','startLobby','stopStart','playHere','cpuSeat','lobbyKick','watchNext','verify','results','cancel','leave','exitRace']);
let unverified=[], departed=false, raceNoticeAt=0,transferOffer=null,takingSeat=false;
// Build identity comes from the same immutable bundle as the game page.
// Existing lobby / gameplay requests carry a hint, so driving never requires
// an extra poll on each frame. Confirm a change with an uncached read.
const pageBuild='__FLURRY_BUILD_ID__',gameUpdate=$('gameUpdate');
let pendingBuild='',lastBuildCheck=0,checkingBuild=false,refreshingGame=false;
let serverInRace=false,updateTimer=0,updateAfter=0;
function safeToRefresh(){
  if(busy||departed||raceLock.open||RankMovie.busy||serverInRace||document.hidden)return false;
  if(mode==='queue')return modal==='queue' && room?.phase==='queue' && !room.counting;
  if(mode==='finish')return performance.now()>=updateAfter;
  return mode==='home';
}
function presentUpdate(){
  clearTimeout(updateTimer);
  if(!pendingBuild||refreshingGame)return;
  if(!safeToRefresh()){
    if(gameUpdate.open)gameUpdate.close();
    updateTimer=setTimeout(presentUpdate,500);
    return;
  }
  if(gameUpdate.open)return;
  hideSoloNotice();
  music?.pause();
  if(!$('film').hidden)$('film').pause();
  $('updateError').hidden=true;
  gameUpdate.showModal();
  if(loaded)syncRushAlert();
}
async function checkGameBuild(){
  if(!hosted||checkingBuild||refreshingGame||document.hidden||!navigator.onLine)return;
  checkingBuild=true;
  try{
    const response=await fetch('/api/gameBuild',{cache:'no-store',signal:AbortSignal.timeout(6000)});
    if(!response.ok)return;
    const {build}=await response.json();
    if(!/^[0-9a-f]{20}$/.test(build))return;
    lastBuildCheck=performance.now();
    if(build===pageBuild){
      pendingBuild='';
      if(gameUpdate.open){gameUpdate.close();if(loaded)musicStart()}
    }else{
      pendingBuild=build;
      presentUpdate();
    }
  }catch{}finally{checkingBuild=false}
}
function observeBuild(value){
  if(!value)return;
  lastBuildCheck=performance.now();
  if(value!==pageBuild && value!==pendingBuild)checkGameBuild();
}
gameUpdate.addEventListener('cancel',e=>e.preventDefault());
$('refreshGame').addEventListener('click',async()=>{
  if(refreshingGame||!gameUpdate.open)return;
  if(!safeToRefresh()){presentUpdate();return}
  const button=$('refreshGame');
  refreshingGame=button.disabled=true;
  try{
    if(!navigator.onLine)throw Error('offline');
    if(mode==='queue'){
      const id=room.id;
      const reply=await api('cancel',{id,forUpdate:true});
      if(reply.waitForRace || room?.id!==id || mode!=='queue' || room.counting){
        refreshingGame=button.disabled=false;
        gameUpdate.close();
        updateTimer=setTimeout(presentUpdate,1200);
        return;
      }
      session++;
      closeComms();
    }
    location.reload();
  }catch{
    refreshingGame=button.disabled=false;
    txt('updateError','Check your connection and try again.');
    $('updateError').hidden=false;
  }
});
if(hosted && /^[0-9a-f]{20}$/.test(pageBuild)){
  // Also cover the sign-in page, suspended tabs and a connection coming back.
  setInterval(()=>{if(performance.now()-lastBuildCheck>15000)checkGameBuild()},15000);
  addEventListener('online',checkGameBuild);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)return;
    if(pendingBuild)presentUpdate();
    if(performance.now()-lastBuildCheck>3000)checkGameBuild();
  });
}
raceLock.addEventListener('cancel',e=>e.preventDefault());
function setRaceLock(locked,offer=null){
  const wasRacing=mode==='run'||mode==='outro'||(mode==='queue'&&room?.phase==='run');
  transferOffer=locked?offer:null;
  playHere.hidden=!transferOffer;
  if(!locked||(!takingSeat&&transferOffer))txt('transferNotice',transferOffer?'Playing here will disconnect the other tab.':'');
  if(locked===raceLock.open)return;
  if(locked){
    held=input=0;finger=null;
    music?.pause();
    if(!$('film').hidden)$('film').pause();
    if(gameUpdate.open)gameUpdate.close();
    txt('raceLockTitle',wasRacing?'Race moved':'Race in progress');
    txt('raceLockText',wasRacing?'Your race is now playing in another browser tab.':'You’re playing in another tab. Continue here or wait for the race to finish.');
    raceLock.showModal();
    if(wasRacing){
      // Do not send cancel or exitRace from a tab that has lost control.
      room=null;wakeSync=null;rescueIntent=null;askRevive=false;
      show('reviveBar',false);show('outro',false);
      home();
    }
  }else{
    raceLock.close();
    if(loaded)musicStart();
  }
  if(loaded)syncRushAlert();
}
playHere.addEventListener('click',async()=>{
  if(takingSeat||!raceLock.open||!transferOffer)return;
  takingSeat=playHere.disabled=true;
  const offer=transferOffer;
  initAudio();
  txt('transferNotice','Connecting to your race…');
  try{
    world??=mountain();
    // Give the old tab a moment to commit the solo inputs on visibilitychange.
    if(offer.solo)await new Promise(resolve=>setTimeout(resolve,240));
    raceTab=randKey();
    const r=await api('playHere',{id:offer.id,generation:offer.generation});
    if(!r.resume)throw Error('The race has ended.');
    raceNoticeAt=performance.now();
    ++session;
    closeComms();
    rescueIntent=null;askRevive=false;busy=false;
    if(!$('film').hidden){$('film').pause();show('film',false);show('endfilm',false)}
    show('invitations',false);show('reveal',false);show('outro',false);
    accept(r);setRaceLock(false);
    raceNotice(true);
    launch(r);
  }catch(e){
    txt('transferNotice',e.message);
    setTimeout(checkOtherTab,400);
  }finally{takingSeat=playHere.disabled=false}
});
function raceNotice(starting=false){
  if(starting)serverInRace=true;
  else updateAfter=performance.now()+2200;
  if(profile.code)write('raceNotice',{rider:profile.code,starting,stamp:Date.now()});
}
function checkOtherTab(){
  if(!loaded || mode==='run'||mode==='outro')return;
  pulse();
}
addEventListener('storage',e=>{
  if(e.key!=='fr3:raceNotice'||!loaded)return;
  const change=read('raceNotice',null);
  if(change?.rider!==profile.code)return;
  raceNoticeAt=performance.now();
  if(change.starting&&(mode==='run'||mode==='queue'&&room?.phase==='run')){
    // Storage is only a hint. The authenticated server decides which tab plays.
    api('presence',{id:room.id}).catch(()=>{});
    return;
  }
  if(change.starting && mode!=='outro')setRaceLock(true);
  checkOtherTab();
});
addEventListener('focus',checkOtherTab);
addEventListener('keydown',e=>{
  if(gameUpdate.open){e.stopImmediatePropagation();return}
  if(RankMovie.busy){
    e.stopImmediatePropagation();
    if(!e.repeat&&['Enter','Space'].includes(e.code))RankMovie.start();
    if(e.repeat||!e.target.closest?.('#rankPromotion button'))e.preventDefault();
    return;
  }
  if(!raceLock.open || e.ctrlKey || e.metaKey || e.altKey||e.target===playHere)return;
  e.stopImmediatePropagation();
  if(['Enter','Space','Escape'].includes(e.code))e.preventDefault();
},true);
function raceReply(response,start){
  if(takingSeat||typeof response.raceLocked!=='boolean')return;
  if(start<raceNoticeAt){setTimeout(checkOtherTab,80);return}
  if(typeof response.inRace==='boolean')serverInRace=response.inRace;
  setRaceLock(response.raceLocked,response.handoff);
  if(pendingBuild)presentUpdate();
}
// Only document navigation ends a run. Switching tabs or opening the
// pause menu does not. The server validates all outstanding solo inputs.
addEventListener('pagehide',()=>{
  if(departed || raceLock.open || !room || room.phase!=='run' || !['queue','run','outro'].includes(mode))return;
  departed=true;
  const payload={id:room.id,raceTab,started:!!game && mode!=='queue' && ready<=0};
  if(room.solo && payload.started){
    payload.until=game.t;
    payload.log=unverified.concat(record);
    if(payload.log.length>3600){delete payload.log;delete payload.until}
  }
  if(!connected){api('exitRace',payload).catch(()=>{});return}
  const body=JSON.stringify(payload);
  if(onSite){
    try{
      if(navigator.sendBeacon('/api/exitRace',new Blob([body],{type:'application/json'})))return;
    }catch{}
  }
  fetch('/api/exitRace',{method:'POST',keepalive:true,body,
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'}}).catch(()=>{});
});
addEventListener('pageshow',e=>{
  if(e.persisted && departed)location.reload();
  else if(e.persisted)checkOtherTab();
});
// Sanitize cosmetic references on read, including past races and riders who haven't logged in yet.
function currentLooks(data){
  if(!data||typeof data!=='object')return data;
  if(data.kit||data.avatar>=112||data.border>Club.festiveFrame)Club.cleanLook(data);
  for(const key in data)if(data[key]&&typeof data[key]==='object')currentLooks(data[key]);
  return data;
}
async function remote(action, data = {}, pass = key) {
  if(rushAndroid&&['checkout','openTransfer','invoice','proof','myorders','shopstatus'].includes(action))throw Error('Payments unavailable in this edition.');
  const start=performance.now();
  let v;
  try{
    const response=await fetch('/api/'+action,{
      method:'POST',cache:'no-store',
      headers:{Authorization:'Bearer '+pass,'Content-Type':'application/json'},
      body:JSON.stringify(raceRequests.has(action)?{...data,raceTab}:data),
      signal:AbortSignal.timeout(data.playing?3200:15000)
    });
    if(!response.headers.get('Content-Type')?.includes('application/json'))throw Error('Offline');
    v=await response.json();
    if(!data.playing)currentLooks(v);
    observeBuild(response.headers.get('x-flurry-build'));
    const ms=performance.now()-start;
    if(!data.playing&&(!connectionMeter.at||['sync','presence','pulse','join'].includes(action)))latencySample(ms);
    if(['sync','join','cpuSeat','startLobby','playHere','stopStart'].includes(action))v.roundTrip=ms;
  }catch(e){
    if(!data.playing&&connectionMeter.at<=start){connectionMeter.failed=true;paintLatency(true)}
    throw e;
  }
  raceReply(v,start);
  if(v.error)throw Error(v.error);
  return v;
}
async function api(action, data = {}, pass = key) {
  if (connected) return remote(action, data, pass);
  const task = () => {
    localStore = read('arena2', localStore);
    let a = localStore.users?.[pass];
    if (action === 'login' && !a && read(pass, null))
      localStore.users[pass] = Club.initUser(pass, currentDay(), read(pass, null), true);
    let result = Club.request(
      localStore,
      pass,
      action,
      { ...data, raceTab, old: read(pass, null), oldMember: pass !== guest },
      Date.now(),
      cp,
      true,
    );
    write('arena2', localStore);
    raceReply(result,performance.now());
    if(result.error)throw Error(result.error);
    return currentLooks(structuredClone(result));
  };
  if (navigator.locks) return navigator.locks.request('flurry-2', task);
  return task();
}
function accept(r) {
  if(typeof r.owner==='boolean'){
    if(reviewOwner&&!r.owner&&['owners','ownerConfirm','composeNews','virtual'].includes(modal)){
      modalHistory=[];modal='';show('overlay',false);$('content').replaceChildren();targetGrant=null;ownerRows=[];
    }
    const changedOwner=reviewOwner!==(!rushAndroid && r.owner);
    reviewOwner=!rushAndroid && r.owner;
    if(changedOwner&&modal==='settings')settings();
  }
  integrate(r);
  if('ownerInvite' in r){
    if(modal==='ownerInvite'&&ownerNotified!==r.ownerInvite&&!busy){modalHistory=[];modal='';show('overlay',false)}
    pendingOwner=r.ownerInvite;
    setTimeout(showRecap,500);
  }
  if(typeof r.pendingMail==='boolean')pendingMail=r.pendingMail;
  if(Array.isArray(r.deskAlerts)||r.ticketStaff===false)deskAlerts=rushAndroid?[]:r.deskAlerts||[];
  if (r.save) {
    profile = r.save;
    write(key, profile);
  }
  if (r.players) players = r.players;
  if (r.cp) cp = r.cp;
  if (r.day || r.save?.today) serverDay = r.day || r.save.today;
  refresh();
}
async function boot(){
  if(!hosted){doorScreen("welcome");return}
  const r=await remote('hello');
  connected=true;
  if(r.platform){
    onSite=true;
    if(r.auth==='signin'){
      // A Play Now link from the original landing page already counts as a press.
      if(document.referrer.startsWith('https://flurryrush.framer.website/'))doorScreen('welcome');
      else showSummit();
      return;
    }
    if(r.auth==='new'){doorScreen('rider');return}
    key='site-'+r.save.code;
  }
  if(!r.save?.member){if(!onSite){legacyHost=true;integrate(r);doorScreen('welcome');}return}
  enterGame(r)
}
async function pulse(){
  if (!loaded || (busy&&!raceLock.open) || polling) return;
  if(takingSeat)return;
  if (raceLock.open || mode==='finish' || (mode === 'run' && room?.solo)) {
    polling = true;
    try {
      const locked=raceLock.open;
      if(mode==='finish'&&!locked){
        const r=await api('pulse',{resultOf:room?.id});
        if(mode==='finish')receiveOffers(r);
      }else await api('presence', !locked && mode==='run'?{id:room.id}:{});
      if(locked && !raceLock.open && mode==='home')setTimeout(pulse,0);
    } catch {
    } finally {
      polling = false;
    }
    return;
  }
  if (mode !== 'home' && !(folded&&modal==='chat')) return;
  polling = true;
  let k = key;
  try {
    let r = await api('pulse');
    if (k === key && (mode === 'home'||folded&&modal==='chat') && !busy && !raceLock.open) {
      let invited = profile.invites, pending = profile.invitePending || 0;
      accept(r);
      if (profile.invites > invited)
        notify('Referral reward claimed · +' + 350 * (profile.invites - invited) + ' Drops');
      else if ((profile.invitePending || 0) > pending)
        notify('New referral reward ready to claim.');
      if(modal==='ranks')refreshPointBoard();
      if(modal==='directoryRank')await rankDirectory(false,true);
      if (modal === 'riders') showRiders();
      if (modal === 'chat') await syncMessages();
      if(modal==='ticket'||modal==='desk')await refreshDesk();
      if(!winterOpen()&&modal==='events'&&document.querySelector('.frost,.eventIntro'))mission();
      if (modal === 'friendInbox') friendInbox();
      if (modal === 'awards' && r.day !== awardDate) levels();
    }
  } catch {
  } finally {
    polling = false;
  }
}
function face(n = 10, photo = '') {
  let id = Core.gear[n]?.[1] === 2 ? n : 10;
  if (!portraitCache.has(id)) portraitCache.set(id, winterPortraits[id] || renders[id]);
  const url = /^(data:image\/jpeg;base64,[a-zA-Z0-9+/=]+|\/api\/picture\?ref=[a-f0-9-]{36})$/.test(photo) ? photo : portraitCache.get(id);
  return '<i class="face" style="background-image:url(' + url + ');background-size:cover"></i>';
}
function ownFace() {
  return framed({ ...profile, photo: ownPhoto() });
}
let pendingMail=false;
function refresh() {
  show('assistantHome',!!(profile.member&&onSite&&(agentMode||reviewOwner)));
  syncDeskDots();
  if(modal==='invites'&&$('code')&&$('code').value!==profile.alias)$('code').value=profile.alias;
  $('extras').classList.toggle('withDesk',!$('assistantHome').hidden);
  document.documentElement.classList.toggle('calmMode',!!prefs.reduce||!!prefs.low);
  html('name',profile.squad?'<span class="myAlias">'+safeText(profile.alias)+'</span><mark class="clubTag"> - '+safeText(profile.squad)+'</mark>':safeText(profile.alias));
  paintSquadButtons(profile.squad,network.squadEmblem||0);
  $('squadHome').classList.toggle('dot', !!profile.teamBank||!!network?.teamRequests);
  html('myface', ownFace());
  const rankTier=Club.division(profile.rp||0);
  $('rankBadge').style.setProperty('--rankInk',Club.divisions[rankTier][2]);
  html(
    'rankBadge',
    crest(rankTier) + '<span>Rank<small>Leaderboard</small></span>',
  );
  txt('rank', 'Lv. ' + Club.level(profile) + '  ·  ' + pointsLabel(total(profile)));
  $('xp').style.width = (100 * Club.progress(profile)[0]) / Club.progress(profile)[1] + '%';
  txt('balance', fmt(profile.cash));
  txt('diamonds', fmt(profile.diamonds));
  txt(
    'winterCount',
    profile.winter.step === 5
      ? 'Complete'
      : winterReady()
        ? 'Claim gift'
        : profile.winter.step + ' / 5 gifts',
  );
  $('christmas').hidden=!winterOpen();
  $('christmas').classList.toggle('dot', winterOpen()&&(winterReady()||claimReady('trail')));
  $('diamondWallet').classList.toggle('dot',claimReady('vault'));
  const activeNow=players.filter(p=>p.activity==='Racing'||p.activity==='Endless').length;
  show('playingNow',activeNow>0);txt('playingNow',activeNow?fmt(activeNow)+' playing now':'');
  const audible = prefs.sound || prefs.music;
  html('sound', icon(audible ? 'sound' : 'mute'));
  $('sound').setAttribute('aria-label',audible?'Mute all audio':'Unmute audio');
  $('sound').setAttribute('aria-pressed',String(!audible));
  let pending = tasks().filter(
    ([k, t, n]) => profile.stats[k] >= n && !profile.reward.includes(k),
  ).length;
  if(winterOpen()&&(snowWaiting()||winterReady()||claimReady('trail')))pending++;
  let levels = outstanding().length + Club.awards(profile).length + Club.fresh(profile).length;
  $('profile').classList.toggle('dot', hasNewStyle());
  html(
    'dock',
    ['Events', 'Shop', 'Awards', 'Inventory','Inbox']
      .map((name, i) => {
        let n = name.toLowerCase();
        return btn(
          n,
          icon(n) + name,
          'navbtn ' + ([pending, profile.lastClaim !== serverDay, levels,0,pendingMail][i] ? 'dot' : ''),
        );
      })
      .join(''),
  );
  updateRail();
  show('snow', !prefs.reduce);
  refreshRider();
  syncDailyDots();
}
function box(id, title, body, riderId) {
  if(mode==='queue'&&room?.phase==='run'&&id!=='mapdraw')return;
  if(mode==='run'&&id!=='pause')return;
  finger=null;
  closeTurnTip();
  hideSwipeGuide();
  if(modal==='transfer'&&id!==modal)clearCopyNotice();
  const changingRider = id === 'person' && riderId && $('content')._rider?.person?.id !== riderId;
  // Switching tabs replaces the visible panel. Only drilling in adds a back step.
  const layer=page=>page==='winter'?'events':page;
  if (modal && (layer(modal) !== layer(id) || changingRider) && $('content').childNodes.length) {
    const content = $('content');
    modalHistory.push({
      view: $('content')._rider || null,
      clubs: modal==='squadTable'||modal==='squadDetail'?standingsView:null,
      id: modal,
      conversation:modal==='chat'?{chatWith,directLog}:null,
      transfer:modal==='transfer'?tokenOrder:null,
      pack:chosenPack,
      title: $('heading').textContent,
      nodes: Array.from(content.childNodes),
      scrollTop: content.scrollTop,
    });
    if (modalHistory.length > 8) modalHistory.shift();
    content.replaceChildren();
  }
  $('content')._rider = null;
  // The dialog shell is shared with every panel, including the friends list.
  const shell=$('content').closest('article');
  if(shell.dataset.peer){delete shell.dataset.peer;delete shell.dataset.tier}
  $('overlay').dataset.page = id;
  modal = id;
  setPanelTitle(title);
  if((id==='events'||id==='winter')&&body.startsWith('<nav class="eventRail"')){
    const end=body.indexOf('</nav>')+6;
    body='<div class="eventLayout">'+body.slice(0,end)+'<section class="eventPanel">'+body.slice(end)+'</section></div>';
  }
  html('content', body);
  refreshChangeTimers();
  show('overlay', true);
  $('content').scrollTop = 0;
  paintInvitations();
  refreshInviteButtons();
  $('overlay')
    .querySelector('[data-a=close]')
    .setAttribute('aria-label', id === 'pause' ? 'Resume' : 'Close');
}
function goBack() {
  if(mode==='finish'&&modal==='finish')return;
  if(mode==='queue'&&(modal==='mapdraw'||modal==='queue')){home(true);return}
  if(modal==='transfer')clearCopyNotice();
  const previous = modalHistory.pop();
  if (!previous) {
    if(folded){dismiss(true);return}
    home();
    return;
  }
  modal = previous.id;
  if(previous.clubs)standingsView=previous.clubs;
  const shell=$('content').closest('article');
  if(shell.dataset.peer){delete shell.dataset.peer;delete shell.dataset.tier}
  $('overlay').dataset.page = previous.id;
  setPanelTitle(previous.title);
  $('content').replaceChildren(...previous.nodes);
  if(previous.conversation){
    chatWith=previous.conversation.chatWith;directLog=previous.conversation.directLog;
    renderChat();
  }
  $('content').scrollTop = previous.scrollTop || 0;
  show('overlay', true);
  $('overlay').querySelector('[data-a=close]').setAttribute('aria-label', modal === 'pause' ? 'Resume' : 'Close');
  $('content')._rider = previous.view;
  if (previous.view) { viewer=previous.view; profileTab=viewer.tab; if(profileTab==='main')drawProfile(viewer.person); }
  if(modal==='ranks')refreshPointBoard();
  if(modal==='events'&&$('content').querySelector('.frost')&&!winterOpen())mission();
  if (modal === 'shop') shop(item);
  if (modal === 'settings') settings();
  if (modal === 'driveIntro') renderDriveSelection();
  if(modal==='inbox')openMail(mailPage).catch(e=>notify(e.message));
  refreshChangeTimers();
  if(modal==='purchase')chosenPack=previous.pack;
  if(modal==='transfer'&&previous.transfer)coinView(previous.transfer.token,previous.transfer);
  if(modal==='packs'){refreshStoreCurrency();updateDeals();loadOngoing()}
  syncDailyDots();
  refreshInviteButtons();
  paintInvitations();
  if(modal==='chat')renderChat();
  if(modal==='finish'&&$('content').querySelector('[data-a=rejoinHeat]:disabled'))watchResults(session);
}
function dismiss(allLayers=false) {
  if (!$('reveal').hidden) {
    dismissGift();
    return;
  }
  if (!loaded||mode==='review'||mode === 'outro' || busy || (mode === 'finish' && modal==='finish'))
    return;
  if(!allLayers&&modalHistory.length&&!['pause','finish'].includes(modal)){
    goBack();
    return;
  }
  if(modal==='transfer')clearCopyNotice();
  if (mode === 'finish' || (mode === 'queue'&&!folded)) {
    home();
    return;
  }
  if (mode === 'run') {
    paused = false;
    last = performance.now();
    held = input = 0;
    musicStart();
  }
  modal = '';
  modalHistory = [];
  show('overlay', false);
  musicStart();
  updateRail();
}
function mission() {
  const due=tasks().filter(([id,,n])=>profile.stats[id]>=n&&!profile.reward.includes(id));
  box(
    'events',
    'Events',
    eventNav('missions')+'<p>New goals at midnight UTC</p>' +
      tasks()
        .map(([k, t, n, p]) => {
          let v = profile.stats[k] || 0,
            taken = profile.reward.includes(k);
          return (
            '<div class="row"><div>' +
            t +
            ' <small>' +
            Math.min(v, n) +
            ' / ' +
            n +
            '</small><div class="meter"><i style="width:' +
            Math.min(100, (v / n) * 100) +
            '%"></i></div></div>' +
            (taken
              ? icon('check')
              : v >= n
                ? btn('claim-' + k, 'Claim ' + drop(p), 'minor dot')
                : drop(p)) +
            '</div>'
          );
        })
        .join('') +
      '<small>' +
      fmt(profile.drops) +
      ' Drops recovered across ' +
      profile.wins +
      ' finished runs. This is an in-game goal.</small>' +
      '<div class="missionDock">'+btn('play','Ride now','minor light')+
      (due.length?btn('claimMissions','Claim all '+drop(due.reduce((sum,t)=>sum+t[3],0)),'main'):
        '<button class="main" disabled>Claim all</button>')+'</div>',
  );
}
function rewardPage() {
  let got = profile.lastClaim === serverDay,
    idx = (profile.claims + (got ? 6 : 0)) % 7,
    val = [25, 30, 35, 40, 45, 50, 75],diam=Club.dailyGems;
  box(
    'daily',
    'Daily drop',
    '<p class="sub">Day ' +
      (idx + 1) +
      ' of 7</p><div class="big">' +
      drop(val[idx])+(diam[idx]?' + '+gems(diam[idx]):'') +
      '</div><div class="buttons">' +
      val
        .map(
          (v, i) =>
            '<span class="tab ' + (i === idx ? 'on' : '') + '">' + (i < idx ? '✓' : v+(diam[i]?' + '+gems(diam[i]):'')) + '</span>',
        )
        .join('') +
      '</div><p class="sub">Day 6 adds 1 Diamond. Day 7 adds 3. Claim every day before midnight UTC or restart at day 1.</p>' +
      (got ? btn('backHome', 'Back to Shop', 'main') : btn('collect', 'Claim gift', 'main dot')),
  );
}
function select(n) {
  selection = (n + C.length) % C.length;
  write('course', selection);
  refresh();
}
function courses() {
  trackGuide();
}
function seedBox() {
  return (
    '<div class="row"><div>Sui Mainnet · #' +
    cp.sequenceNumber +
    '<small>' +
    (cp.digest === Core.base ? 'Bundled checkpoint' : 'Server checkpoint') +
    ' · ' +
    (serverDay || currentDay()) +
    ' UTC</small><small style="overflow-wrap:anywhere;user-select:text">' +
    cp.digest +
    '</small></div></div>'
  );
}
let avatar = 0,
  photo = '',
  item = 10,
  angle = 0;
const parts = ['Boards', 'Scarves', 'Outfits'];
let focus = 'full',
  autoRotate = true,
  dragModel = null,
  studioTime = 0,
  awardDate = '';
function tagWeight(name){return ['Starter','Common','Uncommon','Rare','Epic','Legendary','Mythic','Spin','Christmas','Voltage','Inferno','Eclipse'].indexOf(name)}
// The original shelves keep their tag groups. Later collections append by SKU.
function catalogOrder(a,b){
  if(a>=97||b>=97)return a-b;
  return tagWeight(rarity(a))-tagWeight(rarity(b))||a-b;
}
function shop(n = profile.kit[2]) {
  if (modal !== 'shop') {
    angle = 0.39;
    autoRotate = !prefs.reduce;
    studioTime = 0;
  }
  item = n;
  focus = 'full';
  dragModel = null;
  let g = gear[n],
    type = g[1];
  let list = gear
    .map((g,id)=>({g,id})).sort((a,b)=>catalogOrder(a.id,b.id)).map(({g:[title,t,price,col,lv],id})=>{
      if (t !== type) return '';
      let owned = profile.owned.includes(id),
        locked = Club.level(profile) < lv && !owned,
        on = profile.kit[type] === id && !(type === 1 && profile.hideScarf);

      return (
        '<button class="tile ' +
        'tier' +
        rarity(id) +
        ' ' +
        (Core.rare(id) ? 'rare ' : '') +
        (!owned ? 'unowned ' : '') +
        (id === item ? 'selected' : '') +
        '" style="--itemTint:'+gear[id][3]+'" data-a="try-' +
        id +
        '" title="' +
        title +
        '">' +
        '<span class="gearBadge">' +
        rarity(id) +
        (Core.speed(id) ? ' · +' + Core.speed(id) + ' km/h' : '') +
        '</span>' + collectionLock(!owned,!locked&&price!=null?'Not owned':'Locked · '+unlockSource(id)) +
        thumb(id) +
        '<b>' +
        title +
        '</b><small>' +
        (on
          ? 'Equipped'
          : owned
            ? 'Owned'
            : price===null?unlockSource(id):
              locked?'Lv. '+lv+' · '+(Core.diamond(id)?gems(price):drop(price)):
              '<span class="buyChip" data-a="shopAsk-'+id+'">Buy · '+(Core.diamond(id)?gems(price):drop(price))+'</span>') +
        '</small></button>'
      );
    })
    .join('');
  box(
    'shop',
    'Shop',
    '<div class="shopbar">' +
      shopNav('gear') +
      shopFunds()+
      '</div><div class="gearTabs">'+[2,0,1].map(t=>btn('tab-'+t,parts[t],'pickTab '+(t===type?'active':''))).join('')+'</div><div class="window"><div class="fitting"><div class="turntable"><canvas width="560" height="728" id="model"></canvas>' +
      btn('spin-0', icon('back'), 'turn lt') +
      btn('spin-1', icon('chev'), 'turn rt') +
      '</div><div class="studioOptions">' +
      btn('rotate', '', 'tab') +
      btn('focus', '', 'tab') +
      btn('daily',icon('daily')+'Daily','tab shopDaily'+(profile.lastClaim!==serverDay?' dot':''))+
      '</div><div class="details" id="details"></div></div><div class="catalog" id="catalog">' +
      list +
      '</div></div>',
  );
  const model = $('model');
  model.onpointerdown = (e) => {
    model.setPointerCapture(e.pointerId);
    dragModel = { x: e.clientX, a: angle };
  };
  model.onpointermove = (e) => {
    if (dragModel) {
      angle = dragModel.a + (e.clientX - dragModel.x) * 0.017;
      paint();
    }
  };
  model.onlostpointercapture = () => {
    dragModel = null;
  };
  fit();
  const catalog = $('catalog'),
    picked = catalog.querySelector('.selected');
  // Layout offsets ignore the opening animation's scale, especially on portrait screens.
  const first=catalog.querySelector('.tile');
  if(picked&&first)catalog.scrollTop=Math.max(0,
    picked.offsetTop-first.offsetTop+picked.offsetHeight-catalog.clientHeight+12);
}
function matchFrame() {
  if (prefs.reduce || prefs.low) return;
  const canvas = $('model'),
    ghost = canvas.cloneNode(false);
  ghost.removeAttribute('id');
  ghost.className = 'matchFrame';
  ghost.getContext('2d').drawImage(canvas, 0, 0);
  canvas.after(ghost);
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 165, easing: 'ease-out' }).onfinish =
    () => ghost.remove();
}
function fit() {
  let [title, t, price, col, lv] = gear[item],
    owned = profile.owned.includes(item),
    locked = Club.level(profile) < lv && !owned,
    kit = profile.kit.slice();
  if(!gear[item])return;
  $('model').classList.remove('spark');
  kit[t] = item;
  colorStage($('model').closest('.turntable'),kit[2]);
  document.querySelector('[data-a=rotate]').textContent = autoRotate ? 'Pause 360°' : 'Auto 360°';
  document.querySelector('[data-a=focus]').textContent =
    focus !== 'full' ? 'Full view' : ['Board', 'Scarf', 'Close-up'][t];
  for (let b of document.querySelectorAll('.tile'))
    b.classList.toggle('selected', b.dataset.a === 'try-' + item);
  html(
    'details',
    '<small>' +
      (Core.diamond(item)
        ? rarity(item).toUpperCase() + ' · +' + Core.speed(item) + ' km/h'
        : item >= 70
          ? 'CHRISTMAS GIFT'
          : price === null
            ? 'SPIN EXCLUSIVE'
            : lv >= 35
              ? 'LEGENDARY'
              : lv >= 15
                ? 'EPIC'
                : lv >= 5
                  ? 'RARE'
                  : lv > 1
                    ? 'UNCOMMON'
                    : 'STARTER') +
      (lv ? ' · LV. ' + lv : '') +
      '</small><h3>' +
      title +
      '</h3><div>' +
      (owned ? 'In your collection' : price===null?'Exclusive reward':priceHTML(item)) +
      '</div>' +
      '<section class="shopActions">'+(profile.kit[t] === item && !(t === 1 && profile.hideScarf)
        ? t === 1
          ? btn('unscarf', 'Remove scarf', 'minor light')
          : '<span class="worn">' + icon('check') + ' Equipped</span>'
        : !owned&&price===null ? (item>=97&&winterOpen()?btn('events','Christmas boxes','minor'):'<span class="worn">'+(item>=97?'December boxes':item>=70?'Christmas Trail':'Free spin')+'</span>')
        : locked
          ? '<span class="worn">' + icon('lock') + ' Level ' + lv + ' required</span>'
          : !owned && Core.diamond(item) && profile.diamonds < price
            ? btn('packs-1', 'Get Diamonds', 'minor')
            : !owned && !Core.diamond(item) && profile.cash < price
              ? '<span class="worn">Need ' + fmt(price - profile.cash) + ' Drops</span>'
              : btn('buy-' + item, owned ? 'Equip' : 'Buy & equip', 'main'))+giftLink('kit-'+item)+'</section>',
  );
  paint();
}
function paint() {
  if (!$('model') || !$('reveal').hidden) return;
  try {
    world ??= mountain();
    world.preview(
      $('model'),
      profile.kit.map((x, t) => (t === gear[item][1] ? item : x)),
      angle,
      focus,
      studioTime,
      profile.hideScarf && gear[item][1] !== 1,
      focus==='full'?{home:true,moves:profile.moves,reduce:prefs.reduce}:null,
    );
  } catch (e) {
    console.error(e);
    autoRotate = false;
    notify('Enable WebGL for 3D previews.');
  }
}
function account(){return openRider(profile.code)}
function profileRelationExtras(p) {
  const muted = network.ignored.includes(p.id);
  return (p.open ? btn('joinroom-' + p.id, 'Join ' + (C[p.i]?.name || 'Race lobby'), 'main') :
    p.online && (p.i==null||p.i<0) ? btn('racewith-' + p.id, 'Invite to race', 'main') : '') +
    buttons(btn('mute-' + p.id, muted ? 'Unmute' : 'Mute', 'minor light'),
      p.friend ? btn('unfriend-' + p.id, 'Remove friend', 'minor light') : '');
}
function colorStage(node,id){
  if(!node||node.dataset.tintId===String(id))return;
  node.dataset.tintId=id;node.classList.add('itemStage');
  node.style.setProperty('--itemTint',gear[id][3]);
}
function compareItems(a,b){
  const score=k=>[1,2,0][gear[k][1]];
  return score(a)-score(b)||tagWeight(rarity(b))-tagWeight(rarity(a))||
    Core.speed(b)-Core.speed(a)||gear[b][4]-gear[a][4]||gear[b][2]-gear[a][2]||a-b;
}
function showcaseStrip(p) {
  const items=(p.showcase||[]).filter(id=>gear[id]&&(!p.owned||p.owned.includes(id))).slice(0,3);
  const hero=items.slice().sort(compareItems)[0];
  return '<div class="featureTrio '+(hero!=null&&Core.rare(hero)?'rareCard':'')+'" style="--itemTint:'+(gear[hero]?.[3]||'#347abd')+'">'+
    Array.from({length:3},(_,i)=>{
      const id=items[i];
      return id==null?'<span class="emptyPick" aria-label="Empty slot"></span>':
        '<div><em>'+rarity(id)+'</em>'+thumb(id)+'<b>'+safeText(gear[id][0])+'</b></div>';
    }).join('')+'</div>';
}
function drawProfile(p, time = performance.now() / 1000) {
  const host = $('profileCanvasHost');
  if (!host) return;
  colorStage(host.parentElement,p.kit[2]);
  profileCanvas ??= document.createElement('canvas');
  profileCanvas.className = 'profileCanvas';
  if (profileCanvas.width !== 360) profileCanvas.width = 360;
  if (profileCanvas.height !== 540) profileCanvas.height = 540;
  if(profileCanvas.parentNode!==host)host.replaceChildren(profileCanvas);
  try { world ??= mountain(); profileCanvas = world.preview(profileCanvas, p.kit, .34 + .055 * Math.sin(time * .24), 'full', time, !!p.hideScarf, { moves: p.moves || [], t: time, lean: .025 * Math.sin(time * .8) }) || profileCanvas; }
  catch { host.textContent = '3D preview unavailable on this device.'; }
}
async function copyCode(link) {
  const val=link ? location.origin+location.pathname+'?invite='+encodeURIComponent(profile.alias) : profile.alias;
  try {
    await navigator.clipboard.writeText(val);
    notify('Copied!');
  } catch {
    const field=$('code');
    field.value=val;
    field.select();
    let copied=false;
    try{copied=document.execCommand('copy')}catch{}
    if(copied)field.value=profile.alias;
    else field.onblur=()=>{field.value=profile.alias};
    notify(copied?'Copied!':'Select and copy the text.');
  }
}
function help() {
  box(
    'help',
    'How to play',
    [
      [
        'Choose a rider',
        'Use the arrows under Lofi to switch owned outfits. Open Inventory to equip gear and moves. Claim your Daily drop under the character in Shop.',
      ],
      [
        'Moves',
        'Preview trails, poses, flips, wipeouts and finishes in Shop → Moves. Free moves unlock automatically as you level up.',
      ],
      [
        'Course draw',
        'The host starts the countdown. Rank Race gives a solo rider 30 seconds and groups 10 seconds. YOU VS CPU and Custom Race use 10 seconds. The course draw is followed by a 20-second lineup. PTS resets every 15 days. Rank and squad seasons last 60 days.',
      ],
      [
        'Squads',
        'Join free or create a squad for 200 Diamonds. Ride 100 m each in the same race to claim 35 Drops per rider under Squads.',
      ],
      ['Rank Race','Start alone or with friends. When a second player joins, the clock drops to 10 seconds or keeps the shorter time left. Empty seats fill with CPU riders. Earn RP and leaderboard PTS solo or with friends. Three shared Diamonds appear with two or more human riders. An Out costs 2 PTS and 6–24 RP depending on rank, even solo. Minimize to claim rewards while you wait. Audio and Mic start off. Turn on Audio to listen without sharing your mic.'],
      ['Collection badges','Open Awards to claim badges for your collection. Choose up to three in Customize profile and tap Save profile.'],
      ['Ping','Lower is faster. Green is below 100 ms, amber is 100–199 ms, and red means 200 ms or more. Local means this browser is running the game offline.'],
      ['Carve', 'Swipe left or right anywhere on the track, or press ← or →, A or D. Choose Buttons + Swipe or Swipe Only in Settings.'],
      [
        'Jump & flip',
        'Tap the track, swipe up or press Space to jump. Tap again in the air to perform your equipped trick.',
      ],
      [
        'Pick a line',
        'Jump red obstacles. Orange ramps launch you, green pads boost you, and a pink M pulls in Drops.',
      ],
      [
        'Rush',
        'Collect 15 charges. Swipe down, tap Rush or press Q or Shift for speed. Only a pink Magnet pulls in distant Drops. Obstacles still cost a heart.',
      ],
      [
        'Passing riders',
        'You can pass through other riders at full speed. Watch the track for barriers and rocks.',
      ],
      [
        'Mystery bubbles',
        'Collect a purple ? on the track. Tap the power-up above Rush or press E to use it.',
      ],
      [
        'Match replays',
        'Save downloads your own highlight as an MP4. Full race lets you watch every rider. Tap the game ID to copy it. Play again returns you to the same lobby with spectators who reserved a seat. The host can adjust CPU riders in YOU VS CPU before pressing Start.',
      ],
      [
        'Lives & points',
        'Race two laps without stopping. Both count. Two hearts per race. Revive at the crash site with a pass or 25 Diamonds. Solo and multiplayer Rank Race finishers earn 5, 4, 3, 2 or 1 PTS in order. Three Diamonds appear along the course in multiplayer Rank Race. Each goes to the first player to touch it. An Out costs 2 leaderboard PTS and 6–24 RP. Both stop at zero.',
      ],
      [
        'Rank XP',
        'Solo finishes earn 18, 12, 8, 4 or 2 RP in order. In multiplayer the top three earn 18, 12 and 8 RP, fourth and fifth lose 4 and 6 RP plus a penalty from Gold up. An Out costs 6 RP through Silver, then 9, 12, 15, 18 or 24 RP. Climb from V to I. At Summit only first place earns a star, solo or with friends.',
      ],
      [
        'Daily Drops',
        'Open Shop and choose Daily under the character. Claim every day before midnight UTC. A missed day restarts the streak. Day 6 adds 1 Diamond to 50 Drops. Day 7 adds 3 Diamonds to 75 Drops.',
      ],
      [
        'Free spin',
        'Spin every eight hours. Drops have a 92% chance. One Diamond has a 3% chance, two Diamonds have a 1% chance and each of the four exclusive items has a 1% chance.',
      ],
      [
        'Endless',
        'Five seconds to start. Four linked worlds. The pace rises and the gaps tighten. Keep your Drops and XP. No leaderboard points.',
      ],
    ]
      .map(([a, b]) => '<div><b>' + a + '</b><small>' + b + '</small>'+(a==='Mystery bubbles'?bubbleGuide():'')+'</div>')
      .join('') + btn('play', 'Play', 'main'),
  );
}
function settings() {
  const scrolled=modal==='settings'?$('content').scrollTop:0;
  box('settings','Settings',settingsPanel());
  $('content').scrollTop=scrolled;
  for (let k of ['music', 'sound']) {
    $('v' + k).oninput = (e) => {
      prefs[k + 'Volume'] = Number(e.target.value);
      txt('vol' + k, prefs[k + 'Volume'] + '%');
      write('settings', prefs);
      if (k === 'music' && music) music.volume = prefs.musicVolume / 100;
      if (k === 'sound' && soundBus) soundBus.gain.value = prefs.sound ? prefs.soundVolume / 72 : 0;
    };
    if (k === 'sound') $('vsound').onchange = () => tone(660, 0.16);
  }
}
function about() {
  box(
    'about',
    'Backed by Builders',
    '<h3>Lofi Flurry Rush</h3><p>An independent mini-game for CLAY Hackathon III, hosted by Lofi the Yeti. Ride from the Himalayas to the lake and collect clean water for the Flurry.</p><div class="row"><div>AlphaCity<small>Listed CLAY hackathon partner</small></div></div><p>Sui Shuffle turns a public Sui checkpoint and the UTC date into a course everyone on this host can ride.</p>' +
      seedBox() +
      '<small>The event highlights Sui, Walrus and DeepBook. This game uses read-only Sui data. Drops are game points with no token value. Optional currency packs require a configured server. No endorsement is claimed.</small>' +
      btn('route-2', 'See the four courses', 'main') +
      buttons(
        btn('film', icon('play') + ' <span>First Light<small>The Last Muffin · 1:24</small></span>'),
        btn('licenses', 'Credits & licenses', 'minor light'),
      ),
  );
}
let ac, music;
let soundBus;
function initAudio() {
  if (!ac)
    try {
      ac = new AudioContext();
      ac.addEventListener('statechange',()=>{if(ac.state==='running')playVisibleInvite()});
      soundBus = ac.createGain();
      soundBus.connect(ac.destination);
      soundBus.gain.value = prefs.sound ? prefs.soundVolume / 72 : 0;
    } catch {}
  if (ac?.state === 'suspended') ac.resume();
}
function tone(f, d = 0.14, type = 'sine', amp = 0.07, delay = 0, end = 0) {
  if (!ac || !prefs.sound) return;
  let o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (end) o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(amp, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(soundBus);
  o.start(t);
  o.stop(t + d + 0.02);
}
function ding() {
  [523, 659, 784, 1047].forEach((n, i) => tone(n, 0.42, 'sine', 0.078, i * 0.09));
}
// A single short crowd sample, synthesized once and routed through the SFX bus.
let claps=null;
function victorySound(){
  if(!ac||!prefs.sound)return;
  [392,523,659,784,1047].forEach((hz,i)=>{
    const at=[0,.105,.21,.36,.56][i];
    tone(hz,i===4?1.15:.44,'triangle',.125,at);
    tone(hz*1.5,.48,'sine',.042,at+.045);
  });
  if(!claps){
    const rate=ac.sampleRate;
    claps=ac.createBuffer(2,Math.ceil(rate*3.35),rate);
    const l=claps.getChannelData(0),r=claps.getChannelData(1);
    // Several independent palms with an early reflection and a short hall tail.
    for(let person=0;person<38;person++){
      const stereo=Math.random(), pace=.21+Math.random()*.26, pitch=700+Math.random()*1400;
      for(let t=.025+Math.random()*.31;t<2.94;t+=pace*(.86+Math.random()*.3)){
        const offset=Math.floor(t*rate),amp=(person<6?.46:.2)*(.52+Math.random()*.7)*Math.min(1,t*9,(3-t)*1.7);
        let prev=0;
        for(let j=0;j<rate*.128;j++){
          const s=j/rate,n=Math.random()*2-1;
          const grain=(n*.7-prev*.44+.34*Math.sin(6.283*pitch*s))*Math.exp(-s*50);
          const pulse=amp*(grain+(s>.009?.42*n*Math.exp(-60*(s-.009)):0));
          prev=n;l[offset+j]+=pulse*(1-stereo*.73);r[offset+j]+=pulse*(.27+stereo*.73);
        }
      }
    }
    for(const arr of [l,r])for(let i=0;i<arr.length;i++){
      arr[i]=.74*Math.tanh(1.45*(arr[i]+(arr[i-Math.floor(rate*.081)]||0)*.27+(arr[i-Math.floor(rate*.161)]||0)*.16));
    }
  }
  const crowd=ac.createBufferSource();
  crowd.buffer=claps;crowd.connect(soundBus);crowd.start();
}
function beep(seconds){
  if(seconds>5||seconds<0)return;
  if(!seconds){tone(1047,.41,'triangle',.14);tone(1568,.32,'sine',.06,.09)}
  else tone(660+(5-seconds)*44,.18,'sine',.10);
}
const album = ['@@tune0@@', '@@tune1@@', '@@tune2@@', '@@tune3@@'];
let track = -1;
function musicStart(watchMap) {
  if (raceLock.open || gameUpdate.open || document.hidden || !prefs.music || paused || !$('film').hidden) {
    music?.pause();
    return;
  }
  let id = mode === 'watch' ? (Number.isInteger(watchMap)?watchMap:Math.max(0,track)) :
    (mode === 'run'||mode === 'outro') && game ? game.id : mode === 'queue' ? selection : 0;
  if (track !== id) {
    music?.pause();
    music = new Audio(album[id]);
    track = id;
    music.loop = true;
  }
  music.volume = prefs.musicVolume / 100;
  music.play().catch(() => {});
}
function showTip(str, sec = 2, rider=null) {
  if(rider)html('tip',safeText(str)+'<span>'+riderName(rider)+'</span>');
  else txt('tip', str);
  tipTimer = sec;
}
function call(str, sec = 0.72) {
  txt('call', str);
  callTimer = sec;
}
// Live riders, spectators and replays share the same sound bank. Only
// the local rider's effect() updates the HUD and triggers extra particles.
function raceSound(e, combo=0) {
  switch (e) {
    case 'jewel': case 'land': case 'magnet': case 'loot': case 'zone': ding(); break;
    case 'drop': tone([659, 740, 880, 988, 1109, 1319][combo % 6], 0.26); break;
    case 'jump': tone(260, 0.21, 'sine', 0.06, 0, 550); break;
    case 'spin': tone(510, 0.25, 'triangle', 0.064, 0, 920); break;
    case 'down': tone(130, 0.1, 'sine', 0.085, 0, 55); break;
    case 'crash': tone(190, 0.39, 'triangle', 0.21, 0, 35); break;
    case 'rush': tone(130, 0.61, 'triangle', 0.14, 0, 960); break;
    case 'smash': tone(440, 0.19, 'square', 0.028, 0, 72); break;
    case 'pad': tone(360, 0.34, 'triangle', 0.12, 0, 890); break;
    case 'used': tone(950, 0.4, 'sine', 0.08, 0, 110); break;
    case 'frozen': tone(310, 0.31, 'triangle', 0.1, 0, 50); break;
    case 'blocked': tone(960, 0.25); break;
    case 'miss': tone(630, 0.28, 'sine', 0.06, 0, 155); break;
  }
}
function effect(e, v, combo) {
  const s = game;
  raceSound(e,combo??s.combo);
  switch (e) {
    case 'jewel':
      showTip('+1 Diamond',1.4);break;
    case 'drop':
      world.pop(s, e);
      break;
    case 'ramp':
      call('BIG AIR!');
      showTip('Jump again to spin!', 1.1);
      break;
    case 'land':
      call('360°!');
      world.pop(s, e);
      break;
    case 'crash':
      call('OUCH!');
      world.pop(s, e);
      showTip('Jump red barriers or steer around', 1.6);
      break;
    case 'close':
      call('CLOSE! +70', 0.48);
      break;
    case 'clear':
      call('CLEAN! +120', 0.61);
      break;
    case 'rush':
      call('RUSH!', 1);
      world.pop(s, e);
      break;
    case 'smash':
      world.pop(s, e);
      break;
    case 'pad':
      call('BOOST!');
      break;
    case 'magnet':
      call('MAGNET!');
      break;
    case 'loot':
      showTip(Core.loot[v] + ' · ' + Core.desc[v], 2.6);
      world.pop(s, 'drop');
      break;
    case 'zone':
      musicStart();
      showTip(C[v].name + ' · ' + fmt(s.d) + ' m', 3);
      break;
    case 'used': {
      let [id, ids] = v;
      call(Core.loot[id] + '!');
      world.pop(s, 'land');
      if (id <= 3||id>=6) world.fire(id, ids);
      if (id < 3||id===6||id===7) showTip('Target · ',1.4,room.roster[ids[0]]);
      break;
    }
    case 'frozen':
      world.fire(v[0], [v[1]], true);
      showTip(Core.loot[v[0]]+' from ',1.7,room.roster[v[1]]);
      break;
    case 'blocked':
      showTip('Attack blocked!', 1);
      break;
    case 'miss':
      world.fire(v, [-1]);
      showTip('Item released · No target', 1.3);
      break;
    case 'finalLap':call('FINAL LAP!');showTip('Lap 2 of 2 · Race to the finish',2);break;
    case 'backOnBoard':call('REVIVED');break;
    case 'finish':
      break; // Complete plays the finish cue once after local or network verification.
  }
}
function updateHud(dt) {
  let s = game,
    place = Core.place(s, all);
  txt(
    'pace',
    s.endless
      ? 'ENDLESS · STAGE ' + (1 + Core.tier(s.d))
      : ['1st','2nd','3rd','4th','5th'][place-1]+' / '+all.length+'  ·  LAP '+(s.lastLap?2:1)+'/2',
  );
  txt('watch', clock(s.t-(s.launchAt||0)));
  updateRacerPins();
  if(ready<=0&&hosted)paintLatency();
  txt('meters', fmt(s.d) + (s.endless ? ' m' : ' / ' + fmt(s.c.len) + ' m'));
  $('dist').style.width = (s.endless ? (s.d % Core.SEG) / Core.SEG : s.d / s.c.len) * 100 + '%';
  let hearts = s.lives + '-' + s.endless;
  if ($('lives').dataset.n !== hearts) {
    $('lives').dataset.n = hearts;
    $('lives').setAttribute('aria-label',Math.max(0,s.lives)+' hearts remaining');
    html(
      'lives',
      Array.from(
        { length: s.endless ? 1 : 2 },
        (_, i) => '<i class="' + (i < s.lives ? '' : 'lost') + '">' + icon('heart') + '</i>',
      ).join(''),
    );
  }
  reviveBar(s);
  updatePickupPanel(s);
  txt('power', s.rush ? (s.rush / 60).toFixed(1) + 's' : s.charge === 15 ? 'GO!' : s.charge + '/15');
  $('charge').style.width = (s.rush ? s.rush / 255 : s.charge / 15) * 100 + '%';
  $('turbo').classList.toggle('ready', !!s.rush || s.charge === 15);
  txt(
    'streak',
    s.frost
      ? 'FROST!'
      : s.ward > 96
        ? 'GUARD'
        : s.mag
          ? 'MAGNET ' + Math.ceil(s.mag / 60) + 's'
          : s.combo >= 4
            ? s.combo + ' CHAIN'
            : '',
  );
  if ((tipTimer -= dt) <= 0) txt('tip', '');
  if ((callTimer -= dt) <= 0) txt('call', '');
  if (ready > 0) {
    displayLineup(ready);
    let q = Math.min(10, Math.ceil(ready));
    if (!stageTick || q<stageTick) {
      beep(q);
      stageTick=q;
      $('call').classList.toggle('lastFive',s.endless&&q<=5);
    }
    if(s.endless)txt('call', q);
  }
}
// Keep the physics server in charge of obstacles, pickups, clocks and finishes.
// Predict only movement between replies and replay any unacknowledged button edges.
let edgeId=0,unacked=[],wakeSync=null,receivedAt=0;
function sendEdge(mask){
 if(!mask||unacked.length>=16)return;
 unacked.push([++edgeId,Math.max(1,Math.floor((performance.now()-matchStart)*.06)+1),mask]);
 wakeSync?.();
}
const motionCache=new WeakMap();
function networkStep(dt){
 const now=performance.now();
 const visible=game.taken?.slice();
 let gems=game.gemMask||0;
 if(held&&game.t>=repeatAt&&!modal){sendEdge(held);repeatAt=game.t+14}
 for(const s of all){
   const base=s.goal;
   if(!base||s.done)continue;
   const lead=s===game?unacked:null;
   // Keep a per-snapshot cursor. Recompute only when a new tap arrives,
   // keeping the visual prediction continuous through retransmissions.
   // Advance on the shared race clock. A late reply must not wind back a
   // jump or shift the rider by half the latest round trip.
   const frames=Math.min(78,Math.max(lead?.length||0,Math.floor((now-matchStart)*.06)-base.t));
   const edge=lead?.at(-1)?.[0]||0;
   let prediction=motionCache.get(base);
   if(!prediction||frames<prediction.n||prediction.edge!==edge){
     // Use immutable track data for ramps, boosts and slowing obstacles.
     // Only animation and motion are predicted. Rewards come from the server.
     const v=room.circuit&&room.rules>=2
       ?Core.resumeCircuit(room,s.slot,{...s,...base})
       :{...base,c:s.c,list:[],idx:0};
     if(v.taken)v.taken=v.taken.slice();
     prediction={n:0,applied:0,edge,v};motionCache.set(base,prediction);
   }
   const v=prediction.v;
   for(let n=prediction.n;n<frames;n++){
     let bits=0;
     const next=prediction.applied;
     if(lead&&next<lead.length&&(lead[next][1]<=v.t+1||frames-n<=lead.length-next)){
       bits=lead[next][2];prediction.applied++;
     }
     if(v.c.jewels){v.gemPrevD=v.d;v.gemPrevX=v.x}
     Core.tick(v,bits);
     if(v.c.jewels)Core.gemCrossings([v],room.roster,()=>{});
   }
   prediction.n=frames;
   if(visible&&v.taken)for(let k=0;k<v.taken.length;k++)visible[k]|=v.taken[k];
   gems|=v.gemMask||0;
   const ease=1-Math.exp(-dt*(s===game?38:23)),error=v.d-s.d;
   // Smooth packet jitter without moving a rider backwards for small corrections.
   if(error>=0||error< -2.5)s.d+=Math.abs(error)>12?error:error*ease;
   s.x=Core.clamp(s.x+(v.x-s.x)*ease,-4.8,4.8);
   s.y+=(v.y-s.y)*ease;
   s.bump=v.bump||0;s.v=v.v;s.lane=v.lane;s.spin=v.spin;s.total=v.total;s.air=v.air;s.t=Math.max(s.t,v.t);
   if(s===game&&room.circuit&&room.rules>=2){
     s.pickD=v.pickD;s.pickX=v.pickX;s.bubbleD=v.bubbleD;s.bubbleX=v.bubbleX;
   }
 }
 game.predictedTaken=visible;
 game.predictedGems=gems;
}
function peers() {
  return all.filter((s) => s !== game).map((s) => ({ ...s, ...room.roster[s.slot] }));
}
function move(bits) {
  if(mode==='run'&&!paused&&ready<=0&&!modal&&(!game?.bump||game.rules>=5)){
    if(swipeTimer)hideSwipeGuide();
    if(netRun)sendEdge(bits);else input|=bits;
  }
}
function keys() {
  if (modal && netRun) return 0;
  if (held && game.t >= repeatAt) {
    input |= held;
    repeatAt = game.t + 14;
  }
  let mask = input;
  input = 0;
  return mask;
}
let rescueIntent=null,askRevive=false;
function reviveBar(s){
 const bar=$('reviveBar');
 if(!s.down){bar.hidden=true;askRevive=false;bar.dataset.state='';return}
 const pass=profile.revives>0,cost=pass?'1 revive pass':'25 Diamonds',n=Math.ceil(s.down/60);
 const state=[n,askRevive,pass,!!rescueIntent].join();
 if(bar.dataset.state===state)return;
 bar.hidden=false;bar.dataset.state=state;
 bar.innerHTML='<small>'+fmt(s.d)+' m · '+n+'s left</small>'+(rescueIntent?'<b>Restoring rider…</b>':askRevive?
   '<b>Spend '+cost+' to restart here with one heart?</b>'+buttons(btn('rescue-no','Cancel','minor light'),btn('rescue-go','Confirm','main')):
   buttons(btn('rescue-pass','Spectate','minor light'),pass||profile.diamonds>=25?btn('rescue-ask','Revive · '+cost,'main'):'<small>Revive costs 25 Diamonds</small>'));
}
async function requestRevive(choice){
 if(mode!=='run'||!game.down||rescueIntent)return;
 if(choice==='no'||choice==='ask'){askRevive=choice==='ask';return}
 if(choice!=='pass'&&(!askRevive||choice!=='go'))return;
 rescueIntent={fell:game.fell,pay:choice==='pass'?'pass':profile.revives?'ticket':'diamond'};
 if(netRun){wakeSync?.();return}
 const ticket=session;
 paused=true;reviveBar(game);
 try{
   await verify();
   if(ticket!==session)return;
   const r=await api('verify',{id:room.id,until:game.t,log:[],rescue:rescueIntent});
   if(ticket!==session)return;
   accept(r);Core.advance(all,room.roster,[r.mask],(r,e,v)=>{if(r===game)effect(e,v)});
   if(game.done){$('reviveBar').hidden=true;complete()}
 }finally{if(ticket===session){paused=false;rescueIntent=null;last=performance.now()}}
}
function verify(final = false) {
  let data = { id: room.id, until: game.t, log: record, final };
  record = [];
  lastSent = game.t;
  unverified.push(...data.log);
  const ticket=session;
  batch = batch.then(() => ticket===session?api('verify', data):undefined).then(result=>{
    if(ticket===session)unverified=unverified.filter(([t])=>t>=data.until);
    return result;
  });
  if (!final) batch.catch((e) => notify(e.message));
  return batch;
}
function simulate() {
  let s = game,
    op = s.down?0:keys();
  if (op) record.push([s.t, op]);
  let was = s.charge;
  Core.advance(all, room.roster, [op], (a, e, v) => {
    if (a === s) effect(e, v);
  });
  if (was < 15 && s.charge === 15) {
    ding();
    showTip(touchRider()?'Rush ready! · Swipe down or tap Rush':'Rush ready!  ·  Q or tap Rush', 2);
  }
  if (s.t===1 || s.t - lastSent >= 120) verify();
  if (!profile.wins && s.t === 12) showTip(touchRider()?'Swipe to steer · Tap to jump':'← → to carve   ·   Space to jump', 1.36);
  if (s.done) complete();
}
let hudElapsed=0,trackPending=false,trackPrimed=false;
function buildTrack(){
  const rider=room.roster[me];
  world.start(game,rider.kit,prefs.low,rider.hideScarf,rider.moves);
  trackPending=false;
}
function step(dt) {
  if (mode !== 'run' || paused) return;
  if (ready > 0) {
    ready = netRun ? Math.max(0, (matchStart - performance.now()) / 1000) : Math.max(0, ready - dt);
    if (!ready) {
      displayLineup(0);
      call('GO!', 0.54);
      scheduleSwipeGuide();
      $('call').classList.remove('lastFive');
      beep(0);
      acc = 0;
    }
  } else if (netRun) {
    networkStep(dt);
  } else {
    acc += dt;
    while (acc >= 1 / 60 && !game.done) {
      simulate();
      acc -= 1 / 60;
    }
  }
  if(mode!=='run')return; // complete() now owns the camera and the HUD.
  if(trackPending){
    if(ready>1 && lineupDelay-ready<.15)return;
    try{buildTrack()}catch(e){home();notify(e.message);return}
  }
  hudElapsed+=dt;
  if(hudElapsed>=.031||game.down||ready>0){updateHud(hudElapsed);hudElapsed=0}
  // Warm the course once behind the cards, then leave GPU time for the riders.
  if(ready>1 && !game.endless && $('lineup')){
    if(trackPrimed||lineupDelay-ready<.7)return;
    trackPrimed=true;
  }
  world.draw(game, Math.min(dt,.18), ready, peers(), prefs.reduce);
}
let dueFrame=0;
function frame(now) {
  // Pace 90, 120 and 144 Hz displays without tying the simulation to refresh rate.
  const frameMs=1000/(prefs.low?30:60);
  if(document.hidden||!loaded||raceLock.open||gameUpdate.open){
    last=now;dueFrame=0;requestAnimationFrame(frame);return;
  }
  if(now+.85<dueFrame){requestAnimationFrame(frame);return}
  dueFrame=dueFrame&&now-dueFrame<frameMs*1.5?dueFrame+frameMs:now+frameMs;
  // Solo lineup time follows real frame intervals, including GPU warm-up.
  const loading=mode==='run'&&ready>0&&!netRun&&!game.endless;
  let dt = Math.min(loading?ready:0.18, Math.max(0, (now - last) / 1000));
  last = now;
  if (modal === 'shop' && $('reveal').hidden && !prefs.reduce && !document.hidden) {
    studioTime += dt;
    if(autoRotate && !dragModel) angle += (dt * Math.PI) / 10;
    paint();
  }
    if (loaded && !document.hidden && (mode === 'home'||folded)) {studioFrame(now, dt);carouselFrame(now)}
    else if (loaded && !document.hidden && mode==='finish' && modal==='ladder') carouselFrame(now);
    if ((modal === 'profile' || modal === 'person') && !prefs.reduce && $('reveal').hidden) {
      const p = modal === 'profile' ? profile : viewer?.person;
      if (p && $('profileCanvasHost')) drawProfile(p, now / 1000);
    }
  if(mode==='queue'&&(modal==='queue'||folded))tickLobby(now);
  step(dt);
  requestAnimationFrame(frame);
}
let queueLayout="", autoPasscode=null;
function lobbyRank(p){
  if(!p||p.bot){
    const shield='<svg aria-hidden="true" class="crest" viewBox="0 0 36 32"><path d="M18 2 32 8l-2 13-12 9L6 21 4 8Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>'+
      (p?'<path fill="currentColor" d="M10 11h16v9H10z"/><path stroke="#e0f3ff" stroke-width="3" d="M15 14v3m6-3v3"/>':'<text fill="currentColor" text-anchor="middle" x="18" y="22" font-size="18" font-weight="900">?</text>')+'</svg>';
    return '<small class="slotRank '+(p?'botRank':'openRank')+'">'+shield+'<span>'+(p?'CPU':'?')+'</span></small>';
  }
  const rp=p.rp||0,index=Club.division(rp),[name,,tint]=Club.divisions[index];
  return '<small class="slotRank rankBand band'+index+'" style="--rankTint:'+tint+';--rankInk:'+tint+'">'+crest(index)+'<span>'+safeText(Club.ladder(rp).title)+'</span>'+
    (rp>=Club.summit?'<span class="lobbyStars">'+fmt(Club.stars(rp))+' ★</span>':'')+'</small>';
}
let lobbyClock=null;
function syncLobbyClock(r){
  if(!r.counting){lobbyClock=null;return}
  const now=performance.now(), end=now+Math.max(0,r.ms-Math.min(250,(r.roundTrip||0)/2));
  const old=lobbyClock?.id===r.id&&lobbyClock.start===r.countStart?lobbyClock:null;
  const until=r.now+r.ms, total=r.windowMs||10000;
  // Keep one continuous animation across polling and a rebuilt seat grid.
  if(old&&old.until===until){
    old.end+=Math.max(-75,Math.min(75,end-old.end))*.25;
    return;
  }
  const left=end-now;
  const before=old?.shown??(left+(r.cutMs||0));
  const fast=before-left>300;
  const duration=prefs.reduce||Math.abs(before-left)<300?0:fast?620:400;
  lobbyClock={id:r.id,start:r.countStart,end,until,total,changed:now,before,
    from:old?.fraction??Math.min(1,before/total),duration,fast,spoken:Infinity};
}
function tickLobby(now){
  const c=lobbyClock,badge=$(folded?'miniClock':'waitSecs');
  if(!c||!badge||c.id!==room?.id)return;
  // A small latency correction must not rewind a tick or replay a sound.
  const left=Math.max(0,Math.min(c.left??Infinity,c.end-now)), remaining=Math.ceil(left/1000);
  c.left=left;
  const t=c.duration?Math.max(0,Math.min(1,(now-c.changed)/c.duration)):1;
  const blend=1-(1-t)**2;
  c.shown=c.before*(1-blend)+left*blend;
  c.fraction=Math.min(1,Math.max(0,c.from*(1-blend)+left/c.total*blend));
  $(folded?'miniBar':'waitBar').style.transform='scaleX('+c.fraction.toFixed(5)+')';
  const fast=c.fast&&t<1;
  const panel=$(folded?'lobbyDock':'queueClock');
  panel.classList.toggle('fastCut',fast);
  panel.classList.toggle('closing',remaining<=5);
  // Only the real last five seconds cue audio, never the accelerated digits.
  if(remaining<c.spoken){
    if(folded&&remaining>5)tone(510,.105,'sine',.038);
    c.spoken=remaining;beep(remaining);
  }
  const label=Math.ceil(c.shown/1000)+'s';
  if(badge.textContent!==label)badge.textContent=label;
}
function queueTimer(){
  return '<div id="queueClock"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">'+
    '<path d="M9 2h6M12 3v2m6 2 2-2M12 9v4l3 2"/><circle cx="12" cy="13.5" r="8.5"/></svg>'+
    '<span>Starting in</span><div class="waitTrack" aria-hidden="true"><i id="waitBar"></i></div>'+
    '<strong id="waitSecs" role="timer"></strong></div>';
}
function raceChooser(){
  const rank=Club.division(profile.rp||0);
  const option=(act,image,art,title,kicker,detail)=>'<button data-a="'+act+'" class="routeCard" style="--routePhoto:url('+scenePhotos[image]+')">'+
    '<span class="routeSky">'+art+'</span><span class="routeWords"><small>'+kicker+'</small><b>'+title+'</b><span>'+detail+'</span></span></button>';
  box('raceMode','Choose your race','<div class="routes">'+
    option('rankRace',1,crest(rank),'Rank Race',Club.ladder(profile.rp).title+' · '+rankScoreLabel(profile.rp||0),profile.rp>=Club.summit?'Earn stars and PTS solo or with friends.':'Earn RP and PTS solo or with friends.')+
    option('practice',0,cardArt(profile.kit[2]),'YOU VS CPU','0–4 CPU riders · Drops only','Learn the course without risking your rank.')+
    option('privateRoom',2,icon('riders'),'Custom Race','1–5 riders · Private','Join by code or invitation. No bots or rewards.')+'</div>');
}
let soloNoticeTimer;
function hideSoloNotice(){
  clearTimeout(soloNoticeTimer);
  $('soloNotice').hidden=true;
}
function showSoloNotice(){
  const note=$('soloNotice');
  hideSoloNotice();
  note.hidden=false;
  note.getAnimations().forEach(a=>a.cancel());
  note.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.87},{opacity:0}],
    {duration:4000,fill:'forwards'});
  soloNoticeTimer=setTimeout(hideSoloNotice,4000);
}
let rollingSeat=null;
function mysteryDraw(i){
  const node=document.querySelectorAll('.raceGrid .slot')[i];
  if(!node||prefs.reduce)return;
  const portraits=Core.gear.map((item,n)=>item[1]===2&&n>=10&&item[2]!=null?n:0).filter(Boolean);
  const offset=Math.floor(Math.random()*portraits.length);
  node.classList.add('mysterySeat');
  node.innerHTML='<div class="cpuWheel" role="status" aria-label="Drawing CPU rider">'+
    '<div>'+Array.from({length:8},(_,n)=>face(portraits[(offset+n)%portraits.length])).join('')+
    '<b>?</b></div></div><small>DRAWING</small>';
  rollingSeat=node;
  return new Promise(resolve=>setTimeout(resolve,960));
}
async function lobbyAction(k,i){
  if(mode!=='queue'||!room?.host||modal!=='queue'||room.counting)return;
  if(k==='hostStart'&&Club.needsOpponent(room,room.roster.filter(p=>!p.bot).length)){
    const missing=(room.returnCount||2)-room.roster.filter(p=>!p.bot).length;
    $('soloNotice').querySelector('span').textContent='Need '+missing+' more player'+(missing===1?'':'s')+' to start.';
    showSoloNotice();
    return;
  }
  const token=session,id=room.id;
  busy=true;
  let r;
  const draw=k==='addCpu'&&mysteryDraw(+i);
  try{
    r=await api(k==='hostStart'?'startLobby':'cpuSeat',{id,seat:+i,add:k==='addCpu'});
    if(draw)await draw;
  }finally{
    if(draw){
      rollingSeat=null;queueLayout='';
      if(!r&&token===session&&room?.id===id&&room.phase==='queue')queueView(room);
    }
  }
  if(token===session&&room?.id===id&&room.phase==='queue'&&r.rev>=(room.rev||0)){
    room=r;
    queueView(r);
    if(draw)document.querySelectorAll('.raceGrid .slot')[+i]?.classList.add('cpuDealt');
  }
}

// Keep room ownership, polling and the countdown in play(). Only the panel changes.
let folded=false,exitArmed=0,dockTimer,lobbyDraft='';
function dockStatus(){
  if(!folded||room?.phase!=='queue')return;
  const n=room.roster.length;
  txt('miniLabel',exitArmed?'Tap × again to leave':(room.practice?'YOU VS CPU':room.custom?'Custom Race':'Rank Race')+' · '+n+'/5');
  const dock=$('lobbyDock');
  dock.classList.toggle('warning',!!exitArmed);
  dock.classList.toggle('counting',!!room.counting);
  if(!room.counting){
    txt('miniClock','Return');dock.classList.remove('closing');$('miniBar').style.transform='scaleX(1)';
  }else tickLobby(performance.now());
}
// Reserve a strip when the two sets of header controls would intersect the dock.
// Use local CSS coordinates even in a scaled landscape/home-screen app.
function fitLobbyDock(){
  if(!folded)return;
  const panel=$('home'), header=panel.querySelector('header');
  const scale=panel.getBoundingClientRect().width/panel.offsetWidth;
  const half=$('lobbyDock').offsetWidth/2+10;
  const center=panel.offsetWidth/2;
  const left=panel.getBoundingClientRect().left;
  const blocked=[...header.querySelectorAll('button')].some(btn=>{
    const b=btn.getBoundingClientRect();
    return b.width&&(b.left-left)/scale<center+half&&(b.right-left)/scale>center-half;
  });
  const gap=blocked?Math.min(55,panel.offsetHeight*.11):0;
  panel.style.setProperty('--dock-gap',gap+'px');
  panel.style.setProperty('--dock-scale',String(1-gap/Math.max(1,panel.offsetHeight)));
}
const foldedResize=new ResizeObserver(fitLobbyDock);
function lobbyBackdrop(){
  // Play again can start from the frozen finish camera. Only swap the
  // background here. home() would cancel our seat and end the sync loop.
  show('outro',false);show('world',false);show('hud',false);show('home',true);
}
function foldLobby(on){
  clearTimeout(dockTimer);exitArmed=0;
  folded=on;
  $('playSurface').classList.toggle('inLobby',on);
  show('lobbyDock',on);
  if(on){
    lobbyBackdrop();
    refresh();
    fitLobbyDock();
    foldedResize.observe($('home'));
    lobbyDraft=$('lobbyText')?.value||'';
    $('play').textContent='Return to lobby';
    hideSoloNotice();show('invitations',false);
    dockStatus();
  }else{
    foldedResize.disconnect();
    html('play',icon('play')+'PLAY');
  }
  modal='';modalHistory=[];show('overlay',false);
  $('content').replaceChildren();
}
function returnToRoom(){
  if(!folded||room?.phase!=='queue')return;
  if(modal==='transfer')clearCopyNotice();
  foldLobby(false);
  queueView(room);
  if($('lobbyText'))$('lobbyText').value=lobbyDraft;
  lobbyDraft='';
}
function exitFolded(){
  if(!folded)return;
  if(exitArmed>performance.now()){home();return}
  exitArmed=performance.now()+4000;
  dockStatus();
  dockTimer=setTimeout(()=>{exitArmed=0;dockStatus()},4000);
}
function clearLobbyDock(){
  if(!folded)return;
  if(modal==='transfer')clearCopyNotice();
  foldLobby(false);
  lobbyDraft='';
  clearTimeout(revealTimer);
  rewardLine.length=0;
  show('reveal',false);$('reveal').replaceChildren();
  document.activeElement?.blur?.();
}
function queueView(r) {
  if(rollingSeat?.isConnected)return;
  receiveOffers(r);
  if(r.counting && gameUpdate.open){gameUpdate.close();presentUpdate()}
  syncLobbyClock(r);
  show('minimizeLobby',true);
  if(folded){dockStatus();if(voiceRoom?.id===r.id)voicePoll(r);return}
  const layout=JSON.stringify([r.id,r.host,r.practice,r.counting,r.seats,r.asked,r.custom]);
  if(modal==='queue'&&$('content').querySelector('.roomBanner')&&queueLayout===layout){
    tickLobby(performance.now());syncComms(r);
    if(!r.seatsOnly&&$('queuePals'))refreshQueuePals(r);
    return;
  }
  queueLayout=layout;
  const cpu=r.roster.filter(p=>p.bot).length, count=r.roster.length-cpu;
  const publicRank=!r.practice&&!r.custom&&!r.rematch;
  const waiting=Club.needsOpponent(r,count);
  if(!waiting||r.counting||!r.host)hideSoloNotice();
  const input=$('lobbyText'),draft=input?.value,typing=input&&document.activeElement===input;
  const title=r.rematch?'Rematch · '+safeText(C[r.i].name):r.custom?'Custom Race':r.practice?'YOU VS CPU':'Rank Race';
  const atSummit=profile.rp>=Club.summit;
  const lossTip=atSummit?'Out costs 2 PTS. Win to earn a star.':'Out costs 2 PTS and '+Club.outLoss[Club.division(profile.rp||0)]+' RP.';
  const info=r.rematch?(waiting?'Waiting for all original players.':'Same course · Same opponents'):
    r.practice?'Choose up to four CPU rivals. Earn Drops only.':r.custom?'Solo or up to 5 players · No bots or rewards.':
    count===1?'Solo start in 30s · 10s with 2+ players. Solo finishes earn '+(atSummit?'1–5 PTS. ':'RP and 1–5 PTS. ')+lossTip:
    'Start in 10s · CPU riders fill open seats. Race for points and 3 shared Diamonds. '+lossTip;
  const h='<div class="rosterSide">'+roomBanner(r,title,r.practice?cpu+' / 4 CPU':count+' / '+(r.returnCount||5))+
    '<div class="slots raceGrid">'+Array.from({length:5},(_,i)=>{
      const p=r.seats[i];
      const edit=i>0&&r.practice&&!r.rematch&&r.host&&!r.counting;
      return '<div class="slot '+(p?.bot?'gather':p?.id===profile.code?'mySlot':'')+'">'+
        (p?framed(p)+'<b>'+riderName(p)+'</b>':'<i class="empty">?</i><b>'+(r.rematch?(i<r.returnCount?'Reserved':r.practice||r.custom?'Closed':'CPU'):r.counting?(r.custom||r.practice?'Empty':'CPU'):'Open')+'</b>')+lobbyRank(p)+
        (!i?'<span class="hostBadge">Host</span>':edit?btn((p?'removeCpu-':'addCpu-')+i,p?'Remove':'+ CPU','seatEdit '+(p?'subtract':'')):publicRank&&r.host&&p?btn('kickSeat-'+p.id,'Remove','seatEdit subtract'):'')+
        '</div>';
    }).join('')+'</div>'+
    (r.counting?queueTimer():
      (r.custom&&!r.rematch?privateLobby(r):'')+'<small class="sub">'+info+'</small>'+
      (!r.host?'<p class="sub">Waiting for '+riderName(r.roster[0])+' to start.</p>':''))+
    '</div><div class="actionSide">'+(r.practice?'':commsPanel())+
    (r.host?'<div class="queueActions">'+(r.counting?btn('stopStart','<i class="stopMark" aria-hidden="true"></i>Cancel','minor light'):
      waiting?'<button data-a="hostStart" class="main needsRider" aria-label="Start" aria-describedby="soloNotice">'+icon('lock')+'Start</button>':btn('hostStart',icon('play')+'Start','main'))+'</div>':'')+
    (r.counting||r.practice||r.rematch||count>=5?'':'<div id="queuePals"></div>')+'</div>';
  if(modal!=='queue')box('queue','Race lobby',h);
  else {
    const top=$('content').scrollTop;
    html('content',h);
    $('content').scrollTop=r.counting?0:top;
  }
  if($('lobbyText')&&draft!=null){$('lobbyText').value=draft;if(typing)$('lobbyText').focus({preventScroll:true})}
  if($('queuePals'))refreshQueuePals(r);
  refreshInviteButtons();
  tickLobby(performance.now());syncComms(r);
  paintLatency(true);
}
async function stopStart(){
  if(!room?.host||room.endless||!(room.counting||modal==='mapdraw'))return;
  busy=true;
  const id=room.id;
  const r=await api('stopStart',{id,rev:room.rev});
  if(room?.id!==id||room.rev>r.rev)return;
  if(room.phase==='queue'){
    room=r;queueView(r);
  }else backToLobby(r);
}
function backToLobby(r){
  serverInRace=false;
  raceNotice();
  hideSwipeGuide();
  $('lineup')?.remove();
  show('hud',false);show('world',false);show('home',true);
  paused=false;game=null;modal='';mode='queue';room=r;wakeSync=null;
  play(false,null,null,!!r.practice,null,{},r);
}
async function play(endless = false, exact = null, inviteId = null, practice = false, rematch = null, custom = {},resumed=null) {
  const switching=(practice||custom.freshRank||exact) && mode==='queue' && modal==='queue' && room?.phase==='queue';
  if (!loaded || !profile.member || (!resumed&&((mode === 'queue'&&!switching) || mode === 'run' || busy))) return;
  hideSoloNotice();
  if(switching)closeComms();
  if(mode==='finish'){modal='';modalHistory=[];lobbyBackdrop();}
  let token = ++session;
  mode = 'queue';
  initAudio();
  show('invitations', false);
  musicStart();
  box(
    'queue',
    rematch ? 'Rematch' : endless ? 'Endless' : 'Race lobby',
    '<p class="sub">' +
      (endless ? 'One life · Four worlds · No points' : practice ? 'YOU VS CPU · Drops only' : 'Opening the start gate…') +
      '</p>',
  );
  try {
    world ??= mountain();
    let r = resumed || await api('join', { endless, room: exact, practice, rematch,...custom });
    if (token !== session) {
      await api('cancel', { id: r.id });
      return;
    }
    rescueIntent=null;askRevive=false;
    room = r;
    if(!resumed)autoPasscode=custom.createCustom&&custom.pin?{id:r.id,pin:custom.pin}:
      custom.again&&r.custom&&autoPasscode?.id===custom.again?{...autoPasscode,id:r.id}:null;
    if(r.phase==='watch'){
      show('invitations',false);
      r=await joinStands(r,token);
      if(!r||token!==session)return;
      room=r;
    }
    if (inviteId && r.phase === 'queue')
      try {
        await sendRaceInvite(inviteId);
      } catch (e) {
        notify(e.message);
      }
    let socialDue=performance.now()+4200,misses=0;
    while (token === session && r.phase === 'queue') {
      room = r;
      queueView(r);
      await new Promise((done) => setTimeout(done, r.counting?Math.min(700,r.ms+1):850));
      if (token !== session) return;
      // Refresh social suggestions periodically. Other polls only load the
      // current room and seated players, even with many lobbies online.
      const seatsOnly=performance.now()<socialDue;
      let update;
      try{
        update=await api('sync',{id:r.id,seatsOnly});
        misses=0;
      }catch(err){
        if(!/offline|lost|timeout|fetch|network|busy|aborted|failed to load/i.test(err.message)||++misses>3)throw err;
        if(session!==token)return;
        r=room;
        continue;
      }
      if(session!==token)return;
      if(update.seatsOnly)update.friends=r.friends;
      else socialDue=performance.now()+4200;
      r=update;
      if(token===session&&room?.id===r.id&&r.phase==='queue'&&room.rev>r.rev)r=room;
    }
    if (token !== session) {
      api('cancel', { id: r.id }).catch(() => {});
      return;
    }
    if(folded&&lobbyClock?.spoken>0&&lobbyClock.spoken<=5)tickLobby(lobbyClock.end);
    clearLobbyDock();
    show('minimizeLobby',false);
    closeComms();
    room=r;
    if(gameUpdate.open)gameUpdate.close();
    show('invitations',false);
    network.invitations=[];
    raceNotice(true);
    if(!endless){
      if(lobbyClock?.id===r.id&&lobbyClock.spoken>0&&lobbyClock.spoken<=5)tickLobby(lobbyClock.end);
      lobbyClock=null;
      room=r;selection=r.i;musicStart();
      await spinMap(r,token);
      if(token!==session)return;
      r=await api('sync',{id:r.id,inRace:true});
      if(token!==session)return;
      if(r.phase==='queue')return backToLobby(r);
      if(r.start>Club.lineupMs){
        const delay=r.start-Club.lineupMs;
        await new Promise(ok=>setTimeout(ok,delay));
        r.start=Club.lineupMs;
      }
      if(token!==session)return;
    }
    launch(r);
  } catch (e) {
    if (token === session) {
      // The server already removed this rider. A late cancel could leave a fresh rejoin.
      const removed=e.message.startsWith('Removed by host');
      if(removed)room=null;
      home();
      if(removed)await rankDirectory(false);
      if(custom.privateJoin){
        seriesAction('privateRoom');
        if($('roomCode'))$('roomCode').value=exact;
        $('roomPin')?.focus();
      }
      notify(e.message);
    }
  }
}
function launch(r) {
  clearLobbyDock();show('minimizeLobby',false);
  room = r;
  selection = r.i;
  netRun = !r.solo;
  me = r.slot;
  seq = r.resume?r.seq||0:0;
  elapsed = 0;
  batch = Promise.resolve();
  unverified=[];
  lastSent = r.confirmed||0;
  matchStart = performance.now() + r.start - (netRun?Math.min(250,(r.roundTrip||0)/2):0);
  dueFrame=0;hudElapsed=0;edgeId=r.edge||0;unacked=[];receivedAt=0;wakeSync=null;
  all = r.roster.map((_, i) => {
    const state=Core.startState(r,i),saved=r.resume&&r.states?.[i];
    if(saved){
      Object.assign(state,saved);
      if(netRun&&!state.done)state.goal=saved;
    }
    return state;
  });
  game=all[me];
  initTrack();

  record = [];
  paused = false;
  held = acc = input = stageTick = tipTimer = callTimer = 0;
  txt('tip', '');
  txt('call', '');
  $('call').classList.remove('lastFive');
  show('world', true);
  applyDriveMode();
  show('hud', true);
  show('overlay', false);
  show('home', false);
  mode = 'run';
  modal = '';
  modalHistory = [];
  last = performance.now();
  ready = netRun ? Math.max(0, (matchStart - last) / 1000) : Math.max(0, r.start / 1000);
  lastDropTotal=r.resume?game.drops:0;
  dropTally=crowdSeen=0;
  show('dropCounter',false);show('viewNotice',false);show('lootButton',false);delete $('lootButton').dataset.n;
  setupLineup(r);
  // Present the cards before building the 3D course. Keep the server start time.
  trackPending=!game.endless&&ready>1;
  if(!trackPending)buildTrack();
  if(ready<=0)scheduleSwipeGuide();
  musicStart();
  updateHud(0);
  trackPrimed=game.endless||ready<=1;
  if(trackPrimed)world.draw(game, 0.016, ready, peers(), prefs.reduce);
  if (netRun) live(session);
}
// At most one extra request can overtake a pending poll. The extra lane
// carries new taps or recovers a stalled poll. Never queue regular polls.
function live(token) {
  let timer=0,errors=0,serial=0,applied=0,frame=-1,ack=0;
  let lastSentEdge=0,lastRescue=null,lastStart=-Infinity,nextPoll=0;
  const pending=new Map();
  // Back off only on passive traffic. A fresh input or revive always
  // takes the urgent path, independent of room size or a slow DB response.
  const humans=room.roster.filter(p=>!p.bot).length;
  let storageCost=0;
  const active=()=>token===session&&mode==='run'&&!departed;
  function schedule(){
    clearTimeout(timer);
    if(!active()||pending.size>=2)return;
    const urgent=edgeId>lastSentEdge||(rescueIntent&&rescueIntent!==lastRescue);
    const stall=Core.clamp(connectionMeter.delay*2.4,650,1450);
    let due=urgent?lastStart+50:nextPoll;
    if(!urgent&&serial>applied&&pending.has(serial))
      due=Math.max(due,pending.get(serial)+stall);
    timer=setTimeout(transmit,Math.max(0,due-performance.now()));
  }
  wakeSync=schedule;
  async function transmit(){
    if(!active()||pending.size>=2)return;
    const id=++serial, sent=performance.now();
    pending.set(id,sent);
    lastStart=sent;
    lastSentEdge=edgeId;
    lastRescue=rescueIntent;
    schedule();
    try{
      const r=await api('sync',{id:room.id,after:seq,playing:true,protocol:2,timing:1,rescue:rescueIntent,taps:unacked.map(v=>v.slice())});
      if(!active())return;
      if(r.phase==='queue')return backToLobby(r);
      // Requests can arrive in a different order from the responses. Trust
      // committed frames, not arrival order. A paid revive is never speculative.
      if(!r.reward&&(r.frame<frame||r.seq<seq||r.ack<ack||
        (r.frame===frame&&r.ack===ack&&id<applied)))return;
      const previous=seq;
      frame=r.frame;ack=r.ack||ack;applied=Math.max(applied,id);
      errors=0;seq=r.seq;receivedAt=performance.now();
      if(r.roundTrip)latencySample(r.roundTrip);
      // A snapshot is timestamped after reading the room, before committing.
      // Only compensate the return path. Keep the displayed RTT end-to-end.
      const transit=Math.max(0,(r.roundTrip||0)-(r.readMs||0)-(r.commitMs||0));
      const age=Math.min(800,transit*.5+(r.commitMs||0));
      const offset=receivedAt+r.start-age-matchStart;
      if(ready>.4)matchStart+=Core.clamp(offset,-160,160)*.32;
      else if(!r.reward)matchStart+=Core.clamp(offset,-24,24)*.065;
      if(ack)unacked=unacked.filter(edge=>edge[0]>ack);
      for(let j=0;j<all.length;j++){
        const s=all[j],row=r.rows?Core.unpack(r.rows[j]):r.states[j];
        if(r.taken)row.taken=r.taken;
        const {x,y,d,t}=s,reset=s.practice&&!row.practice;
        if(reset)Object.assign(s,Core.init(room.i,room.seed,j));
        Object.assign(s,row);
        if(!row.done){
          s.goal=row;
          // Preserve the displayed clock between network and render callbacks.
          if(!reset)Object.assign(s,row.bump&&room.rules<5?{t}:{x,y,d,t});
        }
      }
      showCrowd(r.crowd);
      if(r.wallet){profile.diamonds=r.wallet[0];profile.revives=r.wallet[1]}
      if(!game.down)rescueIntent=null;
      else if(r.wallet&&rescueIntent&&rescueIntent.pay!=='pass'&&!(rescueIntent.pay==='ticket'?r.wallet[1]>0:r.wallet[0]>=25)){rescueIntent=null;askRevive=false}
      for(const [number,slot,e,v,tick,combo] of r.events)if(number>previous)effect(e,v,combo);
      if(game.done){
        if(r.reward){$('reviveBar').hidden=true;complete(r)}
        else{home();notify('Disconnected from the heat. No points awarded.')}
        return;
      }
      if(id===serial){
        // Spread passive reads across seats instead of hammering the same
        // room revision in unison. A new control always bypasses this delay.
        storageCost+=.20*(Math.min(420,(r.readMs||0)+(r.commitMs||0))-storageCost);
        const passive=145+me*6+Math.max(0,humans-2)*10+Core.clamp((storageCost-70)*.4,0,65);
        const interval=ready>1.5?1100+me*39:ready>.22?210:unacked.length?80:passive;
        nextPoll=Math.max(sent+interval,receivedAt+10);
      }
    }catch(e){
      if(!active()||id<applied||id<serial)return;
      if(++errors>6||e.message==='Race closed'){home();notify('Lost connection to this race.');return}
      if(errors>=2&&ready<=0){connectionMeter.failed=true;paintLatency(true)}
      nextPoll=performance.now()+Math.min(950,120*errors);
    }finally{
      pending.delete(id);
      if(active())schedule();
    }
  }
  transmit();
}
function home(returnToPanel=false) {
  clearLobbyDock();lobbyClock=null;show('minimizeLobby',false);
  RankMovie.close();
  hideSoloNotice();
  const restore=returnToPanel===true&&mode==='queue';
  if(restore)while(['queue','mapdraw'].includes(modalHistory.at(-1)?.id))modalHistory.pop();
  hideSwipeGuide();
  closeComms();
  $('lineup')?.remove();
  wakeSync?.();
  if (room && mode !== 'finish') api('cancel', { id: room.id }).catch(() => {});
  session++;
  mode = 'home';
  paused = false;
  modal = '';
  if(!restore)modalHistory=[];
  game = null;
  room = null;
  music?.pause();
  held = input = 0;
  show('hud', false);
  show('world', false);
  show('overlay', false);
  show('home', true);
  refresh();
  if(restore&&modalHistory.length)goBack();
  musicStart();
  pulse();
}
function pause() {
  if (mode !== 'run' || paused || modal==='pause') return;
  hideSwipeGuide();
  if (!netRun) {
    paused = true;
    music?.pause();
  }
  held = input = 0;
  box(
    'pause',
    netRun ? 'Live race' : 'Paused',
    '<p class="sub">' +
      game.c.name +
      ' · ' +
      fmt(game.d) +
      ' m</p>' +
      (netRun ? '<p class="livePause">The race continues while this menu is open.</p>' : '') +
      '<div class="driveBox"><h3>Race controls</h3>'+driveSelector()+'</div>' +
      '<div class="resumeRow">'+btn('resume', 'Resume', 'main') +
      (appView()?'':btn('fullview',fullViewActive()?'Exit full view':'Full view','minor fullOption'))+'</div>',
  );
}
function setting(k) {
  if(k==='sound'||k==='music') delete prefs.restoreAudio;
  if(k==='low')prefs.fpsChoice=true;
  prefs[k] = !prefs[k];
  if (k === 'sound' && soundBus) soundBus.gain.value = prefs.sound ? prefs.soundVolume / 72 : 0;
  write('settings', prefs);
  musicStart();
  refresh();
  if (modal === 'settings') settings();
}

async function action(a) {
  if(raceLock.open||gameUpdate.open)return;
  if(RankMovie.busy)return RankMovie.start();
  const answering=/^(accept|decline|yesTeam|noTeam)-/.test(a);
  if (!$('reveal').hidden&&!answering) {
    if (a === 'gotit' || a === 'close') dismissGift();
    return;
  }
  if (!loaded || busy || mode === 'outro'||mode==='review') return;
  initAudio();
  let [k, i] = a.split('-'),
    j = +i;
  if(k==='minimizeLobby'&&modal==='queue'&&room?.phase==='queue')return foldLobby(true);
  if(folded){
    if(k==='exitDock')return exitFolded();
    if(['play','restoreLobby','endless','racewith','joinroom','rankRace','joinRank','practice','join'].includes(k))return returnToRoom();
    if(['film','guide','watchrace','highlight','savemp','myclip','lookupgame','logout'].includes(k))return notify('Leave your lobby to do this.');
  }
  if(rushAndroid && ['pack','guide','checkout','coin','copyaddress','activeOrder','myorders','order','paymentThread','deskQueue'].includes(k))return;
  if (a !== 'sound' && a !== 'play') tone(520, 0.105, 'triangle', 0.045, 0, 790);
  try {
    if(parcelActions.has(k))return await parcelAction(k,i,a);
    if(seriesActions.has(k))return await seriesAction(k,i);
    if(plusActions.has(k))return await moreAction(k,i);
    if(k==='lockedStyle')return notify('Unlock this collectible first.');
    if(k==='rescue')return await requestRevive(i);
    if(deskActions.has(k))return await deskAction(k,i);
    if (festivalActions.has(k)) return await festivalAction(k,i);
    switch (k) {
      case 'driveMode': return selectDriveMode(i);
      case 'driveNext':
        if(modal!=='driveIntro')return;
        selectDriveMode(prefs.controller||'both');
        modal='';
        if(i==='endless')play(true);else raceChooser();
        break;
      case 'viewSquad': await openProfileSquad(i);break;
      case 'copyrace': await copyRaceID(i);break;
      case 'archive': await raceArchive();break;
      case 'watchrace':case 'highlight':case 'savemp':case 'myclip':case 'lookupgame':
        await raceReview(i||$('findGame')?.value?.trim().toLowerCase(),k==='myclip'?'mine':k==='savemp'?'save':k==='highlight'?'clip':'full');break;
      case 'teamcontrol':case 'teamapply':case 'squadchat':case 'friendschat':
      case 'squads':
      case 'findteam':
      case 'newteam':
      case 'exitteam':
      case 'manage':
      case 'jointeam':
      case 'createteam':
      case 'leaveteam':
      case 'promote':
      case 'kick':
      case 'teamcollect':
        await teamAction(k, i);
        break;
      case 'eventresult':
        if(!folded)home();
        winter();
        break;
      case 'winter':if(!winterOpen())return mission();
        winter();
        break;
      case 'winterplay':
        play();
        break;
      case 'getgift': {
        busy = true;
        accept(await api('winter', { step: j }));
        winter();
        const itemId = Club.badges[j][5];
        if (Club.badges[j][4] === 'Outfit' && gear[itemId]?.[1] === 2)
          takeCharacterGift(Club.badges[j][3], itemId, 'CHRISTMAS CHARACTER UNLOCKED', 'Gift ' + (j + 1) + ' of 5');
        else takeGift(
          Club.badges[j][3],
          holidayArt(j),
          'Christmas · ' + Club.badges[j][4],
          false,
          'Gift ' + (j + 1) + ' of 5',
        );
        break;
      }
      case 'switchCurrency':
        if(modal==='packs'&&!rushAndroid)switchStoreCurrency();
        break;
      case 'packs':
        packages(j);
        if(!rushAndroid && onSite && hasWatch){
          const status=await api('shopstatus');
          if(modal==='packs' && status.tokens!==tokenStore){integrate(status);packages(j)}
          else integrate(status);
        }
        break;
      case 'pack':
        packConfirm(j);
        break;
      case 'payGroup':return showMethods(i);
      case 'coin':
        if(!checkoutEnabled(i))throw Error('Payment method unavailable.');
        if(!$('adult')?.checked){$('adult')?.focus();throw Error('Confirm you are an adult before choosing a payment method.')}
        return await openUsdCheckout(i);
      case 'copyaddress':
        return await copyWalletAddress();
      case 'activeOrder':
        busy=true;
        return await openCase(j,false);
      case 'myorders':
        await transferHistory();
        break;
      case 'order': {
        let o = lastOrders[j];
        if(o.ticket){busy=true;return await openCase(o.ticket,false)}
        chosenPack = o.pack;
        coinView(o.token, o);
        break;
      }
      case 'checkout': {
        if (!$('adult')?.checked) throw Error('An adult must confirm this purchase.');
        busy = true;
        let res = await api('checkout', { pack: j, adult: true });
        if (!res.url?.startsWith('https://checkout.stripe.com/'))
          throw Error('Checkout unavailable.');
        location.assign(res.url);
        break;
      }
      case 'signin':
        loginForm();
        break;
      case 'legacy':
        box(
          'legacy',
          'Older account',
          '<input id="code" placeholder="Private rider code" autocomplete="off" maxlength="32">' +
            btn('login', 'Sign in', 'main'),
        );
        break;
      case 'authenticate':
        busy = true;
        await sessionLogin(
          await api('signin', { user: $('loginId').value, password: $('pw').value }),
        );
        break;
      case 'create': {
        busy = true;
        await api('requestcode', {
          name: $('username').value,
          email: $('email').value,
          password: $('pw').value,
          ref: $('ref').value,
          device,
        });
        box(
          'verify',
          'Verify email',
          '<p>Enter the six-digit code from your email. It expires in ten minutes.</p><input id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Verification code">' +
            btn('confirm', 'Verify account', 'main') +
            btn('register', 'Back to sign-up', 'minor light'),
        );
        break;
      }
      case 'confirm':
        busy = true;
        await sessionLogin(await api('confirm', { code: $('otp').value.trim() }), true);
        break;
      case 'borders':
        borders();
        if (Club.fresh(profile).length) {
          busy = true;
          accept(await api('seenBorders'));
        }
        break;
      case 'border':
        busy = true;
        accept(await api('border', { border: j }));
        borders();
        break;
      case 'fullview':await toggleFullView();break;
      case 'claimAwards': {
        busy=true;
        const badges=Club.awards(profile).filter(([id])=>id.startsWith('pin')).length;
        const r=await api('claimAwards');
        accept(r);levels();
        const [cash,diamonds]=r.gain;
        const label=[badges?badges+' badge'+(badges===1?'':'s'):'',cash?'+'+fmt(cash)+' Drops':'',diamonds?'+'+fmt(diamonds)+(diamonds===1?' Diamond':' Diamonds'):''].filter(Boolean).join(' · ');
        if(label)takeGift(label,diamonds?lootArt('diamonds'):badges?icon('awards'):lootArt('cash'),'Awards claimed');
        else notify('All caught up');
        break;
      }
      case 'awards':
        levels();
        break;
      case 'newlevel':
        if(!folded)home();
        levels();
        break;
      case 'reward':
        busy = true;
        accept(await api('level', { level: j }));
        levels();
        takeGift('+' + Club.bonus(j) + ' Drops', lootArt('cash'), 'Level ' + j);
        break;
      case 'award':
        busy = true;
        {
          let before = profile.diamonds;
          accept(await api('achievement', { award: i }));
          levels();
          const mark=Club.collectibles.find(v=>v.id===i);
          if(mark)return takeGift(mark.title,pinArt(mark),'Badge collected');
          let amount = profile.diamonds - before;
          takeGift(
            '+' + amount + ' Diamond' + (amount === 1 ? '' : 's'),
            lootArt('diamonds'),
            'Award claimed',
          );
        }
        break;
      case 'rail':
        globalTab = !!j;
        updateRail();
        break;
      case 'search':
        await searchNow();
        break;
      case 'fromchat':
        busy = true;
        accept(await api('friend', { to: i }));
        renderChat();
        notify(network.friends.some((x) => x.id === i) ? 'New friend added' : 'Friend request sent');
        break;
      case 'dm':
        await chat(i);
        break;
      case 'detail':
        detail(j);
        break;
      case 'mute':
        accept(await api('mute', { to: i }));
        await person(i);
        break;
      case 'person':
        if (mode === 'finish') home();
        await person(i);
        break;
      case 'friend':
      case 'unfriend':
      case 'yes':
      case 'no': {
        busy = true;
        accept(await api(['yes', 'no'].includes(k) ? 'respond' : k, { to: i, yes: k === 'yes' }));
        for(const row of [...directoryRows,...hits])if(row.id===i){
          row.friend=network.friends.some(v=>v.id===i);
          row.asked=network.sent?.includes(i);row.incoming=network.requests.some(v=>v.id===i);
        }
        updateRail();
        if (modal === 'person') await person(i);
        else if (modal === 'riders' && $('find').value.trim()) await searchNow();
        else showRiders();
        if (k === 'friend') notify('Following · Friend request sent');
        break;
      }
      case 'joinroom': {
        let p = (await api('person', { to: i, lookupOnly:true })).person;
        if (p?.open) {
          
          play(false, p.room);
        } else notify('Queue closed');
        break;
      }
      case 'racewith':
        play(false, null, i);
        break;
      case 'ask':
        busy=true;
        await sendRaceInvite(i);
        break;
      case 'accept': {
        let v = network.invitations.find((a) => a.room === i);
        if (v) {
          if(!$('film').hidden){$('film').pause();show('film',false);show('endfilm',false)}
          if(!$('reveal').hidden)dismissGift();
          network.invitations=network.invitations.filter(inv=>inv.room!==v.room);
          play(false, v.room);
        }
        break;
      }
      case 'decline':
        accept(await api('decline', { room: i }));
        break;
      case 'wheel':
        wheel();
        break;
      case 'roll':
        busy = true;
        await roll();
        break;
      case 'chat':
        await chat();
        break;
      case 'emojis':
      case 'stickers':
      case 'lobbyStickers':
        openStickers(k);
        break;
      case 'lobbySticker':
        if(modal==='queue'&&$('lobbyTray'))await lobbyPost(j);
        break;
      case 'sticker':
      case 'emoji':
        busy = true;
        await post(k, j);
        break;
      case 'send':
        busy = true;
        if(reviewOwner&&($('chatPhoto')?.files?.length||$('chatLink')?.value.trim()))await shareChat();
        else await post('text', $('chatInput').value);
        break;
      case 'chatShare':
        busy=true;
        await shareChat();
        break;
      case 'chatRemove':
        busy=true;
        await removeChatMessage(i);
        break;
      case 'flag':
        busy = true;
        accept(await api('report', { msg: i, to: chatWith }));
        if (chatWith) showRiders();
        else renderChat();
        notify('Reported and muted');
        break;

      case 'profile':
        await account();
        break;
      case 'profiletab':
        await renderProfileTab(i);
        break;
      case 'register':
        register();
        break;
      case 'invites':
        invites();
        break;
      case 'logout':await leaveGame();return;
      case 'copy':
      case 'link':
        await copyCode(k === 'link');
        break;

      case 'sound':
        if (prefs.sound || prefs.music) {
          prefs.restoreAudio = [prefs.sound, prefs.music];
          prefs.sound = prefs.music = false;
        } else {
          [prefs.sound, prefs.music] = prefs.restoreAudio || [true,true];
          delete prefs.restoreAudio;
        }
        if (soundBus) soundBus.gain.value = prefs.sound ? prefs.soundVolume / 72 : 0;
        $('film').muted = !prefs.music;
        write('settings', prefs);
        musicStart();
        refresh();
        syncRushAlert();
        if (prefs.sound) ding();
        break;
      case 'settings':
        settings();
        break;
      case 'redeemView':return enterPromo();
      case 'redeemSend':return await submitPromo();
      case 'rewardInbox':
        if(modal==='redeem'){busy=true;goBack();await openMail()}
        return;
      case 'guide':
      case 'film':
        if(!$('film').dataset.intro)$('film').dataset.intro=$('film').getAttribute('src');
        $('film').src=k==='guide'?'/checkout.mp4?v=60':$('film').dataset.intro;
        $('film').onerror=()=>{if(!$('film').hidden){action('endfilm');notify('Video unavailable. Check your connection.')}};
        music?.pause();
        show('film', true);
        show('endfilm', true);
        $('film').muted = !prefs.music;
        $('film').volume = prefs.musicVolume / 100;
        $('film').currentTime = 0;
        $('film')
          .play()
          .catch(() => {});
        break;
      case 'endfilm':
        $('film').pause();
        show('film', false);
        show('endfilm', false);
        musicStart();
        break;
      case 'set':
        setting(i);
        break;
      case 'about':
        about();
        break;
      case 'licenses':
        box(
          'licenses',
          'Credits',
          '<p>Lofi Flurry Rush · Independent CLAY entry</p><p>Lofi and Sui references supplied by the entrant. Original game art created with image generation. Music and game world created for this project.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 monospace" id="credits"></pre>',
        );
        txt('credits', $('licenses').textContent);
        break;
      case 'claimMissions': {
        busy=true;
        const claimed=await api('claimMissions');
        accept(claimed);mission();
        if(claimed.gain)takeGift('+'+fmt(claimed.gain)+' Drops',lootArt('cash'),'Missions complete');
        break;
      }
      case 'missions':
        mission();
        break;
      case 'daily':
        rewardPage();
        break;
      case 'collect':
      case 'claim':
        busy = true;
        {
          let before = profile.cash,gemBefore=profile.diamonds;
          accept(await api(k, { task: i }));
          if (k === 'collect') rewardPage();
          else mission();
          if (profile.cash > before)
            takeGift(
              '+' + (profile.cash - before) + ' Drops'+(profile.diamonds>gemBefore?' · +'+(profile.diamonds-gemBefore)+' Diamonds':''),
              lootArt('cash'),
              k === 'collect' ? 'Daily gift' : 'Mission complete',
            );
        }
        break;
      case 'cards':
        nameCards();
        break;
      case 'buycard':
        busy = true;
        accept(await api('card'));
        nameCards();
        takeGift('Change Username Card', lootArt('card'), 'Card received');
        break;
      case 'rename':
        busy = true;
        accept(await api('rename', { name: $('newAlias').value }));
        account();
        notify('Username updated');
        break;
      case 'rotate':
        autoRotate = !autoRotate;
        fit();
        break;
      case 'focus':
        focus = focus === 'full' ? ['board', 'scarf', 'portrait'][gear[item][1]] : 'full';
        angle = focus === 'board' ? 0.31 : focus === 'scarf' ? 0 : 0.42;
        fit();
        break;
      case 'swap':
      case 'inventory':
      case 'browse':
      case 'bag':
      case 'styles':
      case 'stylecat':
      case 'testmove':
      case 'putmove':
      case 'wear':
      case 'remove':
      case 'replaymotion':
        await styleAction(k, j);
        break;
      case 'shopAsk':{
        if(!gear[j]||profile.owned.includes(j))break;
        item=j;fit();const price=gear[j][2],diam=Core.diamond(j),funds=diam?profile.diamonds:profile.cash;
        box('gearReview','Review purchase','<div class="gearReview">'+thumb(j)+'<h3>'+gear[j][0]+'</h3><p>'+rarity(j)+' · '+(diam?gems(price):drop(price))+'</p>'+
          (funds>=price?'<small>Balance after purchase · '+(diam?gems(funds-price):drop(funds-price))+'</small>'+btn('buy-'+j,'Buy & equip','main'):btn('packs-'+Number(diam),'Get '+(diam?'Diamonds':'Drops'),'minor'))+btn('backHome','Cancel','minor light')+'</div>');break
      }
      case 'moveAsk':{
        const m=Club.moveDefs[j];if(!m?.price||profile.styles.includes(j))break;
        showBag(3+m.group,true,j);
        box('moveReview','Review move','<div class="gearReview">'+styleMark(m)+'<h3>'+m.name+'</h3><p>'+m.description+'</p><b>'+(m.coin==='cash'?drop(m.price):gems(m.price))+'</b>'+
         (profile[m.coin]>=m.price?btn('moveBuy-'+j,'Buy & equip','main'):btn('packs-'+Number(m.coin==='diamonds'),'Get currency','minor'))+btn('backHome','Cancel','minor light')+'</div>');break
      }
      case 'moveBuy':goBack();await styleAction('putmove',j);break;
      case 'shop':
        shop();
        break;
      case 'toShop':
      case 'newshop':
        if(!folded)home();
        shop(
          k === 'newshop'
            ? gear.findLastIndex((g) => g[2] !== null && g[1] === 2 && g[4] <= Club.level(profile))
            : undefined,
        );
        break;
      case 'premium':
        shop([81, 89, 73][gear[item][1]]);
        $('catalog').scrollTop =
          $('catalog').querySelector('[data-a="try-' + item + '"]').offsetTop -
          $('catalog').querySelector('button').offsetTop;
        break;
      case 'try':
        if (!gear[j])
          break;
        if (j !== item) matchFrame();
        item = j;
        fit();
        break;
      case 'spin':
        angle += j ? 0.785 : -0.785;
        paint();
        break;
      case 'tab':
        shop(Core.diamond(item) ? [81, 89, 73][j] : profile.kit[j]);
        break;
      case 'unscarf':
        busy = true;
        accept(await api('removeScarf'));
        shop();
        notify('Scarf removed');
        break;
      case 'buy':
        busy = true;
        {
          let bought = !profile.owned.includes(j);
          accept(await api('buy', { item: j }));
          if(modal==='gearReview')goBack();else shop(j);
          if (bought && gear[j][1] === 2)
            takeCharacterGift(gear[j][0], j, 'CHARACTER UNLOCKED', 'Portrait added to your collection');
          else if (bought)
            takeGift(
              gear[j][0],
              thumb(j),
              'Purchased & equipped',
              false,
              gear[j][1] === 2 ? 'Matching portrait unlocked' : 'Added to your collection',
            );
          else notify(gear[j][0] + ' equipped!');
        }
        break;
      case 'riders':
        showRiders();
        break;
      case 'directoryMore':
        loadMoreRiders();
        break;
      case 'claimInvites': {
        busy = true;
        const res = await api('claimInvites');
        accept(res);
        invites();
        takeGift('+' + (350 * res.claimed) + ' Drops · +' + (2 * res.claimed) + ' Diamonds', lootArt('cash'), 'Referral rewards claimed');
        break;
      }
      case 'join':
        select(j);
        play();
        break;
      case 'ladder':
        await ladder();
        break;
      case 'ranks':
        await boards();
        break;
      case 'ptsPast':return pastBoards();
      case 'ptsAt':return boards(j);
      case 'ptsOlder':return pastBoards(j);
      case 'help':
        help();
        break;
      case 'courses':
        courses();
        break;
      case 'prev':
      case 'next':
        select(selection + (k === 'prev' ? -1 : 1));
        break;
      case 'route':
        select(j);
        courses();
        break;
      case 'endless':
        if(firstDriveChoice('endless'))return;
        play(true);
        break;
      case 'rejoinHeat':
        if(mode==='finish'&&modal==='finish'&&room?.id)
          await play(false,null,null,!!room.practice,null,{again:room.id});
        break;
      case 'play':
        if(mode==='finish'){
          const options=room?.custom?{createCustom:true,pin:String(crypto.getRandomValues(new Uint32Array(1))[0]%10000).padStart(4,'0')}:{freshRank:!room?.practice};
          play(false,null,null,!!room?.practice,null,options);
        }
        else if(!firstDriveChoice('race'))raceChooser();
        break;
      case 'rankRace':return await rankDirectory(true);
      case 'refreshRank':return await rankDirectory(false);
      case 'stopStart':return await stopStart();
      case 'newRank':if(modal==='directoryRank')return play(false,null,null,false,null,{freshRank:true});break;
      case 'joinRank':return play(false,i);
      case 'kickSeat':{
        if(!room?.host||modal!=='queue')return;
        busy=true;
        const resp=await api('lobbyKick',{id:room.id,to:i});
        if(room?.id===resp.id&&room.phase==='queue'){room=resp;queueView(room)}
        return;
      }
      case 'audioLobby':case 'micLobby':return await switchVoice(k==='micLobby');
      case 'sayLobby':return await lobbyPost();
      case 'practice':
        await play(false, null, null, true);
        break;
      case 'backHome':
        if(modalHistory.length)goBack();else dismiss();
        break;
      case 'resume':
      case 'close':
        dismiss();
        break;
      case 'pause':
        pause();
        break;
      case 'home':
        home();
        break;
    }
  } catch (e) {
    notify(e.message);
  } finally {
    busy = false;
  }
}
$('film').onended = () => action('endfilm');
document.addEventListener('click', (e) => {
  let a = e.target.closest('[data-a]');
  if(!$('invitations').hidden&&!$('invitations').contains(e.target))return;
  if (a) action(a.dataset.a);
  else if (e.target === $('overlay')) dismiss();
});
let finger = null;
addEventListener('pointerdown', (e) => {
  if(raceLock.open||mode!=='run'||paused||modal||ready>0||e.button!==0)return;
  let b = e.target.closest('[data-k]');
  if (b) {
    move(+b.dataset.k);
    e.preventDefault();
  }else if(!finger&&!e.target.closest('button,a,input,textarea,[data-a]'))finger=[e.clientX,e.clientY,e.pointerId];
});
addEventListener('pointercancel',e=>{if(finger?.[2]===e.pointerId)finger=null});
addEventListener('blur',()=>{finger=null});
addEventListener('pointerup', (e) => {
  if (finger && finger[2] === e.pointerId) {
    // Pointer coordinates already use physical viewport CSS pixels.
    let dx = e.clientX - finger[0],
      dy = e.clientY - finger[1];
    finger = null;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : 2);
    else if (dy < 25) move(4);
    else if (dy > 45) move(8);
  }
});
addEventListener('keydown', (e) => {if(!loaded)return;
  if(!$('invitations').hidden){
    const choices=$('invitations').querySelectorAll('button');
    if(e.key==='Tab'){
      e.preventDefault();
      choices[document.activeElement===choices[0]?1:0]?.focus();
    }else if(!$('invitations').contains(e.target)){
      e.preventDefault();e.stopImmediatePropagation();
    }
    return;
  }
  if (!$('reveal').hidden) {
    if (['Escape', 'Enter', 'Space'].includes(e.code)) dismissGift();
    e.preventDefault();
    return;
  }
  if (!$('film').hidden) {
    if (e.code === 'Escape') action('endfilm');
    return;
  }
  if (e.target.tagName === 'INPUT' && e.code !== 'Escape') return;
  if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'run')) {
    if (modal) dismiss();
    else pause();
    return;
  }
  if (modal || !loaded) return;
  if (mode === 'home' && ['ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) action('swap-' + (e.code === 'ArrowRight' ? 1 : 0));
    return;
  }
  if (mode === 'home' && e.code === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') action('play');
  if (mode !== 'run' || paused) return;
  let k = {
    ArrowLeft: 1,
    KeyA: 1,
    ArrowRight: 2,
    KeyD: 2,
    KeyW: 4,
    ArrowUp: 4,
    Space: 4,
    KeyE: 16,
    ShiftLeft: 8,
    ShiftRight: 8,
    KeyX: 8,
    KeyQ: 8,
    ArrowDown: 8,
  }[e.code];
  if (k) {
    e.preventDefault();
    if (!e.repeat) {
      move(k);
      if (k < 4) {
        held = k;
        repeatAt = game.t + 21;
      }
    }
  }
});
addEventListener('keyup', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) held = 0;
});
addEventListener('blur', () => {
  held = 0;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'run' && !netRun) {
    pause();
    if(ready<=0&&!game.done&&!rescueIntent&&game.t>lastSent)verify();
  }
  if (document.hidden) music?.pause(); else if (loaded){checkOtherTab();musicStart()}
});
for (let el of document.querySelectorAll('[data-i]')) el.innerHTML = icon(el.dataset.i);
html(
  'snow',
  Array.from(
    { length: prefs.low ? 16 : 50 },
    () =>
      '<span style="left:' +
      Math.random() * 118 +
      '%;opacity:' +
      (Math.random() * 0.58 + 0.18) +
      ';animation-delay:-' +
      Math.random() * 10 +
      's;animation-duration:' +
      (5 + Math.random() * 9) +
      's;scale:' +
      (Math.random() * 1.3 + 0.2) +
      '"></span>',
  ).join(''),
);
refresh();
const deskRequest = new URLSearchParams(location.search).get('desk');
if(!rushAndroid&&hosted&&['credits','codes','assistant','stats','replays'].includes(deskRequest)){
 location.replace('/owner?panel='+deskRequest);
}else boot().catch(()=>doorScreen('retry'));
