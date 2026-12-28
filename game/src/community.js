let network = { friends: [], requests: [], invitations: [], top: [], messages: [], ignored: [] },
  mailReady = false,
  timeOffset = 0,
  spinBusy = false;
let directoryRows = [], directoryOffset = 0, directoryTotal = 0, directoryBusy = false, directoryAt = 0;
const pointsLabel = (n) => fmt(n) + (n === 1 ? ' pt' : ' pts');
const safeText = (t) =>
  String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const nowTime = () => Date.now() + timeOffset;
function integrate(r) {
  if(typeof r.ticketStaff==='boolean'&&agentMode!==r.ticketStaff){
    agentMode=!rushAndroid&&r.ticketStaff;
    if(!agentMode&&(modal==='desk'||modal==='ticket')&&deskState()?.staff){dismiss(true);$('content').replaceChildren();notify('Ticket access has changed.')}
  }
  if (r.store) paymentMode = rushAndroid?'off':r.store;
  if ('hasWatch' in r) hasWatch=!rushAndroid&&!!r.hasWatch;
  if ('tokens' in r) {
    tokenStore = !rushAndroid&&!!r.tokens;
    enabledNets = r.networks || [];
  }
  if ('mail' in r) mailReady = r.mail;
  if (r.now) timeOffset = r.now - Date.now();
  if(r.group&&Number.isInteger(r.group.emblem)){
    network.squadEmblem=r.group.emblem;
    network.squadRenameAfter=r.group.renameAfter||0;
  }
  if (r.top) {
    if(!offerTime||r.now>=offerTime){
      offerTime=r.now;
      network=r;
    }else{
      const {invitations,teamInvites,teamSenders,cooldowns}=network;
      network={...r,invitations,teamInvites,teamSenders,cooldowns};
    }
    players = r.players;
  }
}
function framed(p) {
  if(p.picRef&&!p.photo)p={...p,photo:pictureURL(p.picRef)};
  let n = p.border || 0;

  if(n===Club.festiveFrame)return '<i class="rim mintRing">'+face(p.avatar,p.photo)+'</i>';
  if(n>=11)return outfitRing(p,n);
  return '<i class="rim rim' + n + '">' + face(p.avatar, p.photo) + '</i>';
}
function sticker(i) {
  return (
    '<i aria-label="Lofi sticker" class="sticker" style="background-position:' +
    ((i % 4) * 100) / 3 +
    '% ' +
    (Math.floor(i / 4) * 100) / 3 +
    '%"></i>'
  );
}
function welcome(){doorScreen('welcome')}function loginForm(){doorScreen('signin')}function register(){doorScreen('signup')}
function ago(p) {
  if (p.online) return 'Online';
  if (!p.seen) return 'Offline';
  let t = Math.max(0, Math.floor((nowTime() - p.seen) / 60000));
  return (
    'Offline · ' +
    (t < 1
      ? 'just now'
      : t < 60
        ? t + 'm ago'
        : t < 1440
          ? Math.floor(t / 60) + 'h ago'
          : Math.floor(t / 1440) + 'd ago')
  );
}
function listAll() {
  const rows = new Map();
  for (const p of [...players, ...network.friends]) rows.set(p.id, { ...rows.get(p.id), ...p });
  return [...rows.values()].sort(Club.byActivity);
}
let globalTab = true,
  chatWith = '',
  directLog = [],
  viewer = null,
  hits = [],
  lastQuery = '',
  lastSearch = 0;
const unread = (p) => network.unread?.includes(p.id);
const rareKit = (p) =>
  p.kit.some((id, i) => !(p.hideScarf && i === 1) && Core.rare(id)) || p.border >= 7;
function thumb(id) {
  return (
    '<img class="merch t' +
    Core.gear[id][1] + (festivalArt.result[id]?' festiveMerch':'') +
    '" alt="' +
    Core.gear[id][0] +
    '" src="' +
    (winterPortraits[id] || renders[id] || '') +
    '">'
  );
}
function outfitStrip(p) {
  return (
    '<div class="loadout ' +
    (rareKit(p) ? 'luminous' : '') +
    '">' +
    [2, 0, 1]
      .filter((t) => !p.hideScarf || t !== 1)
      .map(
        (t) =>
          '<div>' +
          thumb(p.kit[t]) +
          '<small>' +
          gear[p.kit[t]][0] +
          (Core.speed(p.kit[t]) ? ' · +' + Core.speed(p.kit[t]) + ' km/h' : '') +
          '</small></div>',
      )
      .join('') +
    '</div>'
  );
}
function locationText(p) {
  if (!p.online || p.i < 0) return ago(p);
  return p.activity === 'Endless'
    ? 'Endless'
    : (C[p.i]?.name||'Race lobby') + ' · ' + (p.open ? p.count + '/5' : p.activity);
}
function quick(p) {
  return p.open
    ? btn('joinroom-' + p.id, 'Join', 'pillAction')
    : p.online && (p.i==null||p.i<0)
      ? btn('racewith-' + p.id, 'Invite', 'pillAction')
      : '';
}
function compactRider(p) {
  return (
    '<div class="minirow socialRow"><button data-a="person-' +
    p.id +
    '">' +
    framed(p) +
    '<span><b>' +
    (p.friend ? '★ ' : '') +
    riderName(p) +
    '</b><small class="' +
    (p.online ? 'green' : '') +
    '">' +
    locationText(p) +
    '</small></span></button>' +
    (unread(p) ? btn('dm-' + p.id, icon('chat'), 'pillAction dot') : quick(p)) +
    '</div>'
  );
}
function countPanel() {
  // The server's live list contains other signed-in accounts only.
  const count=globalTab?players.length+Number(connected&&!!profile.member):
    network.friends.filter(p=>p.online).length;
  return '<b class="onlineTotal">'+fmt(count)+' online</b>';
}
let lastInvitationSound='', offerTime=0, inviteTimer=0;
function receiveOffers(r){
  if(!r?.invitations||r.now<offerTime)return;
  offerTime=r.now||0;
  for(const field of ['invitations','teamInvites','teamSenders','cooldowns'])network[field]=r[field];
  refreshInviteButtons();
  paintInvitations();
}
function refreshInviteButtons(){
  clearTimeout(inviteTimer);
  let ticking=false;
  for(const el of document.querySelectorAll('[data-a^="ask-"],[data-a^="racewith-"],[data-a^="squadSend-"]')){
    const id=el.dataset.a.split('-')[1];
    const seconds=Math.ceil(((network.cooldowns?.[id]||0)-nowTime())/1000);
    if(seconds>0){
      ticking=true;
      el.dataset.initial??=el.textContent;
      el.disabled=true;
      el.textContent='Invite · '+Math.min(seconds,10)+'s';
    }else if(el.dataset.initial){
      el.disabled=false;el.textContent=el.dataset.initial;
      delete el.dataset.initial;
    }
  }
  if(ticking)inviteTimer=setTimeout(refreshInviteButtons,300);
}
async function sendRaceInvite(to){
  receiveOffers(await api('invite',{to}));
  if(modal!=='queue')notify('Race invite sent');
}
function paintInvitations(){
  const panel=$('invitations'),inv=network.invitations?.[0],tag=network.teamInvites?.[0];
  const visible=!!(inv||tag)&&loaded&&!raceLock.open&&!gameUpdate.open&&!RankMovie.busy&&
    (mode==='home'||mode==='finish'||(mode==='queue'&&room?.phase==='queue'&&modal==='queue'));
  show('invitations',visible);
  if(!visible){
    if(!inv&&!tag){lastInvitationSound='';panel.dataset.cue=''}
    return;
  }
  const cue=inv?'race-'+inv.room+'-'+(inv.at||inv.from):'squad-'+tag;
  if(panel.dataset.cue!==cue){
    panel.dataset.cue=cue;
    html('invitations',raceInvitation(inv,tag));
  }
  inviteCue(cue);
}
const seenGlobal=new Map(),pendingGlobal=new Map();
function chatIndicator(){
  const last=Math.max(network.globalSeen||0,seenGlobal.get(profile.code)||0);
  $('openChat').classList.toggle('dot',!!network.unread?.length||
    network.messages.some(m=>m.from!==profile.code&&(m.seq||m.at)>last));
}
function markGlobalRead(){
  if(!loaded||modal!=='chat'||chatWith||!$('messages')||document.hidden||
     !$('invitations').hidden||!$('reveal').hidden||raceLock.open||gameUpdate.open)return;
  const m=network.messages.at(-1),code=profile.code;
  if(!m||!code)return;
  const cursor=m.seq||m.at;
  seenGlobal.set(code,Math.max(seenGlobal.get(code)||0,cursor));
  chatIndicator();
  if(cursor<=(network.globalSeen||0)||pendingGlobal.has(code))return;
  pendingGlobal.set(code,cursor);
  api('readGlobal',{message:m.key}).then(r=>{
    if(profile.code===code)network.globalSeen=Math.max(network.globalSeen||0,r.globalSeen||0);
  }).catch(()=>{}).finally(()=>pendingGlobal.delete(code));
}
document.addEventListener('visibilitychange',markGlobalRead);
function raceInvitation(inv,tag){
  const sender=inv||network.teamSenders?.[0]||{name:tag},rp=sender.rp||0,tier=Club.division(rp);
  const rank=Club.ladder(rp).title+(rp>=Club.summit?' · '+fmt(Club.stars(rp))+' ★':'');
  const title=inv?(inv.custom?'Custom Race':'Rank Race'):safeText(tag);
  const action=inv?(inv.custom?'Join the private room without a passcode.':'Join the lobby and race together.'):'Join this squad and race together.';
  return '<section class="racePass tier'+tier+'" data-tier="'+tier+'" role="dialog" aria-modal="true" aria-label="Invitation" style="--ink:'+Club.divisions[tier][2]+'">'+
    '<div class="passArt"><svg viewBox="0 0 400 155" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+
    '<path fill="currentColor" opacity=".48" d="M0 87 49 40 103 95 133 71 178 126 271 82 306 102 365 36 400 77V155H0Z"/>'+
    '<path fill="#e0f8ff" d="M10 78 49 40 86 78 56 59 49 68 42 56ZM319 88 365 36 400 77 368 56 365 67 357 54Z"/>'+
    '<path fill="#0b2556" opacity=".76" d="M0 59 73 127 101 95 188 147 295 106 318 115 400 49V155H0Z"/>'+
    '<path fill="#051738" d="M0 94Q100 149 207 127T400 98V155H0Z"/></svg>'+
    '<small>'+(inv?'RACE INVITE':'SQUAD INVITE')+'</small>'+
    '<div class="passPortrait">'+(tier>=4?'<i aria-hidden="true" class="orbitLines"></i>':'')+framed(sender)+crest(tier)+'</div></div>'+
    '<div class="passBody"><strong>'+safeText(sender.name||'Rider')+'</strong><span>'+safeText(rank)+'</span>'+
    '<div class="passRule"></div><h2>'+title+'</h2><p>'+action+'</p>'+
    buttons(btn(inv?'decline-'+inv.room:'noTeam-'+tag,'Reject','minor light'),btn(inv?'accept-'+inv.room:'yesTeam-'+tag,'Accept','main'))+'</div></section>';
}
function inviteCue(cue){
  if(!cue||lastInvitationSound===cue||document.hidden||raceLock.open||gameUpdate.open||$('invitations').hidden)return;
  if(!prefs.sound){lastInvitationSound=cue;return}
  initAudio();
  if(ac?.state!=='running')return;
  lastInvitationSound=cue;
  [523.25,783.99,1046.5,1318.51].forEach((hz,j)=>{
    tone(hz,j===3?.56:.27,'sine',.112,j*.094);
    tone(hz/2,.2,'triangle',.04,j*.094);
  });
}
function playVisibleInvite(){
  if(loaded&&!$('invitations').hidden)inviteCue($('invitations').dataset.cue);
}
document.addEventListener('visibilitychange',playVisibleInvite);
addEventListener('pointerdown',playVisibleInvite,{capture:true});
function updateRail() {
  if(directoryRows.length&&network.players&&network.now>=directoryAt){
    const online=new Map(network.players.map(v=>[v.id,v]));
    for(const row of directoryRows){
      const active=online.get(row.id);
      if(active)Object.assign(row,active);
      else if(row.online&&network.now-row.seen>7500){row.online=false;row.open=false;row.room=null}
    }
    directoryRows.sort(Club.byActivity);
  }
  let a = network.top,
    b = globalTab ? directoryRows : listAll().filter((v) => v.friend);
  html(
    'leaders',
    a
      .map(
        (p, i) =>
          '<button class="minirow" data-a="' +
          (p.id === profile.code ? 'profile' : 'person-' + p.id) +
          '"><strong>' +
          (i + 1) +
          '</strong>' +
          framed(p) +
          '<b>' +
          riderName(p) +
          '</b><small>' +
          pointsLabel(p.points) +
          '</small></button>',
      )
      .join('') ||
      '<div class="emptyrail">' +
        icon('ranks') +
        '<b>First place is open</b><small>Race a friend to score.</small></div>',
  );
  html(
    'riderList',
    b.map(compactRider).join('') ||
      '<div class="emptyrail">' +
        icon(globalTab ? 'riders' : 'invite') +
        '<b>' +
      (globalTab ? (connected ? 'Loading global riders' : 'No other riders here') : 'Find your crew') +
        '</b><small>' +
      (globalTab ? 'Scroll to browse players. Online riders appear first.' : 'Search by username or add riders in chat.') +
        '</small></div>',
  );
  const rail = $('riderList');
  rail.onscroll = () => {
    if (globalTab && rail.scrollHeight - rail.scrollTop - rail.clientHeight < 120) loadDirectory();
  };
  $('palTab').classList.toggle('active', !globalTab);
  $('allTab').classList.toggle('active', globalTab);
  $('palTab').classList.toggle('dot', !!network.unread?.length);
  $('addPal').classList.toggle('dot', !!network.requests.length);
  txt(
    'friendLabel',
    network.requests.length
      ? 'Requests (' + network.requests.length + ') · Add friend'
      : 'Add friend',
  );
  if (globalTab && profile.member && connected && (!directoryAt || nowTime() - directoryAt > 12000 && !directoryScrolled())) loadDirectory(true).catch(() => {});
  html('activity', countPanel());
  const end=Club.ptsPeriod(Club.ptsRound(serverDay||currentDay())).end;
  $('ptsMini').dataset.seasonEnd=end;
  $('ptsMini').textContent=daysLeft(end);
  paintInvitations();
  refreshInviteButtons();
  chatIndicator();
  updateSpinClock();
}
function relation(p) {
  if (p.incoming || network.requests.some((v) => v.id === p.id))
    return btn('yes-' + p.id, 'Accept') + btn('no-' + p.id, 'Reject', 'minor light');
  if (p.friend) return btn('dm-' + p.id, 'Chat', 'minor ' + (unread(p) ? 'dot' : ''));
  return p.asked ? '<small>Following · Request sent</small>' : btn('friend-' + p.id, 'Add friend');
}
function contact(p, request = false) {
  return (
    '<div class="rider contact"><button class="personBtn" data-a="person-' +
    p.id +
    '">' +
    framed(p) +
    '<span>' +
    riderName(p) +
    '<small>' +
    (request ? 'Pending' : locationText(p)) +
    '</small></span></button>' +
    relation(p) +
    '</div>'
  );
}
function directoryScrolled(){
  return directoryOffset>50&&($('riderList')?.scrollTop>12||$('contacts')?.scrollTop>12);
}
function showRiders() {
  if (modal !== 'riders') {
    hits = [];
    lastQuery = '';
    box(
      'riders',
      'Riders',
      '<div class="composer"><input id="find" maxlength="16" placeholder="Search by username" autocomplete="off">' +
        btn('search', 'Search') +
        '</div><section id="requests"></section><section id="contacts" class="directoryScroll"></section>' +
        buttons(btn('invites', 'Referral rewards', 'minor light'), btn('play', 'Find a race')),
    );
    $('find').onkeydown = (e) => {
      if (e.key === 'Enter') action('search');
    };
    let debounce;
    $('find').oninput = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        if (modal === 'riders') searchNow().catch((e) => notify(e.message));
      }, 250);
    };
  }
  html('requests','<div class="requestTitle">Friend requests <b>'+network.requests.length+'</b></div>'+
    (network.requests.length?'<div class="requestList">'+network.requests.map(v=>contact(v,true)).join('')+'</div>':'<small>No pending requests</small>'));
  if (!lastQuery && connected && (!directoryAt || nowTime() - directoryAt > 12000 && !directoryScrolled())) loadDirectory(true).catch(() => {});
  let entries = lastQuery ? hits : directoryRows;
  const visible = entries.filter((v) => !network.requests.some((r) => r.id === v.id));
  const grouped = (rows) => {
    const on = rows.filter((p) => p.online), off = rows.filter((p) => !p.online);
    return (on.length ? '<small class="directoryLabel">ONLINE</small>' + on.map((p) => contact(p)).join('') : '') +
      (off.length ? '<small class="directoryLabel">OFFLINE</small>' + off.map((p) => contact(p)).join('') : '');
  };
  html(
    'contacts',
    '<small>' +
      (lastQuery
        ? 'Search results'
        : 'Global riders · online first') +
      '</small>' +
      (grouped(visible) ||
        '<p class="sub">' +
          (lastQuery ? 'No more matching riders.' : 'No other riders here yet.') +
          '</p>') +
      (!lastQuery && directoryOffset < directoryTotal ? btn('directoryMore', 'Load more riders', 'minor light') : ''),
  );
  $('contacts').onscroll = () => {
    const el = $('contacts');
    if (!lastQuery && el.scrollHeight - el.scrollTop - el.clientHeight < 100) loadDirectory();
  };
}
async function searchNow() {
  const id = ++lastSearch,
    q = $('find').value.trim();
  if (!q) {
    hits = []; lastQuery = '';
    await loadDirectory(true);
    showRiders();
    return;
  }
  const rows = (await api('search', { q })).rows;
  if (id !== lastSearch || modal !== 'riders') return;
  hits = rows;
  lastQuery = q;
  showRiders();
}
async function loadDirectory(reset = false) {
  if (directoryBusy || !connected || !reset && directoryOffset >= directoryTotal && directoryAt) return;
  directoryBusy = true;
  const oldTop = $('riderList')?.scrollTop || 0;
  try {
    const offset=reset?0:directoryOffset;
    const r = await api('directory', { offset });
    if(!loaded||mode!=='home')return;
    const byCode=new Map((reset?[]:directoryRows).map(v=>[v.id,v]));
    for(const v of r.rows)byCode.set(v.id,v);
    directoryRows=[...byCode.values()].sort(Club.byActivity);
    directoryOffset=offset+r.rows.length;
    directoryTotal = r.total;
    directoryAt = nowTime();
    updateRail();
    if (modal === 'riders') showRiders();
    $('riderList').scrollTop = oldTop;
  } finally { directoryBusy = false; }
}
function loadMoreRiders() { loadDirectory().catch((e) => notify(e.message)); }
const dateOf = (t) =>
  new Date(t).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
function detail(n) {
  const g = viewer.history[n];
  if (!g) return;
  box(
    'detail',
    g.endless ? 'Endless' : C[g.i].name,
    '<small>' +
      dateOf(g.at) +
      ' · ' +
      (g.custom?'Custom Race':g.soloRank?'Solo Rank Race':g.ranked ? 'Ranked' : g.endless ? 'Endless' : g.practice ? 'CPU' : 'Solo race') +
      '</small>' +
      (g.endless?'':'<div class="sub">'+gameIdLabel(g.id)+'</div>'+((reviewOwner||!hosted||g.rows.some(p=>p.id===profile.code))?filmButtons(g.id,g.rows.some(p=>p.id===profile.code)):''))+
      g.rows
        .map(
          (p,index) =>
            '<section class="lineup '+(p.status==='Out'?'didOut ':'') +
            (rareKit(p) ? 'luminous' : '') +
            '"><div class="rider"><strong>' +
            (g.endless ? '' : p.place ? '#' + p.place : p.status) +
            '</strong>' +
            matchPortrait(p) +
            (p.bot
              ? '<div>' + riderName(p) + ' · CPU</div>'
              : btn('person-' + p.id, riderName(p), 'author')) +
            '<small>' +
            fmt(p.d) +
            ' m' +
            (p.status === 'Finish' ? ' · ' + clock(p.t) : '') +
            (Number.isFinite(p.rankAfter)&&p.rankAfter>=Club.summit
              ?(Number.isFinite(p.rankPTS)?' · '+(p.rankPTS>0?'+':'')+p.rankPTS+' PTS':'')+' · '+rankScoreLabel(p.rankAfter)
              :p.soloCredit?' · +'+p.soloCredit+' RP restored':
                Number.isFinite(p.rankPTS)?' · '+(p.rankPTS>0?'+':'')+p.rankPTS+' PTS · '+(p.rankAfter>=p.rankBefore?'+':'')+(p.rankAfter-p.rankBefore)+' RP':'') +
            '</small></div>' +
            '<div class="historyGear">'+(g.endless?'':performanceMedal(p,index))+outfitStrip(p)+'</div>' +
            '</section>',
        )
        .join('') +
      btn('backHome', 'Back to history', 'minor light'),
  );
}
async function person(code){return openRider(code)}
async function chat(to = '') {
  const team=to==='@squad'; if(team&&!profile.squad)throw Error('Join a squad first.');let target=network.friends.find(v=>v.id===to);
  if (to && !team && !target) throw Error('Only friends can use private chat.');
  const messages=team?(await api('teamMessages')).messages:target ? (await api('messages', { to })).messages : [];
  if(chatPhotoPreview){URL.revokeObjectURL(chatPhotoPreview);chatPhotoPreview=''}
  directLog = messages;
  chatWith = to;
  box(
    'chat',
    team?'Squad · '+profile.squad:target ? target.name : 'Chat',
    chatSwitcher(team?'squad':!!target) +
      '<small>' +
      (team?'Members only':target ? 'Friends only' : connected ? 'Shared host' : 'Local browser only') +
      (reviewOwner?' · Game owners can share links and images, and remove messages.':' · Keep personal details private.')+
      '</small><div id="messages"></div><div class="composer"><input id="chatInput" maxlength="100" autocomplete="off" placeholder="Say something nice…">' +
      btn('send', 'Send') +
      '</div>' + (reviewOwner?'<div class="ownerChatTools"><div class="ownerChatFields"><label class="minor light" for="chatPhoto">+ Image</label><input id="chatPhoto" type="file" accept="image/jpeg,image/png,image/webp" hidden><input id="chatLink" type="url" inputmode="url" maxlength="2048" placeholder="https:// link" aria-label="Link to share">'+btn('chatShare','Share preview','minor')+'</div><div id="chatSharePreview" class="chatSharePreview" hidden></div><small>Only game owners can post image and link previews.</small></div>':'')+
      buttons(
        btn('stickers', 'Lofi stickers', 'minor light'),
        btn('emojis', 'Emojis', 'minor light'),
        btn('riders', 'Friends', 'minor light'),
      ) +
      '<div hidden id="tray"></div><small>Tap a name for their profile. Use the flag to report and mute.</small>',
  );
  $('chatInput').onkeydown = (e) => {
    if (e.key === 'Enter') action('send');
  };
  if(reviewOwner){
    $('chatLink').oninput=previewChatShare;
    $('chatPhoto').onchange=previewChatShare;
    previewChatShare();
  }
  renderChat();
}
async function syncMessages() {
  const to = chatWith;
  if (to) {
    const el = $('messages');
    let result;
    try {
      result=await api(to==='@squad'?'teamMessages':'messages',{to});
    } catch (e) {
      if (el === $('messages')) {
        showRiders();
        notify(e.message);
      }
      return;
    }
    if (el !== $('messages') || busy || chatWith !== to) return;
    directLog = result.messages;
  }
  renderChat();
}
function chatBadge(tier){
  if(!Number.isInteger(tier)||!Club.divisions[tier])return '';
  return '<span class="chatRank">'+crest(tier)+Club.divisions[tier][0]+'</span>';
}
// The room reflects the friend being visited. Each message retains its sender's rank.
function themeConversation(log){
  const peer=chatWith && chatWith!=='@squad' && network.friends.find(p=>p.id===chatWith);
  const card=log.closest('article');
  if(!peer){delete card.dataset.peer;delete card.dataset.tier;return}
  const rp=peer.rp||0,tier=Club.division(rp),key=peer.id+'-'+rp+'-'+peer.name;
  if(card.dataset.peer===key&&$('heading').querySelector('.peerRank'))return;
  card.dataset.peer=key;
  card.dataset.tier=tier;
  html('heading','<span class="peerRank">'+crest(tier)+'<span><strong>'+riderName(peer)+'</strong><small>'+safeText(Club.ladder(rp).title)+'</small></span></span>');
}
function renderChat() {
  const log = $('messages');
  if (!log) return;
  themeConversation(log);
  const m = chatWith ? directLog : network.messages;
  let scroll = log.scrollHeight - log.scrollTop - log.clientHeight < 50;
  const h = m
    .map((v) => {
      let mine = v.from === profile.code,
        p = [...network.friends, ...network.requests, ...players].find((x) => x.id === v.from);
      const tier=chatWith==='@squad'?null:v.tier??Club.division((mine?profile:p)?.rp||0);
      const badge=chatBadge(tier);
      let add = !mine && !chatWith && !p?.friend && !p?.asked && !network.sent?.includes(v.from);
      return (
        '<div class="msg'+(badge?' rankMessage tone'+tier:'')+'">' +
        btn('person-' + v.from, framed(mine ? profile : p || v), 'chatPortrait') +
        '<div>' +
        (badge?'<div class="chatBy">':'')+btn('person-' + v.from, riderName(v), 'author') +
        (badge?badge+'</div>':'') +
        (v.type === 'sticker'
          ? sticker(v.value)
          : v.type === 'emoji'
            ? '<span class="emote">' + Club.emoji[v.value] + '</span>'
            : v.type==='share'
              ? chatShareCard(v)
              : safeText(v.value)) +
        '</div>' +
        (add ? btn('fromchat-' + v.from, p?.incoming ? 'Accept' : '+ Friend', 'pillAction') : '') +
        (reviewOwner
          ? '<button class="chatDelete" title="Remove message" aria-label="Remove message" data-a="chatRemove-' + safeText(v.key) + '">×</button>'
          : mine
          ? ''
          : '<button title="Report and mute" aria-label="Report and mute" data-a="flag-' +
            v.key +
            '">⚑</button>') +
        '</div>'
      );
    })
    .join('');
  if (log.dataset.last !== h) {
    log.dataset.last = h;
    log.innerHTML = h || '<div class="sub">' + sticker(8) + '<p>Start the conversation</p></div>';
    if (scroll || m.at(-1)?.from === profile.code) log.scrollTop = log.scrollHeight;
  }
  if (!chatWith) {
    markGlobalRead();
  } else {
    network.unread = network.unread?.filter((v) => v !== chatWith) || [];
    updateRail();
  }
}
let chatPhotoPreview='';
function chatShareCard(v){
  const to=chatWith||'',photo=v.photoRef&&/^[a-f0-9-]{36}$/.test(v.photoRef)
    ?'<img class="chatSharedPhoto" loading="lazy" alt="Image shared by a game owner" src="/api/chatImage?'+new URLSearchParams({ref:v.photoRef,to})+'">':'';
  let link='';
  try{if(v.link){const safe=Club.chatURL(v.link),host=new URL(safe).hostname;link='<a class="chatLinkPreview" href="'+safeText(safe)+'" target="_blank" rel="noopener noreferrer"><b>'+safeText(host)+'</b><span>'+safeText(safe)+'</span></a>'}}catch{}
  return '<div class="chatShareCard">'+photo+link+(v.value?'<p>'+safeText(v.value)+'</p>':'')+'</div>';
}
function previewChatShare(){
  const box=$('chatSharePreview'),input=$('chatLink'),file=$('chatPhoto');
  if(!box)return;
  if(chatPhotoPreview){URL.revokeObjectURL(chatPhotoPreview);chatPhotoPreview=''}
  const chosen=file?.files?.[0];
  if(chosen&&['image/jpeg','image/png','image/webp'].includes(chosen.type))chatPhotoPreview=URL.createObjectURL(chosen);
  let link='';
  try{if(input?.value.trim()){const url=Club.chatURL(input.value.trim());link='<a class="chatLinkPreview" href="'+safeText(url)+'" target="_blank" rel="noopener noreferrer"><b>'+safeText(new URL(url).hostname)+'</b><span>'+safeText(url)+'</span></a>'}}catch{link='<small class="chatLinkWarning">Enter a public HTTPS link.</small>'}
  box.hidden=!chatPhotoPreview&&!link;
  box.innerHTML=(chatPhotoPreview?'<img class="chatSharedPhoto" alt="Image preview" src="'+chatPhotoPreview+'">':'')+link;
}
async function shareChat(){
  if(!reviewOwner)throw Error('Owner access required.');
  const file=$('chatPhoto')?.files?.[0],raw=$('chatLink')?.value.trim()||'';
  const caption=$('chatInput'),value=caption?.value.trim()||'',room=chatWith;
  let image='',link='';
  if(file)image=await chatJPEG(file);
  if(raw)link=Club.chatURL(raw);
  if(!image&&!link)throw Error('Choose an image or enter a link.');
  const to=chatWith||'',tag=to==='@squad'?profile.squad||'':'';
  if(chatWith!==room||caption!==$('chatInput'))return;
  const result=await api('chatShare',{to,tag,image,link,value});
  chatNext=performance.now()+1810;
  if(chatWith!==room||caption!==$('chatInput'))return;
  if(caption.value.trim()===value)caption.value='';
  if(to)directLog=result.messages;else accept(result);
  if($('chatPhoto'))$('chatPhoto').value='';
  if($('chatLink'))$('chatLink').value='';
  previewChatShare();
  renderChat();
}
async function chatJPEG(file){
  if(file.size>10000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP under 10 MB.');
  const image=await createImageBitmap(file),scale=Math.min(1,1440/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);image.close();
  for(const quality of [.84,.68,.5,.34]){const value=canvas.toDataURL('image/jpeg',quality);if(value.length<1550000)return value}
  throw Error('Choose a smaller image.');
}
async function removeChatMessage(key){
  if(!reviewOwner)throw Error('Owner access required.');
  if(!confirm('Remove this message from the chat?'))return;
  const to=chatWith||'',tag=to==='@squad'?profile.squad||'':'';
  const result=await api('chatRemove',{to,tag,msg:key,confirm:true});
  if((chatWith||'')!==to||modal!=='chat')return;
  if(to)directLog=result.messages;else accept(result);
  renderChat();
}
function openStickers(which){
  const lobby=which==='lobbyStickers', emoji=which==='emojis', tray=$(lobby?'lobbyTray':'tray');
  if(!tray)return;
  const opening=tray.hidden||tray.dataset.picker!==which;
  tray.hidden=!opening;
  tray.dataset.picker=which;
  for(const control of $('content').querySelectorAll('[data-a="stickers"],[data-a="emojis"],[data-a="lobbyStickers"]')){
    control.setAttribute('aria-expanded',String(opening&&control.dataset.a===which));
  }
  if(!opening)return;
  document.activeElement?.blur?.();
  const action=lobby?'lobbySticker':'sticker';
  tray.innerHTML=emoji?Club.emoji.map((v,i)=>btn('emoji-'+i,v,'emote')).join(''):
    Array.from({length:16},(_,i)=>'<button type="button" class="stBtn" aria-label="Send Lofi sticker '+(i+1)+'" data-a="'+action+'-'+i+'">'+sticker(i)+'</button>').join('');
  tray.scrollTop=0;
  requestAnimationFrame(()=>{if(tray.isConnected)tray.scrollIntoView({block:'nearest'})});
}
let chatNext=0;
async function post(type, value) {
  const to = chatWith,
    el = $('chatInput');
  if(!el)return;
  const stickerTap=type==='sticker'||type==='emoji',remaining=chatNext-performance.now();
  const tray=$('tray');
  // Queue a quick follow-up locally, preserving moderation and server cooldowns.
  if(stickerTap&&remaining>0){
    tray.setAttribute('aria-busy','true');
    await new Promise(ok=>setTimeout(ok,remaining));
    tray.removeAttribute('aria-busy');
    if(el!==$('chatInput')||to!==chatWith||modal!=='chat')return;
  }
  const r = await api(to==='@squad'?'teamPost':to ? 'direct' : 'chat', { type, value, to });
  chatNext=performance.now()+1810;
  if(el!==$('chatInput')||to!==chatWith||modal!=='chat')return;
  if (to) directLog = r.messages;
  else accept(r);
  if (el && el === $('chatInput')) {
    if(type==='text'&&el.value===value)el.value = '';
    show('tray', false);
    for(const picker of $('content').querySelectorAll('[aria-expanded=true]'))picker.setAttribute('aria-expanded','false');
    renderChat();
  }
}

function outstanding() {
  let lv = Club.level(profile);
  return Array.from({ length: lv - 1 }, (_, i) => i + 2).filter((n) => !profile.bonuses.includes(n));
}
function levels() {
  awardDate = serverDay;
  const awardCount=Club.awards(profile).length+outstanding().length;
  let lv = Club.level(profile),
    [a, b] = Club.progress(profile);
  let build = (n) =>
    '<div class="row">' +
    icon('awards') +
    '<div>Level ' +
    n +
    '<small>' +
    drop(Club.bonus(n)) +
    ' Drops</small></div>' +
    (profile.bonuses.includes(n)
      ? icon('check')
      : lv < n
        ? icon('lock')
        : btn('reward-' + n, 'Claim', 'minor dot')) +
    '</div>';
  box(
    'awards',
    'Awards',
    '<div class="row"><div>Level ' +
      lv +
      ' · ' +
      fmt(a) +
      ' / ' +
      fmt(b) +
      ' XP<div class="meter"><i style="width:' +
      (100 * a) / b +
      '%"></i></div></div>' +
      btn('borders', 'Borders', 'minor ' + (Club.fresh(profile).length ? 'dot' : '')) +
      '</div>' +
      '<div class="awardHead">' +
      gems(profile.diamonds) +
      ' Diamonds</div><small>Earn 2 per new Shop item, 1 per daily mission and 4 more for all eight. Claim daily Diamonds before midnight UTC.</small>' +
      collectionAwards() + Club.awards(profile).filter(([id])=>!id.startsWith('pin'))
        .map(
          ([id, title, count, i]) =>
            '<div class="row">' +
            (i === undefined ? icon('missions') : thumb(i)) +
            '<div>' +
            title +
            '<small>' +
            gems(count) +
            '</small></div>' +
            btn('award-' + id, 'Claim', 'minor dot') +
            '</div>',
        )
        .join('') +
      '<div class="row"><div>Daily missions<small>' +
      tasks().filter(([k, , g]) => profile.stats[k] >= g).length +
      ' of 8 complete</small></div>' +
      btn('missions', 'Missions', 'minor light') +
      '</div>' +
      '<div class="row"><div>Shop collection<small>' +
      (profile.owned.filter((i) => gear[i][2] > 0).length +
        profile.styles.filter((i) => Club.moveDefs[i].price).length) +
      ' of ' +
      (gear.filter((g) => g[2] > 0).length + Club.moveDefs.filter((g) => g.price).length) +
      ' purchased</small></div>' +
      btn('shop', 'Shop', 'minor light') +
      '</div>' +
      '<h3>Level rewards</h3>' +
      outstanding().map(build).join('') +
      build(lv + 1) +
      (lv >= 2
        ? '<small>Previous levels</small>' + profile.bonuses.slice().reverse().map(build).join('')
        : '') +
      '<div class="awardBar"><span>'+awardCount+' ready</span><button data-a="claimAwards" class="main" '+(awardCount?'':'disabled')+'>Claim all</button></div>',
  );
}
function borders() {
  const fresh = Club.fresh(profile);
  box(
    'borders',
    'Profile borders',
    '<p class="sub">Choose a frame. Each unlocked portrait includes its matching design.</p><div class="bordergrid">' +
      Club.borders
        .map(([name, n, match], id) => {
          let locked = !Club.hasBorder(profile, id);
          return (
            '<button class="tile ' +
            (profile.border === id ? 'selected' : '') +
            (fresh.includes(id) ? ' dot' : '') +
            (locked ? ' gated' : '') +
            '" ' +
            (locked ? 'disabled' : 'data-a="border-' + id + '"') +
            '>' +
            collectionLock(locked)+framed({...profile,avatar:match??profile.avatar, border:id}) +
            '<b>' +
            safeText(name) +
            '</b><small>' +
            (locked ? (Club.borders[id][3]?'Shop · Special':match!==undefined?'Unlock portrait':n?'Level '+n:id===10||id===Club.festiveFrame?'Christmas':'Spin prize') : profile.border === id ? 'Equipped' : 'Equip') +
            '</small></button>'
          );
        })
        .join('') +
      '</div>',
  );
}
function updateSpinClock() {
  let t = Math.max(0, Math.ceil((profile.nextSpin - nowTime()) / 1000)),
    label = t
      ? [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
          .map((n) => String(n).padStart(2, '0'))
          .join(':')
      : 'Ready';
  txt('countSpin', label);
  $('wheelHome').classList.toggle('dot', !t);
  if ($('spinNow') && !spinBusy) {
    $('spinNow').disabled = !!t;
    txt('spinNow', t ? 'Next spin  ' + label : 'Spin for free');
  }
}
// Distinct silhouettes stay legible at the smallest wheel size. The question
// mark belongs to the item art, never to the currency or amount labels.
function mysteryPrize(id) {
  const shapes={
    35:['Coat','#66daff','#2370ec',
      '<path d="M20 13Q18 3 32 3T44 13L53 17 62 40 51 45 46 34 47 56H17L18 34 13 45 2 40 11 17Z"/>'+
      '<path d="M20 13 32 23 44 13M32 23V55M17 47H47M9 25 17 28M55 25 47 28" fill="none" stroke-width="2.3"/>'+
      '<path d="M20 12 32 20 44 12 40 8H24Z" fill="#082650"/><path d="M12 20 19 17 30 25M52 20 45 17 34 25" fill="none" stroke="white"/>'],
    36:['Board','#ffef70','#fb8131',
      '<g transform="rotate(40 32 32)"><rect x="20" y="1" width="24" height="62" rx="12"/>'+
      '<path d="M21 11H43L40 6H24ZM21 53H43L40 58H24Z" fill="white" stroke="none"/>'+
      '<path d="M21 21 42 15M22 49 43 43" stroke-width="8"/><path d="M22 21 41 15M23 49 42 43" stroke="#58eaff" stroke-width="4"/></g>'],
    37:['Scarf','#ff9375','#ee205d',
      '<path d="M26 26Q42 13 55 9L62 28Q51 25 35 39L31 59 10 55Q20 44 16 26Z"/>'+
      '<path d="M5 15Q24 4 42 18L38 36Q21 28 6 36Q1 27 5 15Z"/>'+
      '<path d="M5 20Q19 13 31 19M16 48 31 52M50 13 55 25" stroke="#fff3ca" stroke-width="5" fill="none"/>'+
      '<path d="M14 57 13 60M21 58 20 62M28 59 27 63" stroke="#ffe39b"/>'],
    38:['Rim','#6fffe4','#1397cd',
      '<circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="18" fill="#302268"/>'+
      '<path d="M32 1 43 9 32 17 21 9ZM32 63 42 55 32 48 22 55Z" fill="#ffde60"/>'+
      '<path d="M3 31 10 23 15 31 10 39ZM61 31 54 23 49 31 54 39Z" fill="white"/>']
  };
  const [kind,light,dark,art]=shapes[id];
  return '<svg class="mysteryPrize" role="img" aria-label="Mystery '+kind+'" viewBox="-3 -3 70 70">'+
    '<defs><linearGradient id="spinInk'+id+'" x2="0" y2="1"><stop stop-color="'+light+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs>'+
    '<g stroke="#071c48" stroke-width="3.4" stroke-linejoin="round" fill="url(#spinInk'+id+')">'+art+'</g>'+
    '<g transform="translate(32 33) scale('+(id===36 ? 0.80 : 0.94)+') translate(-32 -33)"><circle cx="32" cy="33" r="14" fill="#091f4a" stroke="white" stroke-width="2"/>'+
    '<path d="M27 29C27 22 38 22 37 29Q37 32 32 34V35" stroke="white" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="32" cy="41" r="2.5" fill="white"/></g></svg>';
}
function wheel() {
  box(
    'wheel',
    'Free spin',
    '<div class="spinlayout"><div class="wheelwrap"><div id="wheel">' +
      Club.spinLoot
        .map(
          ([title, , n,id,gem], i) =>
            '<span title="'+safeText(title)+'" style="--a:' + 360/Club.spinLoot.length * i + 'deg">' + (n ? icon('drop') + n : gem ? '<i class="facet" aria-label="Diamonds"></i> '+gem : mysteryPrize(id)) + '</span>',
        )
        .join('') +
      '</div></div><div id="prize">One free spin every eight hours</div></div><button class="main" data-a="roll" id="spinNow">Spin for free</button><small class="sub">Each exclusive outfit, board, scarf and border has a 1% chance. Duplicates convert to 10% in Diamonds. Outfit 30 · board 18 · scarf 12 · border 10.</small><details><summary>All prize odds</summary><small>35 Drops 26% · 65 Drops 24% · 100 Drops 20% · 150 Drops 14% · 250 Drops 8% · 1 Diamond 3% · 2 Diamonds 1% · Four exclusives 1% each</small></details>',
  );
  updateSpinClock();
}
async function roll() {
  if (spinBusy) return;
  spinBusy = true;
  const strip=$('wheel');
  $('spinNow').disabled = true;
  try {
    let r = await api('spin'),
      prize = r.prize;
    accept(r);
    if(!strip.isConnected)return;
    strip.style.transform = 'rotate(' + (1800 - prize.index * (360/Club.spinLoot.length)) + 'deg)';
    txt('prize', 'Good luck!');
    if (!prefs.reduce)
      for (let i = 0; i < 22; i++) tone(450 + i * 17, 0.09, 'sine', 0.035, i * 0.05 + i * i * 0.003);
    await new Promise((done) => setTimeout(done, prefs.reduce ? 50 : 2850));
    ding();
    if(!strip.isConnected)return;
    txt('prize', 'Won · ' + prize.label);
    if (!prize.cash && !prize.diamonds && gear[prize.id]?.[1] === 2)
      takeCharacterGift(prize.label, prize.id, 'SPIN EXCLUSIVE', 'Character pose · ' + (gear[prize.id]?.[0] || 'Lofi Yeti'));
    else takeGift(
      prize.label,
      prize.cash
        ? lootArt('cash')
        : prize.diamonds?lootArt('diamonds'):prize.id === 38
          ? framed({ ...profile, border: 9 })
          : thumb(prize.id),
      prize.cash||prize.diamonds ? 'Free spin' : 'Spin exclusive',
      false,
    );
  } finally {
    spinBusy = false;
    updateSpinClock();
  }
}

function refreshQueuePals(r){
  const el=$('queuePals');
  const key=JSON.stringify(r.friends?.map(p=>[p.id,p.name,p.avatar,p.picRef,p.border]));
  if(el._key===key)return;
  el._key=key;el.innerHTML=queueFriends(r);
  refreshInviteButtons();
}
function queueFriends(r) {
  let pals = (r.friends || []).filter((p) => p.online && !r.roster.some((q) => p.id === q.id));
  return (
    '<section class="pals">' +
    (pals.length
      ? '<small>Invite any online rider</small>' +
        pals
          .map(
            (p) =>
              '<div class="rider">' +
              framed(p) +
              '<div>' +
              riderName(p) +
              '</div>' +
              btn('ask-'+p.id,'Invite') +
              '</div>',
          )
          .join('')
      : '<small class="sub">No more online riders to invite</small>') +
    '</section>'
  );
}
function performanceMedal(a,index){
 const place=a.status==='Finish'?Math.min(index,3):3;
 const [label,color]=[['MVP','#ffca42'],['Gold','#ffa339'],['Silver','#c4e6ff'],['Bronze','#f2a17d']][place];
 const art=['M6 15l8 8 6-13 6 13 8-8-4 16H10Z','M20 9l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z','M10 28l10-17 10 17-10-5Z','M10 14l10 6 10-6v7l-10 7-10-7Z'][place];
 return '<span class="prizeSeal" style="color:'+color+'"><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2L38 9v12Q35 35 20 42Q5 35 2 21V9Z" fill="#082354" stroke="currentColor" stroke-width="3"/><path fill="currentColor" d="'+art+'"/></svg>'+(a.status==='Racing'?'Live':label)+'</span>';
}
function resultsList(rows) {
  const built=rows.map((a,i)=>'<div class="placeCard '+(a.status==='Out'?'didOut ':'')+(me===a.slot?'self':'')+'" style="--paint:'+gear[a.kit[2]][3]+'"><div class="placement"><b>#'+(i+1)+'</b>'+performanceMedal(a,i)+'</div>'+
   framed(a)+'<strong>'+(a.bot?riderName(a):btn('person-'+a.id,riderName(a),'resultName'))+'</strong>'+
   '<small>'+(me===a.slot?'YOU · ':a.bot?'CPU · ':'')+(a.status==='Finish'?clock(a.t):(a.status==='Out'?'Out · ':'')+fmt(a.d)+' m')+'</small></div>');
  html('order','<div class="leadPodium">'+built.slice(0,3).join('')+'</div>'+(built.length>3?'<div class="nextPlaces">'+built.slice(3).join('')+'</div>':''));
  const again=$('content').querySelector('[data-a="rejoinHeat"]');
  if(again){
    again.disabled=rows.some(a=>a.status==='Racing');
    again.title=again.disabled?'Available after the last rider finishes.':'Return to your lobby';
  }
  txt(
    'racingNote',
    rows.some((a) => a.status === 'Racing')
      ? 'Live positions · riders still racing'
      : 'Final standings',
  );
}
let resultPoll=0;
async function watchResults(token) {
  const poll=++resultPoll;
  while (poll===resultPoll && session === token && mode === 'finish' && $('order')) {
    try {
      let res = await api('results', { id: room.id });
      if (poll!==resultPoll || token !== session || !$('order')) return;
      resultsList(res.rows);
      if (!res.rows.some((a) => a.status === 'Racing')) return;
    } catch(e) {
      if(e.message==='Race closed')return;
      await new Promise(resolve=>setTimeout(resolve,2000));
    }
    await new Promise((resolve) => setTimeout(resolve, 750));
  }
}
async function settleFall(s,token){
  // An early Spectate tap only needs the rest of this fall. A timeout is already settled.
  for(const id of ['reviveBar','outro','overlay','hud'])show(id,false);
  const start=performance.now();
  let last=start,clock=s.t;
  while(!prefs.reduce && fallProgress(s,clock)<1){
    const now=await filmFrame();
    if(token!==session||mode!=='outro'||game!==s)return;
    clock=s.t+Math.max(0,now-start)*.06;
    world.draw({...s,coastTick:clock},Math.min(.09,(now-last)/1000),0,peers(),false);
    last=now;
  }
}
function sendOff(s) {
  let started = performance.now(),
    dur = prefs.reduce ? 600 : s.out ? 2700 : 3200;
  let h = $('outro');
  h.className = s.out ? 'out' : 'win';
  h.innerHTML = '<strong>' + (s.out ? 'Wipeout!' : s.endless ? 'Run saved' : 'Finish!') + '</strong>';
  show('outro', true);
  show('overlay', false);
  show('hud', false);
  world.pop(s, s.out ? 'crash' : 'land');
  return new Promise((resolve) => {
    let last = started;
    function coast(now) {
      // A failed save can expose Home before the last animation frame.
      if (mode !== 'outro' || game !== s || !room) return resolve();
      let progress = Math.min(1, (now - started) / dur);
      let dt = Math.min((now - last) / 1000, 0.09);
      last = now;
      world.draw(
        {
          ...s,
          finishFx: prefs.reduce ? (s.out?1:0) : progress,
          coastTick: s.t + progress * dur * .06,
          y: s.y * (1 - progress),
          spin: 0,
          air: 0,
          stun: 0,
        },
        dt,
        0,
        peers(),
        prefs.reduce,
      );
      if (progress < 1) requestAnimationFrame(coast);
      else {
        show('outro', false);
        resolve();
      }
    }
    requestAnimationFrame(coast);
  });
}
function finishActions(endless,canReturn=true){
  const retry=btn(endless?'endless':canReturn?'rejoinHeat':'play','Play again','main');
  return '<div class="finishActions">'+retry+'</div>'+
    btn('home','Back to home','minor light finishHome');
}
async function complete(reply) {
  let token = session,
    s = game,
    lv = Club.level(profile);
  mode = 'outro';
  if(modal==='pause')show('overlay',false);

  paused = false;
  held = input = 0;
  modal = '';
  if(!s.out&&!s.endless&&s.d>=s.c.len)victorySound();
  try {
    const glide=!s.endless&&!s.out&&room.laps===2&&s.d>=s.c.len;
    // Solo verification runs in parallel. Online finishes already include the
    // authoritative server snapshot, including the remaining bot simulation.
    const presentation=glide
      ? watchHeat(reply||{},token).catch(err=>notify('Spectator view unavailable · '+err.message))
      : s.out&&s.fell ? settleFall(s,token) : sendOff(s);
    let [r] = await Promise.all([reply || verify(true),presentation]);
    if (token !== session) return;
    if(!s.endless&&room.laps===2){
      try{
        if(!glide)await watchHeat(r,token);
        if(token!==session)return;
        // When nobody finishes, the automatic highlight would replay an elimination.
        if(!glide && r.rows?.some(row=>row.place===1))await raceReview(room.id,'clip');
      }catch(err){notify('Replay unavailable · '+err.message)}
    }
    if(token!==session)return;
    mode = 'finish';
    raceNotice();
    accept(r);
    musicStart();
    let { reward: q } = r,
      level = Club.level(profile);
    const summit=q.rankAfter>=Club.summit,summitValue=summit?' · '+fmt(Club.stars(q.rankAfter))+' ★':'';
    let result = s.endless
      ? 'Best · ' + fmt(profile.bestM) + ' m'
      : q.custom?'Custom Race · Unranked':q.practice
        ? 'YOU VS CPU · Drops only'
        : s.out
        ? 'Eliminated · '+(q.pts||0)+' PTS'+(summit?summitValue:q.rp?' · '+q.rp+' RP':'')
        : q.soloRank
          ? 'Solo Rank Race · +' + q.pts + ' PTS'+(summit?summitValue:' · +' + q.rp + ' RP')
          : '+' + q.pts + ' leaderboard ' + (q.pts === 1 ? 'point' : 'points') +
            (summit?summitValue:' · ' + (q.rp>=0?'+':'') + (q.rp || 0) + ' RP');
    let title = s.endless
      ? 'Endless'
      : s.out
        ? 'Out of lives'
        : ['First place!', 'Second place', 'Third place', 'Fourth place', 'Fifth place'][q.order - 1];
    box(
      'finish',
      title,
      '<div class="queueTitle"><b>' +
        result +
        '</b><small>' +
        fmt(q.meters) +
        '&nbsp;m</small></div>' +
        (s.endless
          ? '<div class="big">' +
            fmt(q.meters) +
            ' m</div><p class="sub">One life · No leaderboard points</p>'
          : '<div><small id="racingNote"></small><div id="order"></div></div>') +
        (s.endless||room.laps!==2?'':'<div class="sub">'+gameIdLabel(room.id)+'</div>'+filmButtons(room.id,true))+
        (q.squadGift
          ? '<div class="eventResult">Squad bonus · ' +
            fmt(q.squadGift) +
            ' Drops' +
            btn('teamcollect', 'Claim', 'minor dot') +
            '</div>'
          : '') +
        (q.newStars
          ? '<div class="eventResult">Summit · ' + fmt(Club.stars(profile.rp)) + ' ★</div>'
          : '') +
        (q.seasonal
          ? '<div class="eventResult">' +
            (q.seasonal.paired
              ? winterReady()
                ? 'Christmas gift ready!'
                : profile.winter.step === 5
                  ? 'Christmas Trail complete'
                  : 'Christmas Trail · +'+(q.seasonal.earned||0)+' progress across all tasks'
              : 'Christmas Trail · Race with a friend for progress') +
            btn('eventresult', 'View', 'minor light') +
            '</div>'
          : '') +
        '<div class="row payoff">' +
        drop(q.gain) +
        gems(q.wonGems||0) +
        '<b>+' +
        q.xp +
        ' XP</b><b>Lv. ' +
        level +
        (level > lv ? ' ↑' : '') +
        '</b></div>' +
        (level > lv ? btn('newlevel', 'Claim level rewards', 'minor dot') : '') +
        finishActions(s.endless),
    );
    if (!s.endless) {
      resultsList(r.rows || Core.standings(r.states, room.roster));
      if (netRun && (!r.rows||r.rows.some(a=>a.status==='Racing'))) watchResults(token);
      RankMovie.schedule(q,room,token);
    }
  } catch (e) {
    if (token !== session) return;
    mode = 'finish';
    show('outro', false);
    box(
      'finish',
      'Run ended',
      '<p>Could not save this run. ' + safeText(e.message) + '</p>' + finishActions(s.endless,false),
    );
  }
}
const gems = (n) => '<span class="gems"><i class="facet" aria-label="Diamonds"></i> ' + fmt(n) + '</span>';
function nameCards() {
  box(
    'cards',
    'Change Username Card',
    '<div class="nameCard">' +
      icon('riders') +
      '<h3>' +
      safeText(profile.alias) +
      '</h3><small>' +
      profile.cards +
      ' cards owned</small></div>'+changeTimer('card')+'<p>Your username stays the same until you use a card. Each card allows one change.</p>' +
      '<div class="row"><div>Price ' +
      gems(Club.cardCost) +
      '<small>Balance ' +
      gems(profile.diamonds) +
      '</small></div>' +
      (profile.member
        ? profile.diamonds >= Club.cardCost
          ? btn('buycard', 'Buy card')
          : btn('awards', 'Earn Diamonds')
        : btn('register', 'Create account')) +
      '</div>' +
      (profile.cards && profile.member
        ? '<label>New username<input id="newAlias" maxlength="16" autocomplete="off"></label>' +
          btn('rename', 'Use one card', 'main')
        : '') +
      btn('special','Special','minor light'),
  );
}
