// The main menu and the fitting room reuse the race renderer. No second GL context.
icons.inventory =
  '<path fill="#ffaf45" d="M8 5V3h8v2m-9 0h10l4 6v10H3V11z"/><rect x="6" y="12" width="12" height="7" rx="2" fill="#ff7655"/><path d="M8 8h8m-4 4v3"/>';
const moveNames = ['Trail', 'Pose', 'Flip', 'Wipeout', 'Finish'];
let styleId = 0,
  bagIndex = 2,
  inBag = false,
  moveTime = 0,
  homeSig = '',
  homeTime = 0,
  homeCharacter = null,
  homeSpotlightAt = 0,
  failedModel = false;
const homeTurn={yaw:0, target:0, pointer:null, rate:0, last:0};
(function bindHomeDrag(cv) {
  cv.setAttribute('aria-label','Equipped rider. Drag left or right to rotate, double-click to face forward.');
  cv.title='Drag to rotate · Double-click to reset';
  cv.onpointerdown=e=>{
    if(mode!=='home'||modal||!loaded||!e.isPrimary||e.button!==0)return;
    cv.setPointerCapture(e.pointerId);
    homeTurn.pointer=e.pointerId;
    homeTurn.x=e.clientX;
    homeTurn.target=homeTurn.yaw;
    homeTurn.rate=0;
    homeTurn.last=e.timeStamp;
    cv.classList.add('turning');
  };
  cv.onpointermove=e=>{
    if(e.pointerId!==homeTurn.pointer)return;
    const width=Math.max(120,Math.min(cv.clientWidth,cv.clientHeight*.85)),
      delta=(e.clientX-homeTurn.x)*Math.PI*2.18/width,
      seconds=Math.max(.012,(e.timeStamp-homeTurn.last)*.001);
    homeTurn.target+=delta;
    homeTurn.rate=.6*homeTurn.rate+.4*Math.max(-7,Math.min(7,delta/seconds));
    homeTurn.x=e.clientX;
    homeTurn.last=e.timeStamp;
  };
  cv.onlostpointercapture=e=>{
    if(e.pointerId!==homeTurn.pointer)return;
    if(prefs.reduce||e.timeStamp-homeTurn.last>78)homeTurn.rate=0;
    homeTurn.pointer=null;
    cv.classList.remove('turning');
  };
  cv.ondblclick=()=>{
    homeTurn.yaw=Math.atan2(Math.sin(homeTurn.yaw),Math.cos(homeTurn.yaw));
    homeTurn.target=homeTurn.rate=0;
  };
})(document.getElementById('riderModel'));
function turnRider(dt) {
  if(homeTurn.pointer===null && Math.abs(homeTurn.rate)>.025 && !prefs.reduce){
    const drag=Math.exp(-dt*7);
    homeTurn.target+=homeTurn.rate*(1-drag)/7;
    homeTurn.rate*=drag;
  }
  if(Math.abs(homeTurn.target-homeTurn.yaw)>.001){
    homeTurn.yaw+=(homeTurn.target-homeTurn.yaw)*(prefs.reduce?1:1-Math.exp(-dt*26));
  }else homeTurn.yaw=homeTurn.target;
}
const outfits = () => profile.owned.filter((id) => gear[id]?.[1] === 2).sort((a,b)=>a-b);
function refreshRider() {
  const list = outfits(),
    id = profile.kit[2];
  html(
    'suit',
    '<b>' +
      gear[id][0] +
      '</b><small>OUTFIT ' +
      (list.indexOf(id) + 1) +
      ' / ' +
      list.length +
      '</small>',
  );
  $('suit').setAttribute('aria-label', gear[id][0] + ' · Open inventory');
}
function studioFrame(now, dt) {
  if (failedModel || !$('film').hidden || !$('reveal').hidden) return;
  const roomOpen = ['styles', 'inventory'].includes(modal);
  if (!roomOpen && modal && modal !== 'welcome') return;
  const cv = $(roomOpen ? 'moveView' : 'riderModel');
  if (!cv) return;
  if (roomOpen) moveTime += dt;
  else {homeTime+=dt;turnRider(dt)}
  if (!roomOpen && homeCharacter !== profile.kit[2]) {
    homeCharacter = profile.kit[2];
    homeSpotlightAt = homeTime;
  }
  const sig = [
    profile.kit,
    profile.hideScarf,
    profile.moves,
    roomOpen,
    styleId,
    bagIndex,
    cv.width,
    !roomOpen&&homeTurn.yaw,
  ].join('|');
  if (
    sig === homeSig &&
    (modal === 'welcome' || prefs.reduce)
  )
    return;
  homeSig = sig;
  try {
    world ??= mountain();
    if (!roomOpen) {
      const t = prefs.reduce ? 0 : homeTime;
      const spotlight = t - homeSpotlightAt;
      const spin = prefs.reduce ? 0 : Math.max(0, Math.min(1, (spotlight - .62) / 1.08));
      const finish = prefs.reduce ? 0 : Math.max(0, Math.min(1, (spotlight - 1.95) / .72));
      world.preview(
        cv,
        profile.kit,
        -0.31 + homeTurn.yaw + 0.11 * Math.sin(t * 0.68),
        'full',
        t,
        profile.hideScarf,
        { moves: profile.moves, home: true, reduce: prefs.reduce,
          spin: spin < 1 ? spin : 0,
          air: spin > 0 && spin < 1 ? Math.sin(Math.PI * spin) : 0,
          finish: finish<1 ? Math.sin(finish * Math.PI) * .56 : 0,
          lean: prefs.reduce ? 0 : .12 * Math.sin(spotlight * 3.2) },
      );
      return;
    }
    if (modal === 'inventory' && bagIndex < 3) {
      world.preview(
        cv,
        profile.kit,
        -0.29 + 0.32 * Math.sin(moveTime * 0.64),
        'full',
        moveTime,
        profile.hideScarf, { moves: profile.moves, home:true },
      );
      return;
    }
    let m = Club.moveDefs[styleId],
      moves = [...profile.moves],
      t = moveTime;
    moves[m.group] = styleId;
    const ending = m.group >= 3,
      cycle = t % (ending ? 4.2 : 2.7),
      spin = m.group === 2 ? Math.max(0, Math.min(1, (cycle - 0.36) / 1.58)) : 0;
    const finish = ending ? Math.max(0, Math.min(1, (cycle - 0.24) / 3.2)) : 0;
    const ang = (ending ? Math.PI - 0.15 : m.group === 0 ? -0.74 : 0.28) + Math.sin(t * 0.92) * 0.13;
    world.preview(cv, profile.kit, ang, 'full', t, profile.hideScarf, {
      moves,
      showcase:m.group===0,
      spin: spin === 1 ? 0 : spin,
      air: Math.sin(spin * Math.PI),
      finish,
      out: m.group === 3,
      lean: ending || spin > 0 ? 0 : 0.2 * Math.sin(t * 2),
    });
  } catch (e) {
    console.error(e);
    failedModel = true;
    notify('Enable WebGL to view the rider.');
  }
}
function styleMark(m) {
  const p = [
    'M5 38C23 17 39 46 58 13M7 29C24 9 34 35 47 14M17 44Q43 52 56 30',
    'M11 49L54 43M22 44L29 30L42 36L43 43M30 30L36 20L47 26L54 23M36 20L24 22L17 30M40 12a4 4 0 1 0-.1 0',
    'M46 46a21 21 0 1 1 4-24L53 10M50 22L39 21M19 38l26-12M29 39l10-5',
    'M15 43L8 32L22 30L16 14L32 22L47 9L45 26L57 32L44 39L49 49M13 50h27M28 40l10-11',
    'M15 53V10M16 13Q27 6 35 13T53 13V36Q44 41 35 35T15 35M25 12V33M35 14V36M45 17V36M16 23L52 26',
  ];
  return (
    '<span class="moveMark" style="--m:' +
    m.color +
    '"><svg viewBox="0 0 64 64" fill="none" stroke="white" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    (m.cyber==null?p[m.group]:[
      'M15 8C57 21 7 43 49 56M49 8C7 21 57 43 15 56M24 13H40M22 50H42M28 25H36M27 39H37',
      'M22 12L33 6L42 13L35 24H49L26 52L29 33H17L22 12M11 45L20 53M52 43L41 53',
      'M10 24C10 3 61 25 54 42C47 58 10 39 10 24M53 16C40 2 1 36 13 49C21 58 47 40 53 16M30 32H34'
    ][m.cyber]) +
    '"/>' + (m.slot>=13?'<g stroke-width="2.6" stroke-linecap="round"><path d="M44 6h13v12M7 45v13h12"/><circle cx="12" cy="12" r="3" fill="white"/></g>':'')+'</svg></span>'
  );
}
function showBag(index = 2, shopping = false, chosen) {
  bagIndex = index;
  inBag = !shopping;
  const motion = index >= 3 && index < 8,
    group = index - 3;
  styleId = motion ? (chosen ?? profile.moves[group]) : 0;
  moveTime = 0;
  let page = shopping ? 'styles' : 'inventory';
  const categories = shopping ? [3,4,5,6,7] : [2,0,1,3,4,5,6,7,8];
  let bar = categories
    .map((k) =>
      btn(
        (shopping ? 'stylecat-' : 'bag-') + k,
        k === 8 ? 'Special' : k < 3 ? parts[k] : Club.moveTypes[k - 3],
        'pickTab ' + (k === index ? 'active' : ''),
      ),
    )
    .join('');
  if(index===8&&!shopping){
    const inventory=specialCatalog().map(([sku,name,cost,qty,desc,art])=>
      '<section class="specialItem '+sku+'"><div class="specialArt">'+icon(art)+'</div><h3>'+name+'</h3><b>'+fmt(qty||0)+' owned</b><p>'+desc+'</p>'+(sku==='revive'?'':changeTimer(sku))+
      (sku==='card'&&qty?btn('edit','Customize profile','minor'):sku==='revive'&&qty?'<small>Use during a race</small>':'')+'</section>').join('');
    box(page,'Inventory','<div class="bagBar"><div>'+bar+'</div></div><div class="specialRow bagSpecial">'+inventory+'</div>');
    document.querySelector('.bagBar .active')?.scrollIntoView({inline:'nearest',block:'nearest'});
    return;
  }
  let title, blurb, actionLabel, cards;
  const balance = drop(profile.cash) + ' ' + gems(profile.diamonds);
  if (motion) {
    const m = Club.moveDefs[styleId],
      got = profile.styles.includes(styleId),
      worn = profile.moves[group] === styleId;
    title = m.name;
    blurb = m.description;
    actionLabel = worn
      ? '<span class="worn">' + icon('check') + ' Equipped</span>'
      : got
        ? btn('putmove-' + styleId, 'Equip', 'main')
        : m.winter?'<span class="worn">Christmas boxes</span>': !m.price||Club.level(profile)<m.lv ? '<span class="worn">Unlock at level '+m.lv+'</span>':profile[m.coin] >= m.price
          ? btn('putmove-' + styleId, 'Buy & equip', 'main')
          : m.coin === 'diamonds'
            ? btn('packs-1', 'Get Diamonds', 'minor')
            : '<span class="worn">Need ' + fmt(m.price - profile.cash) + ' more Drops</span>';
    cards = Club.moveDefs
      .filter((a) => a.group === group && (shopping || profile.styles.includes(a.id)))
      .map((a) => {
        let owned = profile.styles.includes(a.id),
          on = profile.moves[group] === a.id;
        let cost = on
          ? 'Equipped'
          : owned
            ? 'Owned'
            : a.winter?'Christmas boxes':!a.price||Club.level(profile)<a.lv?'Level '+a.lv:a.coin === 'cash'
              ? drop(a.price)
              : gems(a.price);
        return (
          '<button class="moveCard ' +
          (a.id === styleId ? 'here ' : '') +
          a.rarity + (owned?'':' unowned') + (a.slot>=13?' premiere':'')+
          '" data-a="testmove-' +
          a.id +
          '" style="--m:' +
          a.color +
          '"><em>' +
          a.rarity +
          '</em>' + collectionLock(!owned,a.winter?'Locked · Christmas boxes':!a.price||Club.level(profile)<a.lv?'Locked · Level '+a.lv:'Not owned') +
          styleMark(a) +
          '<b>' +
          a.name +
          '</b><small>' +
          (!owned&&a.price&&Club.level(profile)>=a.lv?'<span class="buyChip" data-a="moveAsk-'+a.id+'">Buy · '+cost+'</span>':cost)+
          '</small></button>'
        );
      })
      .join('');
  } else {
    title = profile.hideScarf && index === 1 ? 'No scarf' : gear[profile.kit[index]][0];
    blurb = 'Select an item to wear it now.';
    actionLabel =
      index === 1 && !profile.hideScarf
        ? btn('remove', 'Remove scarf', 'minor light')
        : btn('shop', 'Visit Shop', 'minor');
    cards = profile.owned
      .filter((i) => gear[i][1] === index)
      .sort(catalogOrder)
      .map((i) => {
        const on = profile.kit[index] === i && !(index === 1 && profile.hideScarf);
        return (
          '<button class="moveCard gearCard ' +
          'tier'+rarity(i)+(Core.rare(i)?' rare ':' ')+(on?'here':'')+
          '" style="--itemTint:'+gear[i][3]+';--m:'+gear[i][3]+'" data-a="wear-' +
          i +
          '">' +
          '<em>'+rarity(i)+'</em>'+thumb(i) +
          '<b>' +
          gear[i][0] +
          '</b><small>' +
          (on ? 'Equipped' : 'Owned · Equip') +
          (Core.speed(i) ? ' · +' + Core.speed(i) + ' km/h' : '') +
          '</small></button>'
        );
      })
      .join('');
  }
  const scroll = modal === page ? $('bagGrid')?.scrollTop || 0 : 0;
  box(
    page,
    shopping ? 'Moves' : 'Inventory',
    (shopping?'<div class="shopbar">'+shopNav('moves')+shopFunds()+'</div>':profile.snowTokens?'<div class="bagTokens">❄ '+fmt(profile.snowTokens)+' Snow Tokens</div>':'')+'<div class="bagBar"><div>'+
      bar +
      '</div>' +
      '</div><div class="bagLayout"><section class="bagStage"><div class="moveCanvas"><canvas width="570" height="672" id="moveView"></canvas></div><div class="pickInfo"><h3>' +
      title +
      '</h3><p>' +
      blurb +
      '</p>' +
      '<section class="shopActions">'+actionLabel+(shopping?giftLink('move-'+styleId):'')+'</section>'+
      '</div></section><section class="bagRight"><div class="bagTop"><b>' +
      (shopping ? 'Preview a move' : 'Owned items') +
      '</b>' +
      (shopping?'':balance) +
      '</div><div id="bagGrid">' +
      cards +
      '</div></section></div>',
  );
  document.querySelector('.bagBar .active')?.scrollIntoView({inline:'nearest',block:'nearest'});
  colorStage($('moveView').parentElement,profile.kit[2]);
  $('bagGrid').scrollTop = scroll;
  const card = $('bagGrid').querySelector('.here');
  if (card) {
    let grid = $('bagGrid'),
      a = card.getBoundingClientRect(),
      b = grid.getBoundingClientRect();
    if (a.bottom > b.bottom) grid.scrollTop += a.bottom - b.bottom + 5;
    else if (a.top < b.top) grid.scrollTop -= b.top - a.top + 5;
  }
  studioFrame(performance.now(), 0);
}
async function styleAction(k, j) {
  if (k === 'inventory') return showBag();
  if (k === 'styles') return showBag(3, true);
  if (k === 'stylecat' || k === 'bag') return showBag(j, k === 'stylecat');
  if (k === 'testmove') return showBag(bagIndex, !inBag, j);
  if (k === 'swap') {
    let ids = outfits(),
      i = ids.indexOf(profile.kit[2]);
    if (ids.length < 2) {
      notify('Unlock another outfit in the Shop to switch riders.');
      return;
    }
    j = ids[(i + (j ? 1 : -1) + ids.length) % ids.length];
  }
  busy = true;
  if (k === 'remove') {
    accept(await api('removeScarf'));
    showBag(1);
    return;
  }
  if (k === 'wear' || k === 'swap') {
    if (!profile.owned.includes(j)) return;
    accept(await api('buy', { item: j }));
    if (k === 'wear') showBag(bagIndex);
    else if (!prefs.reduce)
      $('riderModel').animate(
        [
          { opacity: 0.25, transform: 'translateY(3%) scale(.93)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 350, easing: 'cubic-bezier(.2,.85,.23,1)' },
      );
    return;
  }
  if (k === 'putmove') {
    let bought = !profile.styles.includes(j);
    accept(await api('style', { item: j, purchase: bought }));
    showBag(bagIndex, !inBag, j);
    if (bought)
      takeGift(
        Club.moveDefs[j].name,
        styleMark(Club.moveDefs[j]),
        'Purchased & equipped',
        false,
        'Saved in Inventory',
      );
    else notify(Club.moveDefs[j].name + ' equipped!');
  }
}
