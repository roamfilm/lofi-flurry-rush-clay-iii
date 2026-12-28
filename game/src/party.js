icons.shuffle =
  '<path d="M3 6h4c4 0 6 12 10 12h4M3 18h4c1.7 0 2.1-1 3.3-3m3.3-6C15 6.5 16 6 17 6h4m-3-3 3 3-3 3m0 6 3 3-3 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
icons.shieldTeam =
  '<path fill="#65ddff" d="M12 2L21 5V12Q21 18 12 22Q3 18 3 12V5Z"/><path fill="#ffdc57" d="m12 5 2 4 4 .5-3 3 .6 4L12 15l-3.6 1.5.6-4-3-3 4-.5z"/>';
function chatSwitcher(v){
 return '<div class="talkSwitch">'+btn('chat','Global chat',!v?'selected':'')+btn('friendschat','Friend chat'+(network.unread?.length?' · '+network.unread.length:''),v===true?'selected':'')+(profile.squad?btn('squadchat','Squad chat',v==='squad'?'selected':''):'')+'</div>';
}
function friendInbox() {
  chatWith = '';
  const friends = [...network.friends].sort(
    (a, b) =>
      Number(unread(b)) - Number(unread(a)) ||
      Number(b.online) - Number(a.online) ||
      a.name.localeCompare(b.name),
  );
  box(
    'friendInbox',
    'Chat',
    chatSwitcher(true) +
      '<small>Choose a friend to open your private conversation.</small><div class="friendInbox">' +
      (friends
        .map(
          (p) =>
            '<div class="rider">' +
            btn('person-' + p.id, framed(p), 'chatPortrait') +
            '<div><b>' +
            riderName(p) +
            '</b><small>' +
            safeText(ago(p)) +
            '</small></div>' +
            btn('dm-' + p.id, unread(p) ? 'Read' : 'Message', 'minor' + (unread(p) ? ' dot' : '')) +
            '</div>',
        )
        .join('') || '<p>Accepted friends will appear here.</p>') +
      '</div>' +
      btn('riders', 'Add friends', 'minor light'),
  );
}
let teamData = null;
function squadBadge(tag,n=0) {
  return '<span class="teamBadge" role="img" aria-label="Squad '+safeText(tag)+'">'+badgeArt(n)+'</span>';
}
function squadBank() {
  return (
    '<div class="squadBank"><div><b>' +
    drop(profile.teamBank || 0) +
    '</b><small>Ride at least 100 m with a squadmate in the same race to earn 35 Drops each.</small></div>' +
    ((profile.teamBank || 0) > 0 ? btn('teamcollect', 'Claim', 'minor dot') : '') +
    '</div>'
  );
}
async function squads(q = '') {
  let r = await api('team', { q });
  accept(r);
  teamData = r;
  const g = r.group;
  if (!g) {
    box(
      'squads',
      'Squads',
      squadBank() +
        '<div class="teamHero clubCard" style="'+squadColors(0)+'">' +
        '<span class="teamBadge">'+badgeArt(0,12)+'</span>' +
        '<div><b>Start a squad</b><small>Choose a unique tag of 2–4 letters.</small></div>' +
        btn('newteam', 'Create ' + gems(200), 'minor') +
        '</div>' +
        '<div class="teamForm"><input id="teamQuery" placeholder="Search by squad tag" maxlength="4" autocomplete="off">' +
        btn('findteam', 'Search') +
        '</div><small>Join an open squad or request approval. Your tag appears after your name.</small>' +
        '<div class="teamList">' +
        (r.list
          .map(
            (v) =>
              '<div class="rider clubCard squadRow" style="'+squadColors(v.emblem)+'">'+
              squadBadge(v.tag,v.emblem) +
              '<div><b>' +
              v.tag +
              '</b><small>' +
              v.count +
              ' rider' +
              (v.count === 1 ? '' : 's') +
              ' · ' +
              safeText(v.leader) +
              '</small></div>' +
              (v.requested?btn('squadCancel-'+v.tag,'Cancel request','minor light'):v.closed?'<small>Closed</small>':v.approval?btn('squadApply-'+v.tag,'Request','minor'):btn('jointeam-' + v.tag, 'Join', 'minor light')) +
              '</div>',
          )
          .join('') ||
          '<p class="sub">' + (q ? 'No matching squads.' : 'Start the first squad here.') + '</p>') +
        '</div>',
    );
    $('teamQuery').value = q;
    $('teamQuery').onkeydown = (e) => {
      if (e.key === 'Enter') action('findteam');
    };
    return;
  }
  const leader = g.leader === profile.code, admin=g.admins.includes(profile.code);
  box(
    'squads',
    'Squad · ' + g.tag,
    '<div class="teamHero clubCard squadHQ" style="'+squadColors(g.emblem)+'">' +
      squadBadge(g.tag,g.emblem) +
      '<div><small>'+ (g.closed?'Invite only':g.approval?'By request':'Open squad') +
      '</small><b>'+safeText(g.tag)+'</b><small>' +
      (leader ? 'Leader' : admin?'Admin':'Member')+' · '+g.members.length+(g.members.length===1?' rider':' riders')+'</small></div>' +
      btn('play', 'Race', 'minor') +
      '</div>' +
      btn('squadTable','Season standings','minor light')+squadBank()+joinRequests(g)+buttons(btn('squadchat','Squad chat'),(leader||admin)?btn('squadFind','Invite riders'):'',leader?btn('teamcontrol','Leader settings','minor light'):'')+
      '<div class="teamList">' +
      g.members
        .map(
          (p) =>
            '<div class="rider">' +
            btn('person-' + p.id, framed(p), 'chatPortrait') +
            '<div><b>' +
            riderName(p) +
            '</b><small>' +
            (p.id === g.leader ? 'Leader' : g.admins.includes(p.id)?'Admin':'Member') +
            ' · ' +
            safeText(ago(p)) +
            '</small></div>' +
            (p.id === profile.code
              ? ''
              : quick(p) + (leader||admin&&p.id!==g.leader&&!g.admins.includes(p.id) ? btn('manage-' + p.id, '•••', 'pillAction') : '')) +
            '</div>',
        )
        .join('') +
      '</div>' +
      buttons(btn('squads', 'Refresh', 'minor light'), btn('exitteam', 'Leave squad', 'minor light')),
  );
}
async function teamAction(k, i) {
  if(k==='squadchat')return chat('@squad');
  if(k==='teamcontrol'){
    const g=teamData?.group;if(!g||g.leader!==profile.code)throw Error('Only the leader can open settings.');
    const setting=(id,label,checked)=>'<label class="option9"><input id="'+id+'" type="checkbox" '+(checked?'checked':'')+'>'+label+'</label>';
    box('teamcontrol',g.tag+' · Leader settings',emblemPicker(g.emblem)+'<div class="recruitForm"><h3>Recruitment</h3><label>Who can join?<select id="recruitMode">'+[['open','Open to everyone'],['review','Leader or admin approval'],['closed','Invitations only']].map(([v,t])=>'<option value="'+v+'" '+(v===(g.closed?'closed':g.approval?'review':'open')?'selected':'')+'>'+t+'</option>').join('')+'</select></label></div>'+setting('teamMuted','Only the leader can post in squad chat',g.muted)+btn('teamapply','Save settings','main')+
    changeTimer('squad')+btn('squadName','Rename squad','minor light')+'<h3>Manage members</h3><small>Choose a member to transfer leadership or remove them.</small>'+g.members.filter(p=>p.id!==profile.code).map(p=>'<div class="rider">'+framed(p)+'<div>'+riderName(p)+'</div>'+btn('manage-'+p.id,'Manage','minor light')+'</div>').join('')+btn('squads','Back to squad','minor light'));return
  }
  if(k==='teamapply'){
    busy=true;accept(await api('teamSettings',{emblem:emblemDraft,closed:$('recruitMode').value==='closed',approval:$('recruitMode').value==='review',muted:$('teamMuted').checked}));await squads();notify('Squad settings saved');return;
  }
  if (k === 'friendschat') return friendInbox();
  if (k === 'squads') return squads();
  if (k === 'findteam') return squads($('teamQuery').value);
  if (k === 'newteam') {
    box(
      'newteam',
      'Start a squad',
      '<div class="teamHero clubCard" style="'+squadColors(0)+'">' +
        squadBadge('ABC') +
        '<div>Your balance<small>' +
        gems(profile.diamonds) +
        ' Diamonds</small></div></div>'+emblemPicker(0)+'<label>Squad tag<input id="tagName" maxlength="4" placeholder="2–4 letters" autocomplete="off"></label><h3 id="tagPreview"></h3><small>Creation costs 200 Diamonds. Joining is free. Your login stays the same.</small>' +
        '<label class="option9"><input type="checkbox" id="squadReviewJoin" checked>Review join requests</label>'+ (profile.diamonds >= 200
          ? btn('createteam', 'Create for 200 Diamonds', 'main')
          : btn('packs-1', 'Get Diamonds', 'minor')) +
        btn('squads', 'Back to squads', 'minor light'),
    );
    const input = $('tagName');
    input.oninput = () => {
      input.value = input.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
      txt('tagPreview', profile.alias + ' - ' + (input.value || 'TAG'));
      if($('sampleTag'))txt('sampleTag',input.value||'TAG');
    };
    input.oninput();
    return;
  }
  if (k === 'manage' || k === 'exitteam') {
    const x = teamData.group.members.find((v) => v.id === i);
    box(
      'manage',
      x ? 'Manage member' : 'Leave ' + profile.squad + '?',
      x
        ? '<h3>' +
            safeText(x.name) +
            '</h3>' +
            (teamData.group.leader===profile.code?buttons(btn('squadRole-'+x.id,teamData.group.admins.includes(x.id)?'Remove admin role':'Make admin'),btn('promote-' + x.id, 'Transfer leadership')):'') +
            btn('kick-' + x.id, 'Remove member', 'minor light')
        : '<p>Leaving removes your tag. Leadership passes to the longest-serving member. An empty squad closes. You keep any unclaimed rewards.</p>' +
            btn('leaveteam', 'Leave squad', 'minor'),
    );
    $('content').insertAdjacentHTML('beforeend', btn('squads', 'Cancel', 'minor light'));
    return;
  }
  busy = true;
  if (k === 'teamcollect') {
    const r = await api('claimTeam');
    accept(r);
    if (mode === 'finish') $('content').querySelector('[data-a=teamcollect]')?.parentElement.remove();
    else await squads();
    takeGift('+' + fmt(r.amount) + ' Drops', lootArt('cash'), 'Squad bonus');
    return;
  }
  const id = {
    createteam: 'createTeam',
    jointeam: 'joinTeam',
    promote: 'promoteMate',
    kick: 'removeMate',
    leaveteam: 'leaveTeam',
  }[k];
  const r = await api(id, {
    tag: k === 'createteam' ? $('tagName').value : i,
    confirm: k === 'createteam',emblem:emblemDraft,approval:k==='createteam'&&$('squadReviewJoin').checked,
    to: i,
  });
  accept(r);
  await squads();
  if (k === 'createteam' || k === 'jointeam')
    takeGift(
      profile.squad,
      badgeArt(network.squadEmblem||0),
      k === 'createteam' ? 'Squad created' : 'Squad joined',
      false,
      Club.displayName(profile),
    );
}
const trackColors = ['#157bd3', '#683698', '#0eadaf', '#ca3459'];
function trackEmblem(j) {
  return (
    '<i class="trackSeal map' + j + '">' + icon(['mount', 'moonRace', 'drop', 'daily'][j]) + '</i>'
  );
}
icons.moonRace =
  '<path fill="#fad778" d="M14 2a10 10 0 1 0 8 14A9 9 0 0 1 14 2Z"/><path d="M17 5h5m-2.5-2.5v5" stroke="white"/>';
function trackGuide() {
  box(
    'courses',
    'Random course',
    '<p class="sub">Press Play to spin for one of four courses. Everyone in the lobby rides the same map.</p>' +
      C.map(
        (c, i) =>
          '<div class="rider mapRow">' +
          trackEmblem(i) +
          '<div><b>' +
          c.name +
          '</b><small>' +
          c.tag +
          ' · ' +
          fmt(2*c.len) +
          ' m</small></div></div>',
      ).join('') +
      seedBox() +
      (winterOpen()?btn('winter','Christmas Trail','minor light'):'' ) +
      btn('play', 'Spin & race', 'main'),
  );
}
async function spinMap(r, token) {
  const n = r.i;
  if(r.rematch){
    box('mapdraw','Rematch','<div class="returnCourse"><img alt="" src="'+scenePhotos[n]+'"><strong>'+safeText(C[n].name)+'</strong><small>2 laps · '+fmt(C[n].len*2)+' m'+(r.practice?' · Bot practice':'')+'</small></div>'+(r.host?btn('stopStart','Cancel','minor light'):''));
    ding();
    await new Promise(done=>setTimeout(done,Math.max(0,Math.min(3000,r.start-10000))));
    return;
  }
  const strip = Array.from({ length: 22 }, (_, i) => (i + n + 2) % 4)
    .map(
      (j) =>
        '<div style="--tone:' +
        trackColors[j] +
        '">' +
        '<img class="mapPhoto" draggable="false" alt="" src="'+scenePhotos[j]+'">'+
        '<b>' +
        C[j].name +
        '</b><small>' +
        C[j].tag +
        ' · ' +
        fmt(C[j].len*2) +
        ' m</small></div>',
    )
    .join('');
  box(
    'mapdraw',
    'Course draw',
    '<div class="mapstage"><i class="needle"></i><div id="mapTrack">' +
      strip +
      '</div></div><h3 class="mapResult" id="mapResult">Choosing your course…</h3><small class="sub">One course for the entire field</small>' +
      (r.host?btn('stopStart','Cancel','minor light'):''),
  );
  const reel = $('mapTrack'),
    duration = prefs.reduce ? 0 : 2260;
  const end = 'translateX(calc(50% - 18.5 * var(--card)))';
  reel.style.transform = end;
  if (duration)
    reel.animate([{ transform: 'translateX(calc(50% - 1.5 * var(--card)))' }, { transform: end }], {
      easing: 'cubic-bezier(.12,.59,.15,1)',
      duration,
    });
  const start = performance.now();
  while (performance.now() - start < duration) {
    if (token !== session || !$('mapResult')) return;
    const t = performance.now() - start;
    tone(365 + t * 0.1, 0.065, 'sine', 0.036);
    await new Promise((ok) => setTimeout(ok, Math.min(duration - t, 72 + t * t * 0.000076)));
  }
  if (token !== session || !$('mapResult')) return;
  reel.children[18].classList.add('landed');
  txt('mapResult', C[n].name);
  ding();
  await new Promise((ok) => setTimeout(ok, prefs.reduce ? 280 : 760));
}
