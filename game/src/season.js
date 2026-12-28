// Eight silhouettes and insignia. The same asset is used by the lobby, ladder and profile.
const medals=[
  ['M50 5 84 25 80 59 50 86 20 59 16 25Z','M26 58 40 38 46 43 55 26 74 58Z'],
  ['M50 6 81 16 87 48 67 76 50 85 33 76 13 48 19 16Z','M50 22 71 41 50 63 29 41ZM50 33 40 41 50 52 60 41Z'],
  ['M50 4 68 16 84 19 83 56 65 75 50 87 35 75 17 56 16 19 32 16Z','M50 18 55 35 72 29 61 42 72 54 55 48 50 65 45 48 28 54 39 42 28 29 45 35Z'],
  ['M50 6 64 20 87 11 79 61 50 86 21 61 13 11 36 20Z','M29 32 43 41 50 22 57 41 71 32 65 54 35 54ZM36 58H64V62H36Z'],
  ['M50 2 89 34 73 70 50 88 27 70 11 34Z','M50 17 69 35 50 67 31 35ZM50 25 45 36 50 57 55 36Z'],
  ['M50 2 62 18 83 11 78 30 88 46 67 68 50 88 33 68 12 46 22 30 17 11 38 18Z','M29 34 41 39 50 16 59 39 71 34 60 55 50 67 40 55ZM50 32 45 46 50 56 55 46Z'],
  ['M50 3 71 22 90 17 75 64 50 89 25 64 10 17 29 22Z','M29 34 43 40 50 20 57 40 71 34 50 62ZM26 47 50 68 74 47 63 64 50 75 37 64Z'],
  ['M50 1 62 16 84 5 80 24 94 28 76 65 50 90 24 65 6 28 20 24 16 5 38 16Z','M50 14 57 34 76 36 61 48 66 68 50 56 34 68 39 48 24 36 43 34ZM50 29 46 43 50 51 54 43Z']
];
function crest(index){
  const [name,,ink]=Club.divisions[index], [edge,mark]=medals[index];
  const wings=Array.from({length:Math.floor(index/2)},(_,i)=>'<path transform="translate('+i*3+' '+i*10+')" fill="'+ink+'" stroke="#071b43" stroke-width="1.6" d="M32 26 1 13Q5 32 32 37Z"/>').join('');
  return '<svg class="crest tier'+index+'" role="img" aria-label="'+name+'" viewBox="0 0 100 92" style="--rankInk:'+ink+'">'+wings+'<g transform="translate(100 0) scale(-1 1)">'+wings+'</g>'+
    '<path d="'+edge+'" fill="'+ink+'" stroke="#051941" stroke-width="3"/>'+
    '<path d="'+edge+'" fill="#0a2852" stroke="#f1ffff" stroke-width="2" transform="translate(10 9) scale(.8)"/>'+
    '<path fill="'+(index===7?'#fff099':ink)+'" fill-rule="evenodd" d="'+mark+'"/>'+
    '<path d="M50 7L28 23 39 22 50 15 68 23Z" opacity=".72" fill="#fff"/>'+
    (index>=4?'<path class="crestTrace" d="'+edge+'" fill="none" stroke="#fff" pathLength="100" stroke-width="2.6" stroke-dasharray="9 41" stroke-linecap="round"/>':'')+
    (index>=4?'<path class="rankTrail" d="M22 56 28 66 38 74 M78 56 72 66 62 74" fill="none" stroke="white" stroke-width="3.2" stroke-linecap="round"/>':'')+'</svg>';
}
// Cosmetics only. Event or spin labels alone never qualify an item for emission.

function highGrade(tag){
  return tag==='Epic'||tag==='Legendary'||tag==='Mythic';
}
function radiantGear(id){
  return Number.isInteger(id)&&!!gear[id]&&(Core.cyber(id)||highGrade(rarity(id)));
}
function itemSurface(id){return radiantGear(id)?' prismItem':''}
function recordBlock(p) {
  let c = p.career || {},
    rate = (w, n) => (n ? ((100 * w) / n).toFixed(1) + '%' : '—'),
    r = Club.division(p.rp || 0),
    best = Club.division(p.bestRp ?? p.rp ?? 0);
  return (
    '<div class="recordBlock"><div class="division">' +
    crest(r) +
    '<div><b>' +
    Club.ladder(p.rp).title +
    '</b><small>' +
    rankScoreLabel(p.rp||0) +
    ' · ' +
    fmt(p.rankedHeats || 0) +
    ' ranked starts</small><small>Highest rank · ' +
    Club.ladder(p.bestRp??p.rp).title +
    summitLabel(p.bestRp ?? p.rp ?? 0) +
    '</small>' +
    (Core.speedKit(p) ? '<small>Gear bonus · +' + Core.speedKit(p) + ' km/h</small>' : '') +
    '</div>' +
    btn('ladder', 'Ranks', 'minor light') +
    '</div><div class="recordGrid">' +
    [
      ['Overall WR', rate(c.wins, c.runs)],
      ['Ranked WR', rate(c.mpWins, c.mp)],
      ['Races', c.runs || 0],
      ['Wins', c.wins || 0],
      ['Podiums', c.podiums || 0],
      ['Eliminations', c.outs || 0],
    ]
      .map(([k, v]) => '<div><b>' + v + '</b><small>' + k + '</small></div>')
      .join('') +
    '</div><small>Career races since the 3D update. Overall includes practice heats. Endless is separate.</small></div>'
  );
}
async function ladder() {
  const result = await api('season');
  accept(result);
  box('ladder','Rank leaderboard',seasonNav(false)+seasonBoard(result)+
    buttons(btn('ranks','15-day points','minor light'),btn('play','Race now','main')));
}
function initTrack() {
  $('line').classList.toggle('timed', !game.endless);
  html(
    'pips',
    game.endless
      ? ''
      : room.roster
          .map(
            (p, i) =>
              '<span class="pip ' +
              (i === me ? 'you' : '') +
              '">' +
              framed(p) +
              '<b></b></span>',
          )
          .join(''),
  );
  // Titles are plain text. A styled squad tag would break the pin's HTML.
  for (const [i, pin] of Array.from($('pips').children).entries()) {
    const p = room.roster[i];
    pin.title = p.name ?? Club.displayName(p);
  }
  pinWidth = 0;
}
let pinWidth=0;
addEventListener(rushViewport.mobile?'rushresize':'resize',()=>pinWidth=0);
function updateRacerPins() {
  if (game.endless) return;
  const nodes = $('pips').children,
    n = all.length,
    order = all
      .map((s, i) => ({ i, s, pos: Core.clamp(s.d / s.c.len, 0, 1) }))
      .sort((a, b) => a.pos - b.pos || b.s.t - a.s.t || b.i - a.i);
  // Keep your photo on the distance fill. Only spread nearby opponents,
  // compressing their spacing at either end of the course.
  const self = order.findIndex(p => p.i === me);
  const gap = Math.min(.105, 25 / Math.max(100, pinWidth ||= $('pips').clientWidth));
  for (const dir of [-1, 1]) {
    let x = order[self].pos;
    const count = dir < 0 ? self : n - 1 - self;
    const pad = Math.min(gap, (dir < 0 ? x : 1 - x) / Math.max(1, count));
    for (let k = 1; k <= count; k++) {
      const p = order[self + k * dir];
      x = p.pos = dir < 0
        ? Core.clamp(p.pos, (count - k) * pad, x - pad)
        : Core.clamp(p.pos, x + pad, 1 - (count - k) * pad);
    }
  }
  for (let j = 0; j < n; j++) {
    let { i, s, pos } = order[j],
      node = nodes[i];
    if (!node) continue;
    node.style.left = 100 * pos + '%';
    node.classList.toggle('lostRider', !!s.out);
    let badge = node.lastElementChild,
      label = s.out ? '×' : String(Core.place(s, all));
    if (badge.textContent !== label) badge.textContent = label;
    node.classList.toggle('first', label === '1');
  }
}
function rarity(id) {

  const g = gear[id];
  if (Core.diamond(id)) return ['Rare', 'Epic', 'Legendary', 'Mythic'][Core.speed(id) - 2];
  return id >= 70
    ? 'Christmas'
    : g[2] === null
      ? 'Spin'
      : g[4] >= 35
        ? 'Legendary'
        : g[4] >= 15
          ? 'Epic'
          : g[4] >= 5
            ? 'Rare'
            : g[4] > 1
              ? 'Uncommon'
              : 'Starter';
}
function priceHTML(id) {
  return Core.diamond(id) ? gems(gear[id][2]) : drop(gear[id][2]);
}
function summitLabel(rp) {
  return rp >= Club.summit ? ' · ' + fmt(Club.stars(rp)) + ' ★' : '';
}
function rankScoreLabel(rp=0) {
  return rp>=Club.summit?fmt(Club.stars(rp))+' ★':fmt(rp)+' RP';
}
