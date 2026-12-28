'use strict';
const Club = (() => {
  const engine =
    typeof require === 'function' && typeof module === 'object' ? require('./core.js') : Core;
  const { gear, hash, init, advance, compact, place } = engine;
  const lineupMs = 20000, courseDrawMs = 3200;
  // Human seats are the only entries in keys. Rematches retain their original lineup.
  const isRankRace = r => !r.endless && !r.custom && !r.practice;
  const needsOpponent = (r, players) => !!r.rematch && players < r.returnCount;
  const soloWaitMs=30000, groupWaitMs=10000;

  const moves =
    typeof module === 'object' && typeof require === 'function'
      ? require('./src/moves.js')
      : moveBook;
  const moveTypes = ['Trails', 'Poses', 'Flips', 'Wipeouts', 'Finishes'];
  const moveDefs = moves.map((v, id) => {
    const group=v.group??Math.floor(id/13),slot=v.slot??id%13;
    const price =
      slot < 3
        ? 0
        : slot < 5
          ? [1700, 5400][slot - 3] + group * 200
          : [45, 65, 90, 115, 145, 175, 215,260,75,85,125,140,185,205,285,320][slot - 5] + group * 5;
    return {
      ...v,
      group,
      id,
      price:v.winter?null:v.cost??price,
      coin: slot >= 5 ? 'diamonds' : 'cash',
      lv: slot === 1 ? [3, 5, 7, 9, 12][group] : slot === 2 ? [20, 30, 45, 65, 85][group] : 1,
    };
  });
  function ensureMoves(p) {
    p.styles ??= [];
    p.moves ??= [0, 13, 26, 39, 52];
    const lv = level(p);
    for (const e of moveDefs)
      if (!e.winter&&!e.price && e.lv <= lv && !p.styles.includes(e.id)) p.styles.push(e.id);
  }
  const daily = [25, 30, 35, 40, 45, 50, 75],
    dailyGems = [0,0,0,0,0,1,3],
    prizes = [5, 4, 3, 2, 1];
  const borders = [
    ['Classic', 1],
    ['Ice Chips', 3],
    ['Citrus', 6],
    ['Wild Mint', 10],
    ['Rose Glow', 15],
    ['Polar Lights', 22],
    ['Sunburst', 30],
    ['Starfall', 40],
    ['Crown Jewels', 50],
    ['Orbit', 0],
    ['Holly Halo',0],...gear.flatMap(([name,type],id)=>type===2?[[name,0,id]]:[]),
  ];
  // Append to preserve all previously saved border indices.
  const festiveFrame=borders.push(['Peppermint Aurora',0])-1;
  const spinValues={35:300,36:180,37:120,38:100};
  const spinLoot = [
    ['35 Drops', 26, 35],
    ['Aurora Phantom', 1, 0, 35],
    ['65 Drops', 24, 65],
    ['Prism Drift', 1, 0, 36],
    ['100 Drops', 20, 100],
    ['Comet Tail', 1, 0, 37],
    ['150 Drops', 14, 150],
    ['Orbit border', 1, 0, 38],
    ['250 Drops', 8, 250],
    ['1 Diamond',3,0,null,1],
    ['2 Diamonds',1,0,null,2],
  ];
  const xpAt = (n) => {
    let t = n - 1;
    return 180 * t + 15 * t * (t - 1) + Math.max(0, n - 100) ** 2 * 675;
  };
  const level = (p) => {
    let guess = 1 + Math.floor((Math.sqrt(165 * 165 + 60 * p.xp) - 165) / 30);
    if (guess <= 100) return guess;
    let lo = 100,
      hi = guess;
    while (lo < hi) {
      let m = Math.ceil((lo + hi) / 2);
      if (xpAt(m) <= p.xp) lo = m;
      else hi = m - 1;
    }
    return lo;
  };
  const cardCost = 200;
  // IDs 0–47 are the original eight marks in six colours. Reject their
  // duplicate encodings in the expanded palette to keep one ID per design.
  const validEmblem=n=>Number.isInteger(n)&&n>=0&&n<1416&&(n<48||n>=120||(n-48)%12>=8);
  const badges = [
    ['drops', 'Collect 100 Drops', 100, 'Merry Lofi', 'Portrait', 70],
    ['tricks', 'Land 12 spins', 12, 'Sleigh Ride', 'Board', 71],
    ['clears', 'Jump 14 obstacles', 14, 'Peppermint', 'Scarf', 72],
    ['finish', 'Finish 4 races', 4, 'Holly Halo', 'Border', 10],
    ['podium', 'Finish in the top three 3 times', 3, 'Santa Flurry', 'Outfit', 70],
  ];
  // Catalog prices are USD cents. Convert once in integer centavos for GCash.
  const gcash={rate:64,number:'',recipient:''};
  const pesoPrice=cents=>'₱'+(cents*gcash.rate/100).toFixed(2);
  const packs = [
    { name: 'Trail pack', currency: 'cash', amount: 800, cents: 99 },
    { name: 'Summit pack', currency: 'cash', amount: 4500, cents: 499 },
    { name: 'Glacier pack', currency: 'cash', amount: 10000, cents: 999 },
    { name: 'Crystal pack', currency: 'diamonds', amount: 50, cents: 99 },
    { name: 'Aurora pack', currency: 'diamonds', amount: 100, cents: 199 },
    { name: 'Polar pack', currency: 'diamonds', amount: 300, cents: 499 },
  ];
  packs.push(
    { name: 'Snowfall', currency: 'cash', amount: 1850, cents: 199 },
    { name: 'Expedition', currency: 'cash', amount: 24500, cents: 1999 },
    { name: 'Starfall', currency: 'diamonds', amount: 660, cents: 999 },
    { name: 'Constellation', currency: 'diamonds', amount: 1500, cents: 1999 },
    {
      name: 'Weekend summit',
      currency: 'cash',
      amount: 4500,
      cents: 399,
      regular: 499,
      days: [5, 6, 0],
    },
    {
      name: 'Weekend aurora',
      currency: 'diamonds',
      amount: 300,
      cents: 399,
      regular: 499,
      days: [5, 6, 0],
    },
    {
      name: 'Midweek summit',
      currency: 'cash',
      amount: 10000,
      cents: 799,
      regular: 999,
      days: [1, 2, 3, 4],
    },
    {
      name: 'Midweek aurora',
      currency: 'diamonds',
      amount: 100,
      cents: 159,
      regular: 199,
      days: [1, 2, 3, 4],
    },
  );
  packs.push(
    {name:'First tracks',first:true,currency:'diamonds',amount:100,cents:99,regular:199},
    ...[['Monday lift',4500,349,499,[1]],['Bluebird day',100,139,199,[2,3]],['Powder stash',10000,699,999,[3,4]],['Aurora hour',300,369,499,[4,5]],['Weekend pass',24500,1599,1999,[5,6]],['Sunday summit',660,749,999,[0,6]],['Dawn patrol',800,69,99,[0,2]],['Night lights',100,149,199,[0,1,6]]].map(([name,amount,cents,regular,days])=>({name,amount,cents,regular,days,currency:amount>=800?'cash':'diamonds'}))
  );
  // Open each weekly offer two days longer. Keep a real closing day for every offer.
  for(const pack of packs)if(pack.days)pack.days=[...new Set(pack.days.flatMap(d=>[d,(d+1)%7,(d+2)%7]))];
  const offered = (p, now, profile={}) => !!p && (!p.first||!(profile.hasPurchased||profile.receipt)) && (!p.days || p.days.includes(new Date(now).getUTCDay()));
  const shopCatalog = (profile = {}, now = Date.now(), currency = null) => {
    const available = packs
      .map((p, i) => ({ ...p, i }))
      .filter((p) => (!currency || p.currency === currency) && offered(p, now, profile));
    return available
      .filter(p=>p.first || !available.some(other=>other.currency===p.currency && other.amount===p.amount && !other.first &&
        (other.cents<p.cents||other.cents===p.cents&&other.i<p.i)))
      .sort(
        (a, b) =>
          Number(!!b.first) - Number(!!a.first) ||
          Number(!!b.regular) - Number(!!a.regular) ||
          a.cents - b.cents,
      );
  };
  // Upgrade old sequential saves without re-awarding any previously claimed gifts.
  function trailState(p) {
    const w=p.winter??={step:0,progress:0};
    if(!w.claimed){
      w.claimed=badges.map((_,i)=>i<w.step);
      w.counts=badges.map((b,i)=>i<w.step?b[2]:i===w.step?w.progress||0:0);
    }
    w.step=w.claimed.filter(Boolean).length;
    w.progress=w.counts[w.claimed.indexOf(false)]||0;
    return w;
  }
  const trailClaimed=(p,i)=>p.winter?.claimed?.[i]??(p.winter?.step>i);
  const byActivity=(a,b)=>Number(b.online)-Number(a.online)||b.seen-a.seen||a.id.localeCompare(b.id);
  const follows=user=>new Set([...(user.friends||[]),...(user.sent||[]),...(user.following||[])]);
  function checkChange(until,now,subject){
    if(until>now){
      const m=Math.ceil((until-now)/60000);
      throw Error(subject+' available in '+Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m.');
    }
  }
  // Legacy timers covered every picture change. Only carry one over for a saved device photo.
  const uploadDeadline = (p, hasPhoto = !!(p.savedPicRef||p.picRef)) =>
    p.uploadAfter ?? (hasPhoto ? p.portraitAfter : 0) ?? 0;
  const portraitOwned = (p, id) =>
    gear[id]?.[1] === 2 && (p.owned.includes(id) || p.giftPortraits?.includes(id) || (id===70 && trailClaimed(p,0)));
  const hasBorder = (p, id) =>
    p.giftBorders?.includes(id)?true:borders[id]?.[3]?false:id===festiveFrame?!!p.peppermint:id>=11 ? portraitOwned(p,borders[id][2]) : id === 10 ? trailClaimed(p,3) : id === 9 ? p.orbit : level(p) >= borders[id][1];
  const collectionGroups=[
    ['characters','Rider crew',[5,10,20,25,35]],['boards','Deck vault',[3,6,15,25,35]],['scarves','Scarf club',[3,6,15,25,35]],
    ['moves','Trick book',[8,15,30,60,90]],['borders','Ice frame',[3,6,15,25,40]],['portraits','Face gallery',[5,10,20,25,35]],['rare items','Rare finds',[3,8,16,35,70]],
    ...moveTypes.map((v,i)=>[v.toLowerCase(),['Afterglow','Balance','Freestyle','Tumble','Encore'][i],[3,5,9,13,18]]),
    ['races','Trailblazer',[1,10,30,75,150]],['finishes','Snowbound',[1,5,25,50,100]],['MVPs','Podium ace',[1,3,10,25,50]]
  ];
  const collectibles=collectionGroups.flatMap(([kind,name,levels],group)=>levels.map((goal,tier)=>({
    id:'pin'+group+tier,kind,goal,group,tier,title:name+' '+['I','II','III','IV','V'][tier]
  })));
  function medalProgress(p){
    const ids=[...new Set(p.owned)].filter(id=>gear[id]);
    const counts=[2,0,1].map(category=>ids.filter(id=>gear[id][1]===category).length);
    counts.push(new Set((p.styles||[]).filter(i=>moveDefs[i])).size,
      borders.filter((_,i)=>hasBorder(p,i)).length,gear.filter((_,i)=>portraitOwned(p,i)).length,
      ids.filter(engine.rare).length,
      ...moveTypes.map((_,j)=>new Set((p.styles||[]).filter(i=>moveDefs[i]?.group===j)).size),
      p.career?.runs||0,p.career?.wins||0,p.career?.mpWins||0);
    return collectibles.map(v=>({...v,count:counts[v.group],claimed:p.received.includes(v.id)}));
  }
  // The sender always pays the live list price, regardless of their own collection.
  function giftOffer(sku,p,now){
    if(typeof sku!=='string')return;
    if(sku==='cards')return {price:cardCost,coin:'diamonds',name:'Name Card'};
    if(sku==='revives')return {price:25,coin:'diamonds',name:'Revive Pass'};
    if(sku==='squadCards')return {price:569,coin:'diamonds',name:'Squad Rename Card'};
    const match=/^(kit|move|pack)-(0|[1-9][0-9]{0,3})$/.exec(sku);
    if(!match)return;
    const i=+match[2];
    if(match[1]==='kit'){
      const v=gear[i];
      if(v?.[2]>0&&level(p)>=v[4])return {price:v[2],coin:engine.diamond(i)?'diamonds':'cash',name:v[0],field:'owned',i};
    }else if(match[1]==='move'){
      const v=moveDefs[i];
      if(v?.price>0&&level(p)>=v.lv)return {price:v.price,coin:v.coin,name:v.name,field:'styles',i};
    }else{
      const v=shopCatalog(p,now).find(a=>a.i===i);
      if(v)return {price:v.amount,coin:v.currency,name:v.amount.toLocaleString('en-US')+(v.currency==='cash'?' Drops':' Diamonds'),transfer:true};
    }
  }
  function awards(p) {
    const result = p.owned
      .filter((i) => gear[i]?.[2] > 0)
      .map((i) => ['gear' + i, 'Collect ' + gear[i][0], 2, i]);
    for (let id of p.styles || [])
      if (moveDefs[id]?.price) result.push(['style' + id, 'Collect ' + moveDefs[id].name, 2]);
    const today = tasks(p.today),
      done = today.filter(([k, , g]) => p.stats[k] >= g);
    for (let [k, n] of done) result.push(['daily' + k, n, 1]);
    if (done.length === today.length) result.push(['dailyAll', 'Complete all daily missions', 4]);
    for(const m of medalProgress(p))if(m.count>=m.goal&&!m.claimed)result.push([m.id,m.title,0]);
    return result.filter(([id]) => !p.received.includes(id));
  }
  function fresh(p) {
    return borders.map((b, i) => i).filter((i) => !p.seenBorders.includes(i) && hasBorder(p, i));
  }
  const progress = (p) => {
    let n = level(p);
    return [p.xp - xpAt(n), xpAt(n + 1) - xpAt(n)];
  };
  const bonus = (n) => 35 + 5 * n + (n % 5 === 0 ? 100 : 0);
  const wait = 28800000;
  const objectives = [
    ['drops', 'Collect Drops', 150, 75],
    ['runs', 'Finish races', 3, 85],
    ['casts', 'Release items', 9, 75],
    ['meters', 'Ride meters', 3600, 75],
    ['rushes', 'Activate Rush', 7, 90],
    ['tricks', 'Land spins', 10, 80],
    ['combo', 'Chain Drops', 23, 80],
    ['clears', 'Jump obstacles', 10, 90],
    ['pads', 'Ride boost pads', 6, 80],
    ['magCount', 'Catch magnets', 4, 80],
    ['classic', 'Ride Endless meters', 1350, 90],
    ['perfect', 'Finish with two hearts', 2, 120],
    ['map0', 'Finish Summit Sprint', 2, 95],
    ['map1', 'Finish Twilight Drift', 2, 125],
    ['map2', 'Finish Sui Shuffle', 2, 110],
    ['heats', 'Enter races', 4, 70],
    ['airtime', 'Launch jumps', 13, 80],
    ['top', 'Finish in the top three', 3, 115],
    ['map3', 'Finish Snowbell Village', 2, 115],
  ];
  const schedules = [
    [0, 3, 5, 2, 10, 6, 8, 12],
    [0, 15, 3, 16, 4, 7, 9, 14],
    [3, 2, 0, 5, 10, 8, 1, 13],
    [0, 3, 16, 9, 6, 4, 2, 17],
    [3, 0, 10, 7, 5, 8, 12, 11],
    [0, 16, 15, 2, 9, 6, 18, 4],
    [3, 0, 10, 5, 4, 7, 13, 17],
  ];
  function tasks(day) {
    let r = Math.floor(Date.parse(day) / 86400000) % 7;
    return schedules[r].map((i) => {
      let [k, label, goal, n] = objectives[i];
      return [k, label, goal + (goal >= 10 ? Math.floor(goal / 12) * r : 0), n];
    });
  }
  const divisions = [
    ['Snow Cap', 0, '#75c5ef'],
    ['Bronze', 60, '#ec9059'],
    ['Silver', 180, '#bcd7ef'],
    ['Gold', 390, '#ffc32f'],
    ['Sapphire', 720, '#3c95ff'],
    ['Amethyst', 1200, '#b682ff'],
    ['Aurora', 1860, '#22e4c4'],
    ['Summit', 2760, '#ff5983'],
  ];
  const starCost = 90,
    summit = divisions.at(-1)[1];
  const stars = (rp = 0) => Math.max(0, Math.floor((rp - summit) / starCost));
  const displayName = (p) => p.alias + (p.squad ? ' - ' + p.squad : '');
  const division = (points) =>
    Math.max(
      0,
      divisions.findLastIndex((x) => points >= x[1]),
    );
  function ladder(rp=0){
    const tier=division(rp),[name,start]=divisions[tier];
    if(tier===7)return {title:name,floor:summit+stars(rp)*starCost,next:summit+(stars(rp)+1)*starCost};
    const step=(divisions[tier+1][1]-start)/5, n=Math.floor((rp-start)/step);
    return {title:name+' '+['V','IV','III','II','I'][n],floor:start+n*step,next:start+(n+1)*step};
  }
  const season = (day, n) => Math.floor((Date.parse(day) - Date.UTC(2026, 11, 18)) / (86400000 * n));
  const nextReset = (day, n) =>
    new Date(Date.UTC(2026, 11, 18) + (season(day, n) + 1) * 86400000 * n).toISOString().slice(0, 10);
  const holidayPool = Array.from({length:15}, (_,i)=>97+i);
  const dec=d=>String(d).slice(5,7)==='12';
  const treats=[['cash',50],['cash',100],['cash',150],['diamonds',10],['diamonds',15],['diamonds',35],['revives',1],['revives',2],['revives',3]];
  const winterTasks=[['meters',250,'Travel 250 m'],['drops',12,'Collect 12 Drops'],['airtime',5,'Jump 5 times']];
  function chestOdds(p){
    const left=holidayPool.filter(id=>!p.owned.includes(id)),riders=left.filter(id=>id<100),
      items=left.filter(id=>id>=100).concat(moveDefs.filter(m=>m.winter&&!p.styles.includes(m.id)).map(m=>1000+m.id),p.peppermint?[]:[3000]);
    return {remaining:[...riders,...items],riders,items,chance:riders.length?((p.frostMiss||0)>=9?100:8):0};
  }
  function openChests(p,data){
    const count=data.count;
    if(!dec(p.today))throw Error('Boxes reopen in December.');
    if(![1,10].includes(count)||data.turn!==(p.frostTurn||0))throw Error('Refresh the collection.');
    if(!(p.snowTokens>=count))throw Error('Earn more Snow Tokens.');
    const rng=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,prizes=[];
    for(let j=0;j<count;j++){
      const {chance,riders,items}=chestOdds(p);
      const roll=rng()*100,group=roll<chance?riders:items.length&&roll<chance+32?items:null;
      if(group){
        const id=group[Math.floor(rng()*group.length)];
        if(id===3000)p.peppermint=true;else if(id>=1000)p.styles.push(id-1000);else p.owned.push(id);
        p.frostMiss=id<100?0:(p.frostMiss||0)+1;prizes.push(id);
      }else{
        const pick=rng()*100,idx=[38,63,76,82,85,86,95,99,100].findIndex(n=>pick<n);
        const [k,amount]=treats[idx];p[k]=(p[k]||0)+amount;
        prizes.push(2000+idx);p.frostMiss=(p.frostMiss||0)+1;
      }
    }
    p.snowTokens-=count;p.frostTurn=(p.frostTurn||0)+1;p.frostLast=prizes;
    return {save:p,prizes};
  }
  function memory(p) {
    const now=p.seasonStats;
    const favorite=Object.keys(now.characters).sort((a,b)=>now.characters[b].matches-now.characters[a].matches)[0];
    return {cycle:p.cycle,rp:p.rp||0,peak:Math.max(now.peak||0,p.rp||0),runs:now.runs,wins:now.wins,
      mvp:now.mvp,character:favorite===undefined?null:+favorite,look:now.characters[favorite]?.look,
      points:p.points.reduce((s,n)=>s+n,0)};
  }
  function countCharacter(rows,id,win,mvp) {
    const row=rows[id]??={matches:0,wins:0};
    row.matches++; if(win)row.wins++; if(mvp)row.mvp=(row.mvp||0)+1;
  }
  // PTS rounds start on the same UTC boundary as season one, four per season.
  // Keep the original per-world totals for squad standings and 60-day memories.
  const ptsDays=15;
  const ptsRound=day=>season(day,ptsDays);
  const mapTotal=p=>p.points.reduce((a,b)=>a+b,0);
  // A ranked out affects only the active 15-day table. No debt rolls over.
  const livePTS=p=>Math.max(0,mapTotal(p)-(p.ptsBase||0)-(p.ptsLost||0));
  function ptsPeriod(n){
    const start=Date.UTC(2026,11,18+n*ptsDays);
    return {round:n,start,end:start+ptsDays*86400000};
  }
  function savedRound(p){
    // v33 saves predate round numbers. Their points belong to their last active day.
    return p.ptsRound??(p.today?ptsRound(p.today):4*(p.cycle??0));
  }
  function ptsRecord(p) {
    return {points:livePTS(p),name:displayName(p),squad:p.squad||'',avatar:p.avatar,border:p.border};
  }
  function advancePTS(p,d) {
    const n=ptsRound(d), old=savedRound(p);
    if(n>old){
      if(livePTS(p)>0&&old>=0)(p.ptsLog??={})[old]??=ptsRecord(p);
      p.ptsBase=mapTotal(p);p.ptsLost=0;
    }
    p.ptsRound=n;
  }
  function seasons(p, d) {
    advancePTS(p,d);
    const cycle = season(d, 60);
    if (p.rankVersion !== 8) {
      // Preserve the existing tier and relative progress when moving to the longer ladder.
      const prev = [0, 45, 120, 240, 420, 680, 1000, 1500],
        x = p.rp || 0,
        i = prev.findLastIndex((n) => x >= n);
      p.rp =
        i === 7
          ? summit + x - 1500
          : divisions[i][1] +
            Math.floor(
              ((x - prev[i]) * (divisions[i + 1][1] - divisions[i][1])) / (prev[i + 1] - prev[i]),
            );
      p.rankVersion = 8;
    }
    // Carry forward the existing first season, including the pre-release totals.
    if(!p.finishRate&&p.career){
      p.career.firsts=p.career.wins;
      p.career.wins=Math.max(0,p.career.runs-p.career.outs);
      if(p.seasonStats && p.seasonStats.runs===p.career.runs)p.seasonStats.wins=p.career.wins;
    }
    p.finishRate=true;
    p.seasonStats??={runs:p.career?.runs||0,wins:p.career?.wins||0,mvp:p.career?.mpWins||0,
      peak:Math.max(p.bestRp||0,p.rp||0),characters:JSON.parse(JSON.stringify(p.characterStats||{}))};
    if (p.cycle != null && p.cycle !== cycle) {
      (p.memories??=[]).unshift(memory(p));
      p.seasonStats={runs:0,wins:0,mvp:0,peak:0,characters:{}};
      p.bestRp = Math.max(p.bestRp || 0, p.rp || 0);
      p.points = [0, 0, 0, 0];
      p.ptsBase = p.ptsLost = 0;
      // Retain the closing snapshot, including stars, before resetting the ladder.
      p.rp=[60,60,108,156,180,264,348,720][division(p.rp)];
      p.seasonStats.peak=p.rp;
      p.seasonNotice={...p.memories[0],restart:p.rp};
      p.rankedHeats = 0;
    }
    p.period = cycle;
    p.cycle = cycle;
    p.rp ??= 0;
    p.rankedHeats ??= 0;
    p.career ??= { runs: 0, wins: 0, podiums: 0, outs: 0, distance: 0, mp: 0, mpWins: 0 };
  }
  const soloRP = [18,12,8,4,2], multiplayerRP = [18,12,8,-4,-6];
  const outLoss=[6,6,6,9,12,15,18,24];
  function rankScore(rp, place, solo, finished) {
    const loss=outLoss[division(rp)];
    if (!finished) return -Math.min(rp,loss);
    if (!solo && (place===4 || place===5)) {
      const extra=Math.floor((loss-6)/2);
      return Math.max(-rp,multiplayerRP[place-1]-extra);
    }
    if (rp >= summit) return place===1 ? starCost : 0;
    const table=solo?soloRP:multiplayerRP;
    return Math.max(-rp,table[place-1]??0);
  }
  // Only the server's retained, mode-labelled results can prove an old solo
  // finish. PTS, XP, career and season results were already awarded. Keep the
  // original rank snapshots and record a separate, one-time credit on the row.
  function recoverSoloRank(u, day) {
    if (!u?.history?.length || u.soloRankChecked) return;
    const p=u.save;
    seasons(p,day);
    const seen=new Set(), seasonStart=ptsPeriod(p.cycle*4).start;
    let credit=0;
    for(const game of u.history.slice().reverse()){
      if(!game.id || !game.ranked || !isRankRace(game) || game.rankScoring || seen.has(game.id) ||
         !Number.isSafeInteger(game.at) || game.at<seasonStart || game.at>=seasonStart+60*86400000 || !Array.isArray(game.rows))continue;
      const people=game.rows.filter(a=>!a.bot), me=people[0];
      if(people.length!==1 || me.id!==p.code || me.status!=='Finish' || !Number.isInteger(me.place) ||
         me.place<1 || me.place>5 || me.soloCredit!=null)continue;
      if(me.rankBefore!=null||me.rankAfter!=null){
        if(!Number.isFinite(me.rankBefore)||me.rankBefore!==me.rankAfter)continue;
      }else if(!Number.isFinite(me.rp))continue;
      seen.add(game.id);
      const amount=rankScore(me.rankBefore??me.rp,me.place,true,true);
      game.soloRank=true;
      if(amount>0){
        me.soloCredit=amount;
        credit+=amount;
      }
    }
    if(credit){
      p.rp+=credit;
      p.bestRp=Math.max(p.bestRp||0,p.rp);
      p.seasonStats.peak=Math.max(p.seasonStats.peak||0,p.rp);
    }
    // The run counter already included every ranked start, including outs.
    p.rankedHeats=Math.max(p.rankedHeats,p.seasonStats.runs||0);
    u.soloRankChecked=true;
  }
  function record(p, d, s, place, humans, finished, rider, solo) {
    seasons(p, d);
    if (s.endless || humans<1) return 0;
    const c=p.career,a=p.seasonStats,win=finished,mvp=finished&&place===1&&humans>=2;
    a.runs++; if(win)a.wins++; if(mvp)a.mvp++;
    const outfit=rider?.kit?.[2]??p.kit[2];
    countCharacter(a.characters,outfit,win,mvp);
    // Remember the last setup raced in this outfit. The top outfit may
    // change before rollover, so keep a small snapshot per season character.
    if(rider?.kit){
      a.characters[outfit].look={kit:rider.kit.slice(),moves:rider.moves?.slice(),hideScarf:!!rider.hideScarf};
    }
    countCharacter(p.characterStats??={},outfit,win,mvp);
    c.runs++;
    c.distance += Math.floor(s.d);
    if (!finished) c.outs++;
    if(finished){c.wins++;if(place===1)c.firsts=(c.firsts||0)+1}
    if (finished && place <= 3) c.podiums++;
    p.rankedHeats++;
    if (humans >= 2) {
      c.mp++;
      if (mvp) c.mpWins++;
    }
    const rp=rankScore(p.rp,place,solo,finished);
    p.rp += rp;
    a.peak=Math.max(a.peak,p.rp);
    p.bestRp=Math.max(p.bestRp||0,p.rp);
    return rp;
  }
  // Keep legacy entitlements out of the selectable inventory. Historical results remain intact.
  function cleanLook(p){
    if(!p)return;
    if(Array.isArray(p.kit)) for(const [k,base] of [0,1,10].entries())if(gear[p.kit[k]]?.[1]!==k)p.kit[k]=base;
    if(Array.isArray(p.moves)) for(const [k,base] of [0,13,26,39,52].entries())if(moveDefs[p.moves[k]]?.group!==k)p.moves[k]=base;
    if(p.border!=null&&!borders[p.border])p.border=0;
    if(p.avatar>=112&&p.avatar<=114)p.avatar=10;
    if(Array.isArray(p.showcase)&&p.showcase.some(i=>!gear[i]))p.showcase=p.showcase.filter(i=>gear[i]);
  }
  function reset(p, d) {
    cleanLook(p);
    for(const [key,table] of [["owned",gear],["styles",moveDefs],["giftPortraits",gear],["giftBorders",borders]]){
      if(!Array.isArray(p[key])||!p[key].some(i=>!table[i]))continue;
      const archive=p.retiredItems??={};
      archive[key]=[...new Set([...(archive[key]||[]),...p[key].filter(i=>!table[i])])];
      p[key]=p[key].filter(i=>table[i]);
    }
    if (!p.era) {
      let lv = Math.floor(p.xp / 100) + 1;
      p.xp = xpAt(lv) + Math.floor(((p.xp % 100) * (xpAt(lv + 1) - xpAt(lv))) / 100);
      p.oldPoints = p.points;
      p.points = [0, 0, 0];
      p.border = 0;
      p.bonuses = [];
      p.nextSpin = 0;
      p.orbit = false;
      p.era = 3;
    }
    if (!p.revision) {
      if (p.xp >= xpAt(100)) {
        const n = 1 + Math.floor((Math.sqrt(165 * 165 + 60 * p.xp) - 165) / 30);
        p.xp =
          xpAt(n) +
          Math.floor(
            ((p.xp - (180 * (n - 1) + 15 * (n - 1) * (n - 2))) * (xpAt(n + 1) - xpAt(n))) /
              (180 + 30 * (n - 1)),
          );
      }
      p.revision = 4;
    }
    trailState(p);
    p.points[3] ??= 0;
    seasons(p, d);
    if (p.revision === 4) {
      p.avatar = p.owned.find((i) => gear[i]?.[1] === 2 && gear[i][7] === p.avatar) ?? 10;
      p.revision = 5;
    }
    if (!portraitOwned(p, p.avatar)) p.avatar = 10;
    p.diamonds ??= 0;
    ensureMoves(p);
    p.cards ??= 0;
    p.received ??= [];
    p.seenBorders ??= [0];
    p.viewedKit ??= p.owned.slice();
    p.viewedMerry ??= !!trailClaimed(p,0);
    if(p.lastClaim && Date.parse(d)-Date.parse(p.lastClaim)>86400000)p.claims=0;
    if (p.today !== d) {
      p.received = p.received.filter((v) => !v.startsWith('daily'));
      p.today = d;
      p.stats = {};
      p.reward = [];
    }
    for (let [id] of objectives) p.stats[id] ??= 0;
  }
  function draw(p, now) {
    if (now < p.nextSpin) throw Error('Your next free spin is still cooling down.');
    let n = (crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) * 100;
    let index = spinLoot.findIndex((x) => (n -= x[1]) < 0);
    let [label, , cash, id, diamonds=0] = spinLoot[index];
    if (id === 38 && !p.orbit) p.orbit = true;
    else if (id && id !== 38 && !p.owned.includes(id)) p.owned.push(id);
    else if (id) {
      diamonds = Math.round(spinValues[id]*.10);
      label = 'Duplicate · +'+diamonds+' Diamonds';
    }
    p.cash += cash;
    p.diamonds += diamonds;
    p.nextSpin = now + wait;
    return { index, label, id, cash, diamonds };
  }
  function filter(str) {
    if (typeof str !== 'string') throw Error('Text only');
    let s = String(str ?? '')
      .normalize('NFKC')
      .trim()
      .replace(/ +/g, ' ');
    if (
      !s ||
      s.length > 100 ||
      /(?:h\s*t\s*t\s*p|w\s*w\s*w|\bd\s*o\s*t\s*[a-z]{2,}|[a-z0-9]\s*\.+\s*[a-z0-9])/i.test(s) ||
      !/^[a-zA-Z0-9 !?',.-]+$/.test(s) ||
      /(?:https?|ftp|www|dot\s*(?:com|net|org|gg|io)\b|[a-z0-9]\s*\.\s*[a-z0-9]|\d(?:[\s-]*\d){5}|discord|telegram|whatsapp|snapchat|instagram)/i.test(
        s,
      )
    )
      throw Error('Use short English text without links or contact details.');
    if (
      /\b(?:ass|hoe|cum|idiot|moron|stupid|ugly|loser|stfu|wtf|nsfw|xxx|groom|horny|lewd|hentai|bungol|bobo|tanga|inutil|tang ina|pota)\b/i.test(
        s,
      )
    )
      throw Error('Keep messages friendly for all ages.');
    let flat = s
      .toLowerCase()
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/5/g, 's')
      .replace(/[^a-z]/g, '')
      .replace(/(.)\1+/g, '$1');
    if (
      /fuck|fuk|fck|fuc|sht|shit|bitch|nude|naked|penis|vagina|prick|whore|dumbas|porn|sex|slut|niger|niga|dick|pussy|pusy|cunt|retard|kil(yourself|urself)|kys|blowjob|sendpics|boobs|bobs|puta|gago|tangina|pakyu|tite|titi|pepe|kantot|kinangina|pota|ulol|ulol|jakol|tarantado|asshole|ashole/.test(
        flat,
      )
    )
      throw Error('Keep messages friendly for all ages.');
    return s;
  }
  function checkAlias(v) {
    let a = name(v);
    if (!/^[\x20-\x7e]+$/.test(a)) return a;
    filter(a.replaceAll('_', ' ').replaceAll('.', ' '));
    return a;
  }
  const emoji = ['❄️', '💧', '⚡', '💙', '🔥', '🏂', '👑', '🎧', '🏆', '✨', '🧊', '🌈'];
  function name(v) {
    let n = String(v || '')
      .normalize('NFC')
      .trim()
      .replace(/ +/g, ' ');
    if (!/^[\p{L}\p{M}\p{N} _.-]{1,16}$/u.test(n) || !/[^\s_.-]/.test(n))
      throw Error('Use 1–16 letters, numbers, spaces, dots, dashes or underscores.');
    return n;
  }
  function initUser(k, d, raw, member = false) {
    let prev = raw || {},
      alias = 'Rider' + (100 + (hash(k) % 900));
    try {
      alias = name(prev.alias);
    } catch {}
    let p = {
      alias,
      member,
      avatar: 0,
      cash: 0,
      xp: 0,
      drops: 0,
      wins: 0,
      claims: 0,
      bestM: 0,
      lastClaim: prev.lastClaim || '',
      invites: 0,
      invitePending: 0,
      showcase: [],
      points: [0, 0, 0],
      owned: [0, 1, 10],
      kit: [0, 1, 10],
      code:
        hash('share:' + k)
          .toString(36)
          .toUpperCase()
          .padStart(7, '0') +
        hash('f' + k)
          .toString(36)
          .slice(-3)
          .toUpperCase(),
    };
    for (let f of ['cash', 'xp', 'drops', 'wins', 'claims', 'diamonds', 'invites', 'invitePending'])
      if (Number.isSafeInteger(prev[f]) && prev[f] > 0) p[f] = prev[f];
    if (Array.isArray(prev.owned))
      for (let id of prev.owned)
        if (Number.isInteger(id) && gear[id] && !p.owned.includes(id)) p.owned.push(id);
    if (Array.isArray(prev.kit))
      for (let id of prev.kit) if (p.owned.includes(id)) p.kit[gear[id][1]] = id;
    if (Array.isArray(prev.showcase))
      p.showcase = prev.showcase.filter((id) => Number.isInteger(id) && p.owned.includes(id)).slice(0, 3);
    reset(p, d);
    if (prev.today === d && prev.stats && Array.isArray(prev.reward)) {
      Object.assign(p.stats, prev.stats);
      p.reward = prev.reward;
    }
    return { save: p, v: 2 };
  }
  function publicInfo(p, d) {
    if (d) seasons(p, d);
    return {
      id: p.code,
      rp: p.rp || 0,
      bestRp: p.bestRp ?? p.rp ?? 0,
      rankedHeats: p.rankedHeats || 0,
      name: displayName(p),
      squad: p.squad || '',
      stars: stars(p.rp),
      avatar: p.avatar, picRef:p.picRef,
      border: p.border,
      kit: p.kit.slice(),
      moves: p.moves?.slice(),
      hideScarf: !!p.hideScarf,
      showcase: (p.showcase || []).slice(0, 3),
      level: level(p),
    };
  }
  function bots(roster, seed, single=false, previous=null) {
    let rand = engine.random(seed),
      fits = gear
        .map((e,i) => e[1]===2 && i>10 && (single||!engine.diamond(i)) && e[2]!==null ? i : 0)
        .filter(i => i && i!==previous?.avatar && !roster.some(q=>q.kit[2]===i));
    let names = [
      'Cocoa',
      'Nori',
      'Pixel',
      'Pebble',
      'Maple',
      'Fizz',
      'Boba',
      'Chilly',
      'Mochi',
      'Zippy',
      'Flick',
      'Koko',
    ].filter(n=>n!==previous?.name && !roster.some(p=>p.name.toLowerCase()===n.toLowerCase()));
    let take = (a) => a.splice(Math.floor(rand() * a.length), 1)[0];
    const limit=single?roster.length+1:5;
    while (roster.length < limit) {
      let o = take(fits);
      roster.push({
        name: take(names),
        avatar: o,
        bot: true,
        moves: moveTypes.map((_, i) => ((choices)=>choices[hash(seed+'pose'+i+o)%choices.length].id)(moveDefs.filter(v=>v.group===i))),
        kit: [take([0, 2, 4, 6, 8, 27, 29, 31, 33]), take([1, 3, 5, 7, 9, 28, 30, 32, 34]), o],
      });
    }
  }
  function award(db, u, r, s, all, day) {
    let p = u.save;
    reset(p, day);
    const finished = !s.out && !s.endless && s.done;
    let human = r.present.filter(Boolean).length,
      order = place(s, all);
    if(r.custom)return {custom:true,order,human,finished,practice:false,meters:Math.floor(s.d),lives:s.lives,
      seasonal:null,squadGift:0,newStars:0,rp:0,pts:0,xp:0,gain:0};
    // Count human seats at the draw. CPU fillers, missing heartbeats and
    // spectators cannot turn a multiplayer lobby into a solo bonus.
    const soloRank=isRankRace(r) && (r.keys?.length??human)===1 && human===1;
    if(isRankRace(r))recoverSoloRank(u,day);
    const pts = !isRankRace(r)||human<1 ? 0 : finished ? prizes[order-1] :
      s.out && s.done ? -Math.min(2,livePTS(p)) || 0 : 0;
    let xp = r.practice ? 0 : Math.floor(s.d / 50) + s.tricks * 3 + Math.floor(s.drops * 0.32) + (finished ? 25 : 0);
    let gain = s.drops + (!r.practice && finished ? 10 : 0);
    p.cash += gain;
    p.xp += xp;
    ensureMoves(p);
    p.drops += s.drops;
    if(pts<0)p.ptsLost=(p.ptsLost||0)-pts;
    else if(pts>0)p.points[r.i]+=pts;
    const rp = !isRankRace(r) ? 0 : record(p, day, s, order, human, finished, r.roster?.[s.slot],soloRank);
    let st = p.stats;
    if (!r.practice) {
      for (let k of ['casts', 'pads', 'clears', 'magCount', 'airtime']) st[k] += s[k] || 0;
      st.meters += Math.floor(s.d);
      if (s.endless) st.classic += Math.floor(s.d);
      else st.heats++;
      if (finished) {
        st['map' + r.i]++;
        if (s.lives === 2 && !s.crashes) st.perfect++;
        if (order <= 3) st.top++;
      }
      st.tricks += s.tricks;
      st.rushes += s.rushes;
      st.drops += s.drops;
      st.combo = Math.max(st.combo, s.bestCombo);
      if (s.endless) p.bestM = Math.max(p.bestM, Math.floor(s.d));
    }
    if (finished && !r.practice) {
      p.wins++;
      st.runs++;
      if (u.ref && !u.paid) {
        let dest = db.users[u.ref]?.save;
        if (dest && dest !== p && dest.invites < 50) {
          dest.invites++;
          dest.cash += 350;
        }
        u.paid = true;
      }
    }
    // Only humans from the roster captured at the start can earn the group bonus.
    let squadGift = 0;
    const tag = r.roster?.[s.slot]?.squad;
    if (
      tag &&
      !r.practice &&
      !s.endless &&
      r.id &&
      r.present[s.slot] &&
      s.d >= 100 &&
      r.roster.some(
        (a, j) => j !== s.slot && r.present[j] && !a.bot && a.squad === tag && all[j]?.d >= 100,
      )
    ) {
      const recent = (u.teamHeats ??= []);
      if (!recent.includes(r.id)) {
        recent.unshift(r.id);
        recent.splice(20);
        squadGift = 35;
        p.teamBank = (p.teamBank || 0) + squadGift;
      }
    }
    let seasonal = null;
    if (dec(day) && !s.endless && !r.practice && r.i === 3) {
      let qualifies =
        s.d > 30 &&
        r.present[s.slot] &&
        r.friendPairs?.[s.slot]?.some(
          (friend, j) =>
            friend &&
            r.present[j] &&
            all[j].d > 30 &&
            u.friends?.includes(r.roster[j].id) &&
            db.users[r.keys[j]]?.friends?.includes(p.code),
        );
      const w=trailState(p);
      let earned=0;
      if(qualifies){
        const gains=[s.drops,s.tricks,s.clears,Number(finished),Number(finished&&order<=3)];
        badges.forEach((b,i)=>{
          if(w.claimed[i])return;
          const n=Math.max(0,Math.min(b[2]-w.counts[i],gains[i]||0));
          w.counts[i]+=n; earned+=n;
        });
        trailState(p);
      }
      seasonal = { paired: !!qualifies, earned, step: w.step, progress: w.progress };
    }
    return {
      seasonal,
      squadGift,
      wonGems:s.wonGems||0,newStars: Math.max(0,stars(p.rp) - stars(p.rp - rp)),
      // Capture the actual settlement, including rank floors and season changes.
      rankAfter: isRankRace(r) ? p.rp : undefined, soloRank,
      rp,
      pts,
      xp,
      gain,
      order,
      human,
      finished,
      practice: !!r.practice,
      meters: Math.floor(s.d),
      lives: s.lives,
    };
  }
  function remember(user, r, states, now) {
    const history = (user.history ??= []),
      old = history.find((x) => x.id === r.id);
    if (!old && user.room !== r.id) return;
    // Keep a private rematch offer for this rider's latest completed run, including solo runs.
    // The course, mode and eligible headcount come from the server, never the join payload.
    if(user.room===r.id&&(r.endless||states.every(s=>s.done))){
      user.rematch={id:r.id,lobbyId:r.lobbyId||r.id,pin:r.custom?r.pin:undefined,i:r.i,seed:r.seed,endless:!!r.endless,practice:!!r.practice,custom:!!r.custom,
        cpuSlots:r.cpuSlots,cpuDraws:r.cpuDraws,fillers:r.roster.filter(v=>v.bot),count:Math.max(1,r.present.filter(Boolean).length)};
    }
    const rows = engine.standings(states, r.roster);
    for (const a of rows) {
      if (a.status === 'Racing' || r.endless) a.place = null;
      // Standings are sorted by place. Rewards are indexed by starting slot.
      // Never look up a rider's later profile when the remaining riders finish.
      const result = r.rewards?.[a.slot];
      if (!a.bot && isRankRace(r) && Number.isFinite(result?.rankAfter)) {
        a.rankAfter = result.rankAfter;
        a.rankBefore = result.rankAfter - result.rp;
        a.rankPTS = result.pts;
      }
    }
    const rec = {
      id: r.id,
      i: r.i,
      endless: r.endless,
      custom:!!r.custom, ranked: isRankRace(r), practice:!!r.practice,
      rankScoring:2, soloRank: isRankRace(r) && r.keys?.length===1,
      at: old?.at || now,
      rows,
    };
    if (old) Object.assign(old, rec);
    else {
      history.unshift(rec);
      history.splice(20);
    }
  }
  // Used for both the composer and the worker. The entered host stays visible.
  function chatURL(input) {
    if(input==null||input==='')return '';
    const fail=()=>{throw Error('Use a public https:// link without sign-in details.')};
    if(typeof input!=='string'||input.length>2048||/[\s\\<>"\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(input))fail();
    let url;
    try{url=new URL(/^https?:\/\//i.test(input)?input:'https://'+input)}catch{fail()}
    if(url.protocol!=='https:'||url.port||url.username||url.password||url.href.length>2048||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]+$/i.test(url.hostname)||
      /\.(?:localhost|local|internal|lan|home|invalid|onion)$/i.test(url.hostname))fail();
    return url.href;
  }
  function request(db, k, action, data, now, cp, local = false, verified = false, ownerChat = null) {
    let d = new Date(now).toISOString().slice(0, 10),
      i = [0, 1, 2, 3].includes(data.i) ? data.i : 0;

    // Preserve first-place counts and recover earlier finishes from retained history.
    if(!db.raceOnly)for(const u of [db.users?.[k]].filter(Boolean)){
      const v=u.save;
      if(!v||v.finishRate||v.finishBackfill)continue;
      v.finishBackfill=true;
      const extra={};
      for(const rec of u.history||[]){
        if(rec.custom||rec.practice||rec.endless)continue;
        const row=rec.rows.find(r=>!r.bot&&r.id===v.code);
        if(row?.status==='Finish'&&row.place>1)extra[row.kit[2]]=(extra[row.kit[2]]||0)+1;
      }
      for(const table of [v.characterStats,v.seasonStats?.characters]){
        if(!table)continue;
        for(const [id,r] of Object.entries(table)){
          r.firsts=r.wins;
          r.wins=Math.min(r.matches,(r.wins||0)+(extra[id]||0));
        }
        if(Object.keys(table).length===1&&Object.values(table)[0].matches===v.career?.runs)
          Object.values(table)[0].wins=v.career.runs-v.career.outs;
      }
    }
    const teams = (db.squads ??= {});
    let rooms = (db.rooms ??= {}),
      users = (db.users ??= {}),
      live = (db.live ??= {});
    for (let [id, a] of Object.entries(live)) if (now - a.at > 7500) delete live[id];
    // Retain an unfinished run until its riders can settle their saved checkpoints.
    for (let [id, a] of Object.entries(rooms)) if (now - a.at > 180000 &&
      !(a.phase==='run' && a.sessions && !a.archived)) delete rooms[id];
    let u = users[k];
    if (!u && action === 'hello')
      u = users[k] = initUser(k, d, local ? data.old : null, local && !!data.oldMember);
    if (!u) throw Error('Unknown rider code');
    if (!db.raceOnly && !u.v) u = users[k] = initUser(k, d, u.save, true);
    let p = u.save;
    if(!db.raceOnly){reset(p,d);recoverSoloRank(u,d)}
    let room = rooms[u.room],
      slot = room?.keys.indexOf(k);
    const tab=typeof data.raceTab==='string' && /^[a-f0-9]{32}$/.test(data.raceTab)?data.raceTab:null;
    const activeSeat=()=>room?.phase==='run' && !room.archived && slot>=0 && room.sessions?.[k];
    const blocked=()=>{
      const seat=activeSeat();
      return !!seat && (seat.tab!==tab || !!seat.gone);
    };
    function raceStatus(){
      const seat=activeSeat(),locked=blocked();
      return {raceLocked:locked,inRace:!!seat,
        handoff:locked&&!seat.gone&&!room.states?.[slot]?.done&&!room.verify?.[slot]?.done
          ?{id:room.id,generation:seat.generation||0,solo:!!room.solo}:null};
    }
    const save = () => ({ save: p });

    u.friends ??= [];
    u.inbox ??= [];
    u.invited ??= [];
    u.sent ??= [];
    u.ignored ??= [];
    u.seen = now;
    if (action !== 'leave') live[k] = { at: now };
    let lookup;
    const find=code=>(lookup??=new Map(Object.entries(users).map(row=>[row[1].save.code,row]))).get(code);
    const rider = (key) => {
      let a = users[key],
        r = rooms[a.room];
      if (!live[key] || r?.states?.[r.keys.indexOf(key)]?.done) r = null;
      return {
        ...publicInfo(a.save, d),
        online: !!live[key],
        seen: a.seen || 0,
        i: r?.phase==='queue'?null:r?.i??-1,
        activity: r?.endless ? 'Endless' : r?.phase === 'queue' ? 'Lobby' : r?.practice ? 'YOU VS CPU' : r?.watchers?.some(v=>v.key===key) ? 'Spectating' : r ? 'Racing' : 'Home',
        count: r?.keys.filter((id) => !!live[id]).length || 0,
        incoming: u.inbox.includes(a.save.code),
        open: !r?.custom && !r?.rematch && !r?.practice && queueOpen(r) && r.keys.length < 5,
        room: !r?.custom && !r?.rematch && !r?.practice && queueOpen(r) ? r.id : null,
        friend: u.friends.includes(a.save.code),
        asked: u.sent.includes(a.save.code),
      };
    };
    const byId = (code) => {
      let pair = find(code);
      return pair ? rider(pair[0]) : null;
    };
    const ptsNow=ptsRound(d);
    const board = (n=ptsNow) => {
      const out=[];
      for(const user of Object.values(users)){
        const v=user.save;
        if(user.v!==2||!v.era)continue;
        // An offline rider's final score is readable even before their next sign-in.
        const live=savedRound(v)===n;
        const points=live?livePTS(v):v.ptsLog?.[n]?.points;
        if(!points)continue;
        if(n===ptsNow)out.push({...publicInfo(v,d),points});
        else out.push({id:v.code,...(live?ptsRecord(v):v.ptsLog[n])});
      }
      return out.sort((a,b)=>b.points-a.points||a.id.localeCompare(b.id));
    };
    const thread = (to) => [p.code, to].sort().join('-');
    const chatLog = (to) => db.direct?.[thread(to)] || [];
    // Resolve against public rider data at read time, including older messages.
    // Never persist or accept a rank supplied by a chat client.
    const rankedChat=log=>log.map(m=>{
      const sender=find(m.from)?.[1]?.save;
      return sender?{...m,tier:division(sender.rp||0)}:m;
    });
    function startCooldown(to){
      if(u.inviteUntil?.[to]>now)throw Error('Invite again in '+Math.ceil((u.inviteUntil[to]-now)/1000)+'s.');
      const until=u.inviteUntil??={};
      for(const id of Object.keys(until))if(until[id]<=now)delete until[id];
      until[to]=now+10000;
    }
    function offers(){
      u.invited = u.invited.filter(
        (v) => v.room!==u.room && !u.ignored.includes(v.from) &&
          rooms[v.room]?.phase === 'queue' &&
          queueOpen(rooms[v.room]) && rooms[v.room].keys.length<5 &&
          rooms[v.room].keys.includes(find(v.from)?.[0]) && find(v.from)?.[1].room === v.room,
      );
      const teamOffers=p.squad?[]:Object.values(teams).filter(t=>t.invites?.includes(p.code));
      const sender=code=>{
        const from=byId(code);
        if(!from)return null;
        const {name,rp,avatar,border,picRef}=from;
        return {name,rp,avatar,border,picRef};
      };
      return {
        now, cooldowns:u.inviteUntil||{},
        teamInvites:teamOffers.map(t=>t.tag),
        teamSenders:teamOffers.map(t=>sender(t.inviteBy?.[p.code]||t.leader)),
        invitations:u.invited.map(v=>({...v,custom:!!rooms[v.room].custom,...sender(v.from),i:rooms[v.room].i})),
      };
    }
    function social() {
      return {
        ...offers(), globalSeen:u.globalSeen||0,
        players: Object.keys(live)
          .filter((key) => key !== k)
          .map(rider),
        friends: u.friends.map(byId).filter(Boolean),
        requests: u.inbox.map(byId).filter(Boolean),
        squadEmblem: teams[p.squad]?.emblem ?? 0,
        squadRenameAfter: teams[p.squad]?.renameAfter||0,
        teamRequests: (teams[p.squad]?.leader===p.code||teams[p.squad]?.admins?.includes(p.code))?teams[p.squad]?.requests?.length||0:0,
        top: board().slice(0, 100),
        messages: rankedChat((db.chat || []).filter((m) => !u.ignored.includes(m.from)).slice(-40)),
        ignored: u.ignored,
        sent: u.sent,
        unread: u.friends.filter(
          (v) =>
            !u.ignored.includes(v) &&
            chatLog(v).some((m) => m.from === v && m.at > (u.read?.[v] || 0)),
        ),
      };
    }
    // Only original riders should see the private rematch count. Reuse their
    // existing presence refresh, without polling the leaderboard or room again.
    function returnSeats(){
      const offer=u.rematch;
      if(!offer||offer.endless||offer.id!==data.resultOf||offer.id!==u.history?.[0]?.id)return;
      const next=Object.values(rooms).find(r=>r.phase==='queue'&&r.rematch===offer.id);
      const joined=next?next.keys.filter(id=>live[id]&&users[id]?.room===next.id).length:0;
      return {id:offer.id,total:offer.count,joined};
    }
    const info = () => ({ ...save(), cp, day: d, ...social(), ...raceStatus(),returnSeats:returnSeats() });
    function other() {
      let pair = find(data.to);
      if (!pair || pair[0] === k) throw Error('Choose another rider');
      let [id, f] = pair;
      if (f.ignored?.includes(p.code)) throw Error('Rider unavailable');
      f.friends ??= [];
      f.inbox ??= [];
      f.sent ??= [];
      f.invited ??= [];
      return [id, f];
    }
    function respond(ok) {
      let [, f] = other();
      if (!u.inbox.includes(data.to)) throw Error('Request expired');
      u.inbox = u.inbox.filter((c) => c !== data.to);
      f.sent = f.sent.filter((c) => c !== p.code);
      if (ok) {
        u.friends.push(data.to);
        f.friends.push(p.code);
      }
      return info();
    }
    const rankedRoom=r=>r&&isRankRace(r)&&!r.rematch;
    const queueOpen=r=>r?.phase==='queue'&&(!r.counting||(rankedRoom(r)&&r.until>now));
    function audience(r,name,joined,squad=''){
      r.crowd={seq:(r.crowd?.seq||0)+1,name,joined,...(squad?{squad}:{})};
    }
    function expireViewers(r){
      if(!r.watchers?.length)return;
      r.watchers=r.watchers.filter(w=>{
        if(now-w.at<12000)return true;
        audience(r,w.name,false,w.squad);return false;
      });
    }
    function dropComms(r,key){
      const code=users[key]?.save.code;
      if(r.talk)delete r.talk[code];
      if(r.rtc)r.rtc=r.rtc.filter(v=>v.to!==code&&v.from!==code);
    }
    function adjustCountdown(r){
      if(r.phase!=='queue'||!r.counting)return;
      if(needsOpponent(r,r.keys.length)){
        r.counting=false;
        delete r.until;
        r.lobbyRev=(r.lobbyRev||0)+1;
        return;
      }
      if(!isRankRace(r)||!r.keys.length)return;
      // Count the time already spent waiting. Switching seats cannot push
      // the start beyond the original 30-second window or reset a group timer.
      const alone=r.keys.length===1;
      if(alone===!!r.waitingSolo)return;
      r.waitingSolo=alone;
      r.countStart??=r.until-groupWaitMs;
      const before=r.until;
      r.until=alone?r.countStart+soloWaitMs:Math.min(before,now+groupWaitMs);
      if(before===r.until)return;
      r.windowMs=soloWaitMs;
      r.lobbyRev=(r.lobbyRev||0)+1;
    }
    function removeSeat(r,index){
      const [id]=r.keys.splice(index,1);
      dropComms(r,id);
      if(r.sessions)delete r.sessions[id];
      if(r.pendingViews)delete r.pendingViews[id];
      if(users[id]?.room===r.id)users[id].room=null;
      if(r.asked)r.asked=r.asked.filter(code=>code!==users[id]?.save.code);
      r.lobbyRev=(r.lobbyRev||0)+1;
      adjustCountdown(r);
      return id;
    }
    function refreshSeats(r){
      for(let j=r.keys.length-1;j>=0;j--){
        const id=r.keys[j];
        // A watching tab needs one round trip to acknowledge its seat.
        if(r.pendingViews?.[id]>now && users[id]?.room===r.continuedFrom)continue;
        if(!live[id] || users[id]?.room!==r.id)removeSeat(r,j);
      }
    }
    // Keep one lobby across heats. Each heat still needs its own history and replay ID.
    function continueLobby(prior,watching=false){
      const from=prior.id, prev=rooms[from];
      let next=rooms[prev?.after]||Object.values(rooms).find(r=>r.continuedFrom===from);
      if(next && !queueOpen(next))throw Error('The next race has already started.');
      if(!next){
        if(prior.custom&&!prior.pin)throw Error('This private room expired. Create a new one.');
        const id=now.toString(36)+Math.random().toString(36).slice(2,10);
        next=rooms[id]={id,lobbyId:prior.lobbyId||from,continuedFrom:from,
          phase:'queue',keys:[],at:now,i:null,seed:cp.digest+'|'+d+'|'+id,
          ...(prior.custom?{custom:true,pin:prior.pin}:{}),
          ...(prior.practice?{practice:true,cpuSlots:prior.cpuSlots,cpuDraws:prior.cpuDraws}:{}),
        };
        if(prev)prev.after=id;
      }
      refreshSeats(next);
      if(next.keys.includes(k)&&u.room===next.id){
        data.id=next.id;
        return sync(next);
      }
      if(watching && next.keys.includes(k) && !next.pendingViews?.[k])throw Error('Seat expired.');
      if(next.keys.length>=5&&!next.keys.includes(k))throw Error('This lobby is full.');
      leave();
      if(!next.keys.includes(k))next.keys.push(k);
      if(next.pendingViews)delete next.pendingViews[k];
      // Put active spectators on the roster even when a finisher gets here first.
      // Do not transfer their gameplay lease before their own watchNext request.
      if(prev && rankedRoom(prev)){
        expireViewers(prev);
        for(const w of prev.watchers||[]){
          if(next.keys.length>=5||next.keys.includes(w.key)||users[w.key]?.room!==from||!live[w.key])continue;
          next.keys.push(w.key);
          (next.pendingViews??={})[w.key]=now+7000;
        }
      }
      next.lobbyRev=(next.lobbyRev||0)+1;
      u.room=data.id=next.id;
      delete u.removedFrom;
      return sync(next);
    }
    // Send only recent public race cues, on the same 60 Hz clock as motion.
    // Never expose item targets, input logs or account data to a spectator.
    function watchCues(r){
      const cues=[];
      for(const [,slot,event,,tick,combo] of r.events||[]){
        if(tick>r.frame-60)cues.push([tick,slot,event,combo]);
      }
      return cues;
    }
    function watchPacket(r){
      if(action==='watchRace'&&data.view===1)
        return {motion:r.states.map(engine.wire),taken:r.states[0].taken,frame:r.frame,cues:watchCues(r),over:!!r.archived};
      return pack(r,{phase:'watch',states:r.states,over:r.archived===true,crowd:r.crowd});
    }
    function leave() {
      if(room?.watchers?.some(w=>w.key===k)){
        room.watchers=room.watchers.filter(w=>w.key!==k);
        audience(room,displayName(p),false,p.squad);
      }
      if (room && slot >= 0) {
        if (room.phase === 'queue') {
          removeSeat(room,slot);
          if (!room.keys.length) delete rooms[room.id];
        } else if (room.states && !room.states[slot].done) {
          let s = room.states[slot];
          (room.tape??=[]).push([room.frame,slot,-1]);
          s.done = s.out = true;
          s.lives = 0;
          if (!room.custom && !room.practice && room.present?.[slot] && room.frame > 0)
            record(p, d, s, 0, room.present.filter(Boolean).length, false,room.roster[slot]);
        } else if (room.solo) delete rooms[room.id];
      }
      u.room = null;
      room = null;
    }
    function pack(r, base) {
      return {
        ...base,
        jewels:!!r.jewels,host:r.keys[0]===k,rev:r.lobbyRev||0,
        id: r.id,lobbyId:r.lobbyId||r.id,
        i: r.i,
        seed: r.seed,
        laps: r.laps, circuit:!!r.circuit, rules:r.rules||1,
        roster: r.roster,
        slot: r.keys.indexOf(k),
        start: r.start - now,
        solo: r.solo,
        endless: r.endless,
        custom:!!r.custom, practice: !!r.practice, rematch:!!r.rematch,
      };
    }
    function archive(r,states){
      if(r.endless||r.archived||!states.every(s=>s.done))return;
      r.archived=true;
      const {id,seed,i,roster,laps,tape}=r;
      const ar=db.archives??={};
      ar[id]={version:1,jewels:!!r.jewels,rules:r.rules||1,circuit:!!r.circuit,id,seed,i,roster,laps,tape:tape||[],at:now,rows:engine.standings(states,roster),frames:Math.max(...states.map(s=>s.t)),finalStart:Math.max(...states.map(s=>s.launchAt||0))};
      if(local)for(const k of Object.keys(ar).slice(0,-80))delete ar[k];
    }
    function grid(r, race=false) {
      const seats=r.keys.map(id=>publicInfo(users[id].save,d));
      if(r.practice){
        if(!r.cpuDraws){
          const generated=seats.slice();
          bots(generated,r.seed);
          r.cpuDraws=generated.slice(1);
        }
        for(let i=0;i<4;i++)seats.push(r.cpuSlots?.[i]?r.cpuDraws[i]:null);
      }else if(r.rematch&&r.fillers&&!r.custom&&!r.endless){
        if(seats.length===r.returnCount)seats.push(...r.fillers);
      }else if(race&&!r.endless&&!r.custom)bots(seats,r.seed);
      return seats;
    }
    function setup(r) {
      r.phase='run';
      if(!r.rematch)r.i=r.endless?0:Math.floor(Math.random()*4);
      else for(const id of r.keys)delete users[id].rematch;
      r.roster=grid(r,true).filter(Boolean);
      r.present = r.keys.map(() => false);
      r.friendPairs = r.keys.map((id, a) =>
        r.keys.map(
          (key, b) =>
            a !== b &&
            users[id].friends.includes(users[key].save.code) &&
            users[key].friends.includes(users[id].save.code),
        ),
      );
      r.solo = r.keys.length === 1 && !rankedRoom(r);
      r.jewels=!!(!r.custom&&!r.practice&&!r.endless&&r.keys.length>=2);
      delete r.talk;delete r.rtc;
      r.start=now+(r.endless?5000:courseDrawMs+lineupMs);
      for(const seat of Object.values(r.sessions||{}))seat.at=now;
      // Keep older rooms and their replays on their original collision rules.
      r.rules=7;r.laps=r.endless?1:2;r.circuit=!r.endless;
      r.tape=[];
      // New rooms leave a common 100 ms window for inputs in flight.
      // Older races keep the window they started with.
      r.inputWindow=6;
      r.frame = 0;
      r.events = [];
      r.seq = 0;
      r.pending = [];
      r.rewards = [];
      if (!r.solo) r.states = r.roster.map((_, j) => compact(engine.startState(r,j)));
    }
    function outAt(r,s,j){
      if(s.done)return;
      (r.tape??=[]).push([r.frame,j,-1]);
      s.done=s.out=true;
      s.lives=s.down=0;
    }
    function touchSeat(seat){
      if(seat && now-seat.at>=1750)seat.at=now;
    }
    function sync(r,viewer=false) {
      if(!r||r.id!==data.id||(!viewer&&!r.keys.includes(k)))throw Error(u.removedFrom===data.id?'Removed by host. You can rejoin.':'Race closed');
      // Only a seated client can renew this lease. A different tab's home
      // heartbeat must never count as this rider's gameplay heartbeat.
      if(!viewer && tab && r.phase==='queue' && (action==='join'||action==='watchNext')){
        (r.sessions??={})[k]={tab,at:now};
      }
      const seat=r.sessions?.[k];
      if(!viewer && seat && seat.tab!==tab)throw Error('This lobby is open in another tab.');
      if(!viewer)touchSeat(seat);
      if(now-r.at>=4000) r.at=now;
      if (r.phase === 'queue') {
        const previousDeadline=r.until;
        // Check the current seats before the draw, even on the last countdown tick.
        if(!r.endless && (!r.counting || isRankRace(r)||r.rematch))refreshSeats(r);
        adjustCountdown(r);
        if (!r.endless && (!r.counting || r.until > now)) {
          const seats=grid(r);
          const seatsOnly=action==='sync'&&data.seatsOnly===true;
          return {
            ...(seatsOnly?{seatsOnly:true,now}:offers()),phase:'queue',custom:!!r.custom,host:r.keys[0]===k,practice:!!r.practice,rematch:!!r.rematch,
            returnCount:r.returnCount,id:r.id,lobbyId:r.lobbyId||r.id,i:r.i,counting:!!r.counting,ms:r.counting?r.until-now:0,
            ...(r.counting?{countStart:r.countStart,windowMs:r.windowMs||groupWaitMs,cutMs:Math.max(0,previousDeadline-r.until)}:{}),
            seats,roster:seats.filter(Boolean),rev:r.lobbyRev||0,asked:r.asked||[],
            talk:r.talk||{},signals:(r.rtc||[]).filter(m=>m.to===p.code&&m.at>now-18000&&!u.ignored.includes(m.from)),
            messages:(r.messages||[]).filter(m=>!u.ignored.includes(m.from)),
            friends:seatsOnly||r.counting||r.practice||r.rematch||r.keys.length===5?[]:Object.keys(live)
              .filter(id=>!r.keys.includes(id)).map(rider).filter(v=>v.i==null||v.i<0)
              .sort((a,b)=>Number(b.friend)-Number(a.friend)),
          };
        }
        setup(r);
      }
      slot = r.keys.indexOf(k);
      if (r.solo) return pack(r, { phase: 'run' });
      if(now>=r.start)delete r.messages;
      let target = Math.min(24000, Math.max(0, Math.floor((now - r.start) * 0.06)));
      const fast=data.protocol===2 && data.playing===true;
      expireViewers(r);
      const windowTicks=r.inputWindow||3;
      const snapshot=()=>({taken:r.states[0].taken,crowd:r.crowd,wallet:(data.rescue||r.jewels)?[p.diamonds,p.revives||0]:null,start:r.start-now,frame:r.frame,lag:Math.max(0,Math.floor((now-r.start)*.06)-r.frame),ack:r.ack?.[slot]||0,seq:r.seq,rows:r.states.map(engine.wire),events:r.events.filter(ev=>ev[1]===slot&&ev[0]>(data.after||0))});
      // Concurrent readers can reuse a fresh committed frame. Never skip an input,
      // a revive, presence registration or a finish to suppress a write.
      if(fast&&!data.keys&&!data.taps?.length&&!data.rescue&&!r.states[slot].done&&
         !r.keys.some((id,j)=>r.sessions?.[id]?.gone&&!r.states[j].done)&&
         (now<r.start-200 || (r.controls && r.present[slot] && !r.controls.some(q=>q?.length) &&
           target-r.frame<=windowTicks+(r.keys.length>=3?6:4))))return snapshot();
      let states = r.states.map((row, j) => engine.resumeCircuit(r,j,row));
      // A Back/close request can arrive between two frames. Resolve it even
      // if no simulation ticks are due or no other browser is still connected.
      for(let j=0;j<r.keys.length;j++){
        const seat=r.sessions?.[r.keys[j]];
        if(seat?.gone || (seat && now-Math.max(r.start,seat.at)>12000))outAt(r,states[j],j);
      }
      // A slow first gameplay packet can miss the multiplayer join window.
      // A lone rider has no competing seat. Accept their first live input
      // while their race is still open, never a spectator or a closed seat.
      const soloStart=isRankRace(r)&&r.keys.length===1&&!r.archived;
      if (!viewer && now>=r.start-200 && now<r.start+(soloStart?12000:6500) && data.playing && !states[slot].done)
        r.present[slot]=true;
      if (data.keys && Number.isInteger(data.keys))
        r.pending[slot] = (r.pending[slot] || 0) | (data.keys & 31);
      // Consume ordered button edges once, even if the previous reply was lost.
      // Clients can never rewind a committed frame or advance the server clock.
      if(fast){
        r.ack??=[];r.controls??=[];
        const q=r.controls[slot]??=[];
        for(const edge of (Array.isArray(data.taps)?data.taps:[]).slice(0,16)){
          if(q.length>=16)break;
          if(!Array.isArray(edge)||edge.length!==3||!edge.every(Number.isSafeInteger))continue;
          if(edge[0]!==((r.ack[slot]||0)+q.length+1))continue;
          q.push([edge[0],Math.max(r.frame+1,Math.min(target+1,edge[1])),edge[2]&31]);
        }
      }
      // Buffer inputs equally for everyone, independent of the client clock.
      if(r.controls)target=Math.max(0,target-windowTicks);
      let emit = (s, e, a) => {
        if(e==='jewel'&&r.jewels&&r.present[s.slot]&&r.present.filter(Boolean).length>=2&&users[r.keys[s.slot]]?.room===r.id){
          // User and room revisions commit in one batch, even on concurrent sync retries.
          db.requireAccounts?.();
          users[r.keys[s.slot]].save.diamonds++;
        }
        r.events.push([++r.seq, s.slot, e, a, r.frame+1, e==='drop'?s.combo:0]);
        if (r.events.length > 128) r.events.shift();
      };
      const settleRider=(j,s,who)=>{
        if(s.done && !r.rewards[j] && r.present[j] && users[who].room===r.id){
          db.requireAccounts?.();
          r.rewards[j]=award(db,users[who],r,s,states,d);
        }
      };
      for(let j=0;j<r.keys.length;j++)settleRider(j,states[j],r.keys[j]);
      while (r.frame < target && !states.every((s) => s.done)) {
        let due = r.frame === target - 1;
        const ops=due?r.pending:[];
        if(r.controls)for(let j=0;j<r.keys.length;j++){
          const q=r.controls[j];
          if(q?.length && q[0][1]<=r.frame+1){
            const [num,,mask]=q.shift();
            r.ack[j]=num;
            ops[j]=(ops[j]||0)|mask;
          }
        }
        for(let j=0;j<r.keys.length;j++){
          const v=states[j],ask=j===slot?data.rescue:null;
          if(ask&&v.down&&ask.fell===v.fell&&r.frame>=target-1){
            if(ask.pay==='pass')ops[j]=64;
            else if(spendRevive(users[r.keys[j]].save,ask.pay))ops[j]=32;
          }
          if(ops[j]&&!v.done)(r.tape??=[]).push([r.frame,j,ops[j]]);
        }
        if(r.jewels&&r.frame===420&&r.present.filter(Boolean).length<2)for(const s of states)s.gemMask=7;
        advance(states, r.roster, ops, emit);
        if (due) r.pending = [];
        r.frame++;
        for (let j = 0; j < r.keys.length; j++) {
          let s = states[j],
            who = r.keys[j];
          if (!s.done && r.frame > 420 && (!live[who] || !r.present[j])) outAt(r,s,j);
          settleRider(j,s,who);
        }
      }
      // Any transition to settlement needs full records for awards and replays.
      if (states.slice(0, r.keys.length).every((s) => s.done)) {
        db.requireAccounts?.();
        if(!r.tail&&states.some(s=>!s.done))r.tail=states.map(s=>({...compact(s),taken:s.taken?.slice()}));
        for (let i = 0; i < 10000 && states.some((s) => !s.done); i++) advance(states, r.roster, []);
      }
      archive(r,states);
      r.states = states.map(compact);
      if (r.rewards.some(Boolean)) {
        let sig = states.map((s) => (s.done ? '1' : '0')).join('');
        if (sig !== r.recorded) {
          db.requireAccounts?.();
          r.recorded = sig;
          r.keys.forEach((key, j) => {
            if (r.rewards[j]) remember(users[key], r, states, now);
          });
        }
      }
      if(viewer)return watchPacket(r);
      let reward = r.rewards[slot];
      if(fast&&!reward)return snapshot();
      return pack(r, {
        phase: 'run',
        states: r.states,tail:r.tail,crowd:r.crowd,
        events: r.events.filter((ev) => ev[1] === slot && ev[0] > (data.after || 0)),
        seq: r.seq,
        reward,
        save: reward ? p : undefined,
        human: r.present.filter(Boolean).length,
      });
    }
    function spendRevive(player,pay){
      const field=pay==='ticket'?'revives':pay==='diamond'?'diamonds':'';
      const due=field==='revives'?1:25;
      if(!field||!(player[field]>=due))return false;
      player[field]-=due;return true;
    }
    function settleRace(exiting){
      const seat=activeSeat();
      if(!seat)return;
      if(room.solo){
        if(!exiting && now-Math.max(room.start,seat.at)<90000)return;
        if(!room.frame && !(exiting && data.until>0 && now>=room.start-250)){
          leave();
          return;
        }
        const until=exiting && Number.isInteger(data.until)?Math.max(room.frame,data.until):room.frame;
        // A verification may already have committed part of the beacon's log.
        const log=exiting && Array.isArray(data.log)?data.log.filter(edge=>edge?.[0]>=room.frame):[];
        verifySolo({id:room.id,until,log,final:true},true);
        room=null;
      }else{
        if(exiting){
          seat.gone=true;
          if(now>=room.start && data.started===true && !room.states[slot].done)room.present[slot]=true;
        }else if(!room.keys.some((id,j)=>{
          const other=room.sessions?.[id];
          return !room.states[j].done && other && now-Math.max(room.start,other.at)>12000;
        }))return;
        // No input, wallet operation or revive can be injected by an idle tab.
        const prior=data;
        data={id:room.id};
        sync(room,true);
        data=prior;
      }
    }
    if(action==='playHere'){
      // The authenticated account selects its own seat. No alias, slot number,
      // position, input or reward is ever accepted from the requesting tab.
      const seat=activeSeat();
      if(!tab||!seat||room.id!==data.id||seat.gone||room.states?.[slot]?.done||room.verify?.[slot]?.done)
        throw Error('This race is no longer available.');
      if(tab!==seat.tab&&(seat.generation||0)!==data.generation)
        throw Error('Your race moved to another tab. Try again.');
      settleRace(false);
      if(!activeSeat()||room.states?.[slot]?.done)throw Error('This race has ended.');
      if(tab!==seat.tab){
        seat.tab=tab;
        seat.generation=(seat.generation||0)+1;
      }
      seat.at=room.at=now;
      const states=room.solo?room.verify:room.states;
      return pack(room,{phase:'run',resume:true,states:room.solo&&!room.endless?states?.map(compact):states,
        seq:room.seq,edge:(room.ack?.[slot]||0)+(room.controls?.[slot]?.length||0),
        save:p,confirmed:room.frame,handed:seat.generation||0});
    }
    if(action==='exitRace'){
      const seat=activeSeat();
      if(!seat || data.id!==room.id || tab!==seat.tab || seat.gone)return {ok:true};
      settleRace(true);
      return {ok:true};
    }
    if(action==='hello'||action==='pulse'||action==='presence'||action==='join'){
      if(action==='presence' && activeSeat() && !blocked() && room.solo && room.id===data.id)touchSeat(activeSeat());
      if(blocked() || (activeSeat() && room.states?.[slot]?.done))settleRace(false);
    }
    if(blocked() && ['join','leave','cancel','sync','verify','results','watchNext','stopStart'].includes(action))
      return {...raceStatus(),error:'Your race is playing in another tab.'};
    // A countdown that began while the refresh prompt was visible wins.
    if(action==='cancel' && data.forUpdate && room?.id===data.id &&
       (room.phase==='run' || room.counting))return {waitForRace:true};
    if(activeSeat() && (action==='cancel' && room.id===data.id || action==='leave')){
      settleRace(true);
      if(action==='leave')delete live[k];
      return save();
    }
    // A verified finisher can leave the standings immediately. Keep the
    // original race running for the remaining riders and their spectators.
    if(activeSeat() && action==='join' && !(room.states?.[slot]?.done && room.rewards?.[slot]))
      throw Error('Finish the current race first.');
    switch (action) {
      case 'squadTable':{
        const rows=Object.values(teams).map(t=>{
          const members=t.members.map(id=>find(id)?.[1]?.save).filter(v=>v?.squad===t.tag);
          const points=v=>v.cycle===p.cycle?v.points.reduce((a,b)=>a+b,0):0;
          const riders=members.map(v=>({id:v.code,name:v.alias,avatar:v.avatar,border:v.border,picRef:v.picRef,
            points:points(v),rp:v.rp,leader:t.leader===v.code,admin:!!t.admins?.includes(v.code)})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name));
          return {tag:t.tag,emblem:t.emblem||0,closed:!!t.closed,approval:!!t.approval,requested:!!t.requests?.includes(p.code),
            invited:!!t.invites?.includes(p.code),score:riders.reduce((a,b)=>a+b.points,0),riders};
        }).sort((a,b)=>b.score-a.score||a.tag.localeCompare(b.tag));
        return {rows,day:d,cycle:p.cycle,squad:p.squad||''};
      }
      case 'squadApply':case 'squadCancel':{
        const t=typeof data.tag==='string'&&Object.hasOwn(teams,data.tag)&&teams[data.tag];
        if(!t||p.squad)throw Error('Choose a squad while unaffiliated.');
        const requests=t.requests??=[];
        if(action==='squadCancel')t.requests=requests.filter(id=>id!==p.code);
        else if(!requests.includes(p.code)){
          if(t.closed||t.invites?.includes(p.code)||requests.length>=100)throw Error('Recruitment unavailable. Check your invitations.');
          if(Object.values(teams).filter(g=>g.requests?.includes(p.code)).length>=10)throw Error('You have 10 pending requests.');
          requests.push(p.code);
        }
        return save();
      }
      case 'squadDecision':{
        const t=teams[p.squad];
        if(!t||data.tag!==t.tag||!(t.leader===p.code||t.admins?.includes(p.code))||
           !t.requests?.includes(data.to)||typeof data.approve!=='boolean')throw Error('Request unavailable or permission denied.');
        if(data.approve){
          const target=find(data.to)?.[1],r=rooms[target?.room];
          if(!target?.save.member||target.save.squad||t.closed)throw Error('Membership unavailable.');
          if(r&&(r.phase==='queue'||r.phase==='run'&&!r.archived))throw Error('This rider is racing. Try again after the race.');
          target.save.squad=t.tag;t.members.push(data.to);
          for(const g of Object.values(teams)){
            if(g.requests)g.requests=g.requests.filter(id=>id!==data.to);
            if(g.invites)g.invites=g.invites.filter(id=>id!==data.to);
          }
        }else t.requests=t.requests.filter(id=>id!==data.to);
        return save();
      }
      case 'team': {
        const mine = teams[p.squad];
        const q = String(data.q || '')
          .toUpperCase()
          .trim()
          .slice(0, 4);
        const visible = Object.values(teams)
          .filter((g) => g.tag.includes(q))
          .sort((a, b) => b.members.length - a.members.length || a.tag.localeCompare(b.tag));
        return {
          ...save(),
          group: mine
            ? { tag: mine.tag,renameAfter:mine.renameAfter||0,approval:!!mine.approval,requests:(mine.leader===p.code||mine.admins?.includes(p.code))?(mine.requests||[]).map(byId).filter(Boolean):[], emblem:mine.emblem||0,admins:mine.admins||[],leader: mine.leader, closed:!!mine.closed, muted:!!mine.muted, members: mine.members.map(byId).filter(Boolean) }
            : null,
          list: mine
            ? []
            : visible
                .slice(0, 55)
                .map((g) => ({
                  tag: g.tag,emblem:g.emblem||0,
                  approval:!!g.approval,requested:!!g.requests?.includes(p.code),closed:!!g.closed,count: g.members.length,
                  leader: byId(g.leader)?.name || g.tag,
                })),
        };
      }
      case 'teamInvite':
      case 'teamRole':
      case 'renameTeam': {
        const t=teams[p.squad], leader=t&&t.leader===p.code;
        if(!t||!(leader||(action==='teamInvite'&&t.admins?.includes(p.code))))throw Error('Squad permission required.');
        if(action==='renameTeam'){
          checkChange(t.renameAfter,now,'Squad rename');
          const tag=String(data.tag||'').trim().toUpperCase();
          if(!/^[A-Z]{2,4}$/.test(tag))throw Error('Use 2–4 letters.');
          filter(tag);
          if(Object.hasOwn(teams,tag))throw Error('That tag is taken.');
          if(!p.squadCards||data.old!==t.tag||data.confirm!==true)throw Error('Get a Squad Rename Card from Shop → Special.');
          for(const id of t.members){
            const peer=find(id)?.[1];
            if(!peer||peer.save.squad!==t.tag)throw Error('Refresh squad and retry.');
            peer.save.squad=tag;
          }
          p.squadCards--;t.renameAfter=now+48*3600000;
          delete teams[t.tag];t.tag=tag;teams[tag]=t;
        }else{
          const [,target]=other(),code=target.save.code;
          if(action==='teamRole'){
            if(!t.members.includes(code)||t.leader===code||typeof data.admin!=='boolean')throw Error('Select a member.');
            t.admins=(t.admins||[]).filter(v=>v!==code);
            if(data.admin)t.admins.push(code);
          }else{
            if(target.save.squad)throw Error('Rider already in a squad.');
            const ids=t.invites??=[];
            if(ids.length>=100||ids.includes(code))throw Error('Invitation pending or limit reached.');
            startCooldown(code);
            ids.push(code);
            (t.inviteBy??={})[code]=p.code;
          }
        }
        return info();
      }
      case 'teamReject':{
        const t=teams[data.tag];
        if(t?.invites)t.invites=t.invites.filter(v=>v!==p.code);
        if(t?.inviteBy)delete t.inviteBy[p.code];
        return info();
      }
      case 'teamSettings':{
       const group=teams[p.squad]; if(!group||group.leader!==p.code)throw Error('Only the leader can update squad settings.');
       if(typeof data.closed!=='boolean'||typeof data.muted!=='boolean')throw Error('Choose both settings.');
       if(data.emblem!==undefined){
         if(!validEmblem(data.emblem))throw Error('Choose a valid emblem.');
         group.emblem=data.emblem;
       }
       group.closed=data.closed;group.muted=data.muted;
       if(typeof data.approval==='boolean')group.approval=data.approval;
       return save();
      }
      case 'createTeam':
      case 'joinTeam':
      case 'leaveTeam':
      case 'removeMate':
      case 'promoteMate': {
        if (room && (room.phase === 'queue' || (room.phase === 'run' && !room.rewards?.[slot])))
          throw Error('Finish or leave your race first.');
        const tag = String(data.tag || '')
            .trim()
            .toUpperCase(),
          code = p.code;
        if (action === 'createTeam' || action === 'joinTeam') {
          if (p.squad) throw Error('Leave your current squad first.');
          if (!/^[A-Z]{2,4}$/.test(tag)) throw Error('Use 2–4 letters from A to Z.');
          if (action === 'createTeam') {
            filter(tag);
            if (Object.hasOwn(teams, tag)) throw Error('That squad tag is taken.');
            if (data.confirm !== true) throw Error('Confirm the 200 Diamond cost.');
            if (p.diamonds < 200) throw Error('You need 200 Diamonds to start a squad.');
            if(data.emblem!==undefined&&(!validEmblem(data.emblem)))throw Error('Choose an emblem.');
            p.diamonds -= 200;
            teams[tag] = { tag, approval:data.approval===true, emblem:data.emblem||0, leader: code, members: [], created: now };
          }
          let team = teams[tag];
          if (!team) throw Error('Squad unavailable.');
          if(action==='joinTeam'&&team.approval&&!team.invites?.includes(code))throw Error('Request to join this squad first.');
          for(const t of Object.values(teams))if(t.requests?.includes(code))t.requests=t.requests.filter(c=>c!==code);
          if(team.closed&&!team.invites?.includes(code))throw Error('The leader has closed recruitment.');
          for(const t of Object.values(teams))if(t.invites?.includes(code)){
            t.invites=t.invites.filter(c=>c!==code);
            if(t.inviteBy)delete t.inviteBy[code];
          }
          if (!team.members.includes(code)) team.members.push(code);
          p.squad = tag;
        } else {
          const team = teams[p.squad];
          if (!team) throw Error('Join a squad first.');
          const self = action === 'leaveTeam',
            id = self ? code : data.to;
          const canRemove=action==='removeMate'&&team.admins?.includes(code)&&id!==team.leader&&!team.admins.includes(id);
          if (!self && ((!canRemove&&team.leader !== code) || id === code || !team.members.includes(id)))
            throw Error('Only the leader can manage members.');
          team.admins=(team.admins||[]).filter(c=>c!==id);
          if (action === 'promoteMate') {
            team.leader = id;
            return info();
          }
          const target = find(id)?.[1];
          if (target) delete target.save.squad;
          team.members = team.members.filter((v) => v !== id);
          if (!team.members.length) delete teams[team.tag];
          else if (id === team.leader){team.leader = team.members[0];team.admins=team.admins.filter(c=>c!==team.leader);}
        }
        return info();
      }
      case 'claimTeam': {
        const n = p.teamBank || 0;
        if (n <= 0) throw Error('No squad bonus ready.');
        p.cash += n;
        p.teamBank = 0;
        return { ...save(), amount: n };
      }
      case 'search': {
        const q = String(data.q || '')
          .trim()
          .normalize('NFC')
          .toLowerCase()
          .slice(0, 16);
        if (!q) return { rows: [] };
        let rows = Object.keys(users)
          .filter((id) => id !== k && users[id].save?.member && users[id].save?.alias.toLowerCase().includes(q))
          .map(rider)
          .sort(byActivity);
        return { rows: rows.slice(0, 30) };
      }
      case 'directory': {
        const offset = Math.max(0, Math.min(100000, Math.floor(Number(data.offset) || 0)));
        const rows = Object.keys(users)
          .filter((id) => id !== k && users[id].save?.member)
          .map(rider)
          .sort(byActivity);
        return { rows: rows.slice(offset, offset + 50), offset, total: rows.length };
      }
      case 'dailyStop':{
        const site=data.site;
        if(!p.member||!['boxes','trail','vault'].includes(site)||(!dec(d)&&site!=='vault'))throw Error('Daily reward unavailable.');
        const key='stop:'+site;
        if(p.reward.includes(key))throw Error('Already claimed today.');
        p.reward.push(key);p.cash+=50;
        return {...save(),day:d};
      }
      case 'snowClaim':{
        const task=winterTasks[data.index];
        if(!dec(d)||!Number.isInteger(data.index)||!task||!(p.stats[task[0]]>=task[1])||p.reward.includes('snow'+data.index))throw Error('Task unavailable.');
        p.reward.push('snow'+data.index);p.snowTokens=(p.snowTokens||0)+1;return save();
      }
      case 'snowBuy':{
        if(!dec(d)||![1,10].includes(data.count)||data.turn!==(p.snowBuy||0))throw Error('Refresh Events.');
        const cost=data.count===10?200:25;
        if(!(p.diamonds>=cost))throw Error('Earn more Diamonds.');
        p.diamonds-=cost;p.snowTokens=(p.snowTokens||0)+data.count;p.snowBuy=data.turn+1;return save();
      }
      case 'chests': return openChests(p,data);
      case 'follow':
      case 'snow': {
        const [,target]=other();
        if(action==='follow'&&(u.sent.includes(data.to)||u.friends.includes(data.to)))return {ok:true};
        const list=action==='follow'?(u.following??=[]):(target.snow??=[]);
        const id=action==='follow'?data.to:p.code;
        if (list.includes(id)) list.splice(list.indexOf(id),1);
        else list.push(id);
        return {ok:true};
      }
      case 'socialList': {
        const pair=find(data.to);
        if(!pair)throw Error('Rider unavailable');
        const target=pair[1], list=(codes)=>codes.map(byId).filter(Boolean).sort(byActivity);
        return {friends:list(target.friends||[]),following:list([...follows(target)]),
          followers:list(Object.values(users).filter(x=>follows(x).has(data.to)).map(x=>x.save.code))};
      }
      case 'person': {
        const pair = find(data.to);
        if (!pair) throw Error('Rider unavailable');
        const target=pair[1];
        recoverSoloRank(target,d);
        if(target!==u&&!data.lookupOnly&&!target.ignored?.includes(p.code)){
          target.recentVisitors=[p.code,...(target.recentVisitors||[]).filter(id=>id!==p.code)].slice(0,5);
        }
        const visitors=(target.recentVisitors||[]).filter(id=>!u.ignored.includes(id)).map(byId).filter(Boolean)
          .map(({id,name,avatar,border,picRef})=>({id,name,avatar,border,picRef}));
        return {
          person: {
            ...rider(pair[0]),visitors,badgePins:target.save.badgePins||[],createdAt:target.save.createdAt||null,
            firstRecord:target.history?.at(-1)?.at||null,
            bio: pair[1].save.bio||'',career: pair[1].save.career,
            bestM: pair[1].save.bestM,
            bestRp: pair[1].save.bestRp ?? pair[1].save.rp ?? 0,
            characterStats: pair[1].save.characterStats || {},
            seasonStats:pair[1].save.seasonStats,cycle:pair[1].save.cycle,
            snow:pair[1].snow?.length||0,liked:!!pair[1].snow?.includes(p.code),
            following:follows(u).has(data.to),
          },
          history: pair[1].history || [],
        };
      }
      case 'friend': {
        let [, f] = other();
        if (u.inbox.includes(data.to)) return respond(true);
        if (u.friends.includes(data.to) || u.sent.includes(data.to)) return info();
        if (f.inbox.length >= 50 || u.sent.length >= 50 || u.friends.length >= 150)
          throw Error('Friend list full');
        if (u.requested && now - u.requested < 2000) throw Error('Please wait a moment.');
        u.requested = now;
        u.sent.push(data.to);
        f.inbox.push(p.code);
        return info();
      }
      case 'respond':
        return respond(data.yes === true);
      case 'unfriend': {
        let [, f] = other();
        if(u.following)u.following=u.following.filter(id=>id!==data.to);
        if(f.following)f.following=f.following.filter(id=>id!==p.code);
        u.friends = u.friends.filter((c) => c !== data.to);
        f.friends = f.friends.filter((c) => c !== p.code);
        u.invited = u.invited.filter((v) => v.from !== data.to);
        f.invited = f.invited.filter((v) => v.from !== p.code);
        return info();
      }
      case 'invite': {
        let [id, f] = other();
        if (!room || slot<0 || room.practice || room.rematch || room.phase !== 'queue' || room.counting || room.keys.length>=5)
          throw Error('Join a race queue first.');
        const state=rider(id);
        if (!live[id] || (state.i!=null && state.i>=0) || room.keys.includes(id) || u.ignored.includes(data.to) || f.ignored?.includes(p.code))
          throw Error('Rider unavailable');
        const asked=room.asked??=[];
        if(asked.length>=50&&!asked.includes(data.to))throw Error('Invite limit reached');
        startCooldown(data.to);
        if(!asked.includes(data.to))asked.push(data.to);
        f.invited=(f.invited||[]).filter(v=>v.room!==room.id);
        f.invited.push({ from: p.code, room: room.id, at:now });
        return info();
      }
      case 'decline':
        u.invited = u.invited.filter((v) => v.room !== data.room);
        return info();
      case 'mute':
        if (u.ignored.includes(data.to)) u.ignored = u.ignored.filter((v) => v !== data.to);
        else if (find(data.to) && data.to !== p.code) u.ignored.push(data.to);
        return info();
      case 'report': {
        let m = (data.to==='@squad'?teams[p.squad]?.messages:data.to ? chatLog(data.to) : db.chat)?.find(
          (m) => m.key === data.msg && (!data.to || data.to==="@squad"||m.from === data.to),
        );
        if (!m || m.from === p.code) throw Error('Message unavailable');
        db.reports ??= [];
        if (!db.reports.some((x) => x.key === m.key && x.by === p.code))
          db.reports.push({ ...m, by: p.code });
        if (db.reports.length > 500) db.reports.shift();
        if (!u.ignored.includes(m.from)) u.ignored.push(m.from);
        return info();
      }
      case 'readGlobal': {
        const m=db.chat?.find(v=>v.key===data.message&&!u.ignored.includes(v.from));
        if(m)u.globalSeen=Math.max(u.globalSeen||0,m.seq||m.at);
        return {globalSeen:u.globalSeen||0};
      }
      case 'chatShare':case 'chatRemove':
      case 'teamMessages':case 'teamPost':
      case 'messages':
      case 'direct':
      case 'chat': {
        const sharing=action==='chatShare', removing=action==='chatRemove', managing=sharing||removing;
        if(managing){
          if(!ownerChat)throw Error('Owner access required.');
          if(typeof data.to!=='string')throw Error('Choose a chat.');
          if(data.to==='@squad'&&data.tag!==p.squad)throw Error('Squad changed. Reopen the chat.');
        }
        const groupChat=action==='teamMessages'||action==='teamPost'||(managing&&data.to==='@squad'), squad=teams[p.squad];
        const visible=()=>({messages:(squad.messages||[]).filter(m=>!u.ignored.includes(m.from))});
        if(groupChat){
          if(!squad||!squad.members.includes(p.code))throw Error('Join a squad to use this chat.');
          if(action==='teamMessages')return visible();
          if(!removing&&squad.muted&&squad.leader!==p.code)throw Error('Only the leader can post right now.');
        }
        const privateChat = !groupChat&&(managing?!!data.to:action !== 'chat'),
          to = data.to;
        if (privateChat) {
          let [, f] = other();
          if (!u.friends.includes(to) || !f.friends.includes(p.code))
            throw Error('Only friends can use private chat.');
          if (u.ignored.includes(to)) throw Error('Unmute this friend to chat.');
          (u.read ??= {})[to] = now;
          if (action === 'messages') return { messages: rankedChat(chatLog(to)) };
        }
        const target=groupChat?(squad.messages??=[]):privateChat ? ((db.direct ??= {})[thread(to)] ??= []) : (db.chat ??= []);
        const reply=()=>groupChat?visible():privateChat?{messages:rankedChat(target)}:info();
        if(removing){
          if(data.confirm!==true)throw Error('Confirm deletion first.');
          const index=target.findIndex(m=>m.key===data.msg);
          if(index<0)throw Error('That message is no longer here.');
          target.splice(index,1);
          return reply();
        }
        if (u.banned) throw Error('Chat is unavailable');
        if (u.chatAt && now - u.chatAt < 1800) throw Error('Please slow down.');
        let { type, value } = data;
        if(sharing){
          type='share';
          if(!ownerChat.photo&&!ownerChat.link)throw Error('Choose an image or link.');
          value=value?filter(value):'';
        }else if (type === 'text') value = filter(value);
        else if (
          !Number.isInteger(value) ||
          value < 0 ||
          value >= (type === 'sticker' ? 16 : type === 'emoji' ? emoji.length : 0)
        )
          throw Error('Invalid message');
        u.chatAt = now;
        target.push({
          ...(sharing?{photoRef:ownerChat.photo,link:ownerChat.link}:{}),
          key: now.toString(36) + p.code,
          ...(!groupChat&&!privateChat?{seq:Math.max(now,(target.at(-1)?.seq||target.at(-1)?.at||0)+1)}:{}),
          from: p.code,
          name: displayName(p),squad:p.squad||'',
          avatar: p.avatar, picRef:p.picRef,
          border: p.border,
          type,
          value,
          at: now,
        });
        if (target.length > 60) target.shift();
        return reply();
      }
      case 'claimAwards': {
        const before=[p.cash,p.diamonds],lv=level(p);
        const collected=new Set(p.bonuses);
        for(let n=2;n<=lv;n++)if(!collected.has(n)){p.bonuses.push(n);p.cash+=bonus(n)}
        for(const [id,,value] of awards(p)){p.received.push(id);p.diamonds+=value}
        return {...save(),gain:[p.cash-before[0],p.diamonds-before[1]]};
      }
      case 'achievement': {
        const a = awards(p).find((x) => x[0] === data.award);
        if (!a) throw Error('Reward unavailable');
        p.received.push(a[0]);
        p.diamonds += a[2];
        return save();
      }
      case 'seenShelf':
        p.viewedKit=p.owned.slice();p.viewedMerry=!!trailClaimed(p,0);
        p.seenBorders.push(...fresh(p));
        return save();
      case 'seenBorders':
        p.seenBorders.push(...fresh(p));
        return save();
      case 'level': {
        let n = data.level;
        if (!Number.isInteger(n) || n < 2 || n > level(p) || p.bonuses.includes(n))
          throw Error('Reward unavailable');
        p.bonuses.push(n);
        p.cash += bonus(n);
        return save();
      }
      case 'border': {
        let n = data.border;
        if (!Number.isInteger(n) || !borders[n] || !hasBorder(p, n)) throw Error('Border locked');
        p.border = n;
        return save();
      }
      case 'spin':
        return { prize: draw(p, now), now, ...save() };
      case 'races':
        if(!local)throw Error('Owner access required');
        return {list:Object.values(db.archives||{}).reverse().map(({id,i,at})=>({id,i,at}))};
      case 'replay': {
        let a=local&&db.archives?.[data.id];
        if(!a?.roster)throw Error('Replay not available on this device.');
        return {race:a};
      }
      case 'results': {
        if (room?.id !== data.id || room.phase !== 'run' || !room.states || !room.rewards[slot])
          throw Error('Race closed');
        // Results are read-only even if a stale input packet is retried.
        const view=data.view===1;
        data={id:room.id};
        if(!room.archived&&(!view||Math.floor((now-room.start)*.06)-room.frame>(room.inputWindow||3)+13))
          sync(room);
        if(view&&!room.archived)return {motion:room.states.map(engine.wire),taken:room.states[0].taken,frame:room.frame,cues:watchCues(room)};
        return {rows:engine.standings(room.states,room.roster),states:room.states,frame:room.frame,tail:room.tail,...(view?{cues:watchCues(room)}:{})};
      }

      case 'hello':
      case 'pulse':
        if(action==='pulse'&&data.resultOf)return {...offers(),...raceStatus(),returnSeats:returnSeats()};
        return info();
      case 'presence':
        if (!blocked() && room?.solo && room.id === data.id && now-room.at>12000) room.at = now;
        return {ok:true,...raceStatus()};
      case 'login':
        if (!p.member) throw Error('Unknown rider code');
        return info();
      case 'leave':
        leave();
        delete live[k];
        return { ok: true };
      case 'cancel':
        if (room?.id === data.id && (!room.sessions?.[k]||room.sessions[k].tab===tab)) leave();
        return save();
      case 'register': {
        if (p.member) throw Error('You already have an account');
        if (!verified) throw Error('Verify your email on a shared host.');
        let alias=checkAlias(data.name);if(Object.entries(users).some(([id,v])=>id!==k&&v.save?.member&&v.save.alias.toLowerCase()===alias.toLowerCase()))throw Error('That rider name is already taken.');
        if (data.ref) {
          // Match the account username, without squad tags. Keep existing
          // shared links working when no current username matches their code.
          const ref=String(data.ref).normalize('NFC').trim().replace(/ +/g,' ');
          const username=ref.toLowerCase(),members=Object.entries(users);
          const entry=members.find(([,v])=>v.save?.member&&v.save.alias.toLowerCase()===username)
            ||members.find(([,v])=>v.save?.member&&v.save.code===ref);
          if (!entry || entry[0] === k) throw Error('Check your friend’s username.');
          let owner = entry[1];
          if ((owner.save.invites || 0) + (owner.save.invitePending || 0) >= 50)
            throw Error('This rider has reached 50 friends.');
          if (
            !local &&
            data.device &&
            (owner.device === data.device ||
              Object.values(users).some((a) => a.ref && a.device === data.device))
          )
            throw Error('Invites are for new friends on a different device.');
          u.ref = entry[0];
          owner.save.invitePending = (owner.save.invitePending || 0) + 1;
          p.cash += 350;
          p.drops += 350;
          p.diamonds += 2;
          u.paid = true;
        }
        u.device = data.device;
        p.member = true;
        p.createdAt=now;
        p.alias = alias;
        return { ...save(), signupBonus: !!data.ref };
      }
      case 'claimInvites': {
        const count = Math.max(0, Math.min(50 - (p.invites || 0), p.invitePending || 0));
        if (!count) throw Error('No referral rewards are ready yet.');
        p.invitePending -= count;
        p.invites = (p.invites || 0) + count;
        p.cash += 350 * count;
        p.drops += 350 * count;
        p.diamonds += 2 * count;
        return { ...save(), claimed: count };
      }
      case 'buySpecial':{
        if(!p.member||!['card','revive','squad'].includes(data.sku)||data.turn!==(p.specialBuy||0))throw Error('Please refresh the shop.');
        const count=data.count===undefined?1:data.count;
        if(!Number.isInteger(count)||count<1||count>50)throw Error('Choose 1 to 50 items.');
        const cost=count*(data.sku==='squad'?569:data.sku==='card'?cardCost:25);
        if(p.diamonds<cost)throw Error('You need more Diamonds.');
        p.diamonds-=cost;p.specialBuy=(p.specialBuy||0)+1;
        const field={squad:'squadCards',card:'cards',revive:'revives'}[data.sku];
        p[field]=(p[field]||0)+count;
        return save();
      }
      case 'card':
        if (!p.member) throw Error('Create an account to use a rename card.');
        if (p.diamonds < cardCost) throw Error('Earn more Diamonds in Awards.');
        p.cards++;
        p.diamonds -= cardCost;
        return save();
      case 'rename': {
        if (!p.member || p.cards < 1) throw Error('A Change Username Card is required.');
        checkChange(p.renameAfter,now,'Username change');
        const alias = checkAlias(data.name);
        if (
          alias === p.alias ||
          Object.values(users).some(
            (x) => x !== u && x.save?.alias.toLowerCase() === alias.toLowerCase(),
          )
        )
          throw Error('Choose another username.');
        p.alias = alias;
        p.renameAfter=now+172800000;
        p.cards--;
        return save();
      }
      case 'edit': {
        let newAlias=p.alias;
        if(data.name!==undefined&&data.name!==p.alias){
          checkChange(p.renameAfter,now,'Username change');
          newAlias=checkAlias(data.name);
          if(!p.member||p.cards<1||!data.useCard)throw Error('Confirm with one Name Card from Shop → Special.');
          if(Object.values(users).some(x=>x!==u&&x.save?.alias.toLowerCase()===newAlias.toLowerCase()))throw Error('Choose another username.');
        }

        if (!Number.isInteger(data.avatar) || !portraitOwned(p, data.avatar))
          throw Error('Unlock the matching outfit first.');
        if(data.badgePins!==undefined&&(!Array.isArray(data.badgePins)||data.badgePins.length>3||
           new Set(data.badgePins).size!==data.badgePins.length||data.badgePins.some(id=>!p.received.includes(id)||!collectibles.some(m=>m.id===id))))
          throw Error('Select up to three different badges you have claimed.');
        if (data.showcase !== undefined && (!Array.isArray(data.showcase) || data.showcase.length > 3 || data.showcase.some((id) => !Number.isInteger(id) || !gear[id] || !p.owned.includes(id)) || new Set(data.showcase).size !== data.showcase.length))
          throw Error('Choose up to three items you own to showcase.');
        // The Worker assigns a new non-empty reference only to a validated upload.
        // An empty reference switches back to a built-in picture, even during cooldown.
        const uploading=local ? data.uploadPhoto===true : !!data.picRef;
        // picRef is the visible portrait. The saved upload is kept out of public rider data.
        const savedPic=p.savedPicRef||p.picRef;
        const uploadUntil=uploadDeadline(p,local?data.hadPhoto:!!savedPic);
        if(uploading)checkChange(uploadUntil,now,'Photo upload');
        if(data.useSavedPhoto===true&&!(local?data.hadPhoto:savedPic))
          throw Error('Upload a photo before selecting it.');
        if(data.border!==undefined) {
          const b=data.border;
          if(!Number.isInteger(b)||!borders[b]||!hasBorder(p,b))throw Error('Border locked');
          p.border=b; p.seenBorders.push(...fresh(p));
        }
        if(data.bio!==undefined){
          if(typeof data.bio!=='string'||[...data.bio].length>40||/[\p{Cc}<>]|https?:|www\./iu.test(data.bio))throw Error('Use up to 40 characters without links.');
          p.bio=data.bio.trim()?filter(data.bio):'';
        }
        if(newAlias!==p.alias){p.alias=newAlias;p.cards--;p.renameAfter=now+172800000}
        if(uploading)p.uploadAfter=now+86400000;
        else if(uploadUntil>now)p.uploadAfter=uploadUntil;
        delete p.portraitAfter;
        if(local){
          if(uploading||data.useSavedPhoto===true)p.localBuiltIn=false;
          else if(data.useSavedPhoto===false)p.localBuiltIn=true;
        }else{
          if(uploading)p.savedPicRef=p.picRef=data.picRef;
          else if(data.useSavedPhoto===true)p.picRef=savedPic;
          else if(data.picRef===''||data.useSavedPhoto===false){
            if(savedPic)p.savedPicRef=savedPic;
            p.picRef='';
          }
        }
        p.avatar = data.avatar;
        if(data.badgePins!==undefined)p.badgePins=data.badgePins.slice();
        if (data.showcase !== undefined) p.showcase = data.showcase.slice();
        return save();
      }
      case 'removeScarf':
        p.hideScarf = true;
        return save();
      case 'winter': {
        if(!dec(d))throw Error('Christmas returns in December.');
        const w=trailState(p),i=data.step,b=Number.isInteger(i)&&badges[i];
        if(!b||w.claimed[i]||w.counts[i]<b[2])throw Error('Complete this Christmas challenge first.');
        if(['Board','Scarf','Outfit'].includes(b[4])&&!p.owned.includes(b[5]))p.owned.push(b[5]);
        w.claimed[i]=true;
        trailState(p);
        return save();
      }
      case 'buyRim': {
        const id=data.item,cost=borders[id]?.[3];
        if(!Number.isInteger(id)||!cost||data.purchase!==true)throw Error('Review the border first.');
        if(!hasBorder(p,id)){
          if(p.diamonds<cost)throw Error('Not enough Diamonds.');
          p.diamonds-=cost;(p.giftBorders??=[]).push(id);
        }
        p.border=id;
        return save();
      }
      case 'style': {
        const id = data.item,
          m = moveDefs[id];
        if (!Number.isInteger(id) || !m) throw Error('Choose a valid move.');
        if (!p.styles.includes(id)) {
          if (!m.price || level(p) < m.lv) throw Error('Reach level ' + m.lv + ' first.');
          if (data.purchase !== true) throw Error('Unlock this move first.');
          if (p[m.coin] < m.price)
            throw Error(m.coin === 'cash' ? 'Collect more Drops.' : 'Earn more Diamonds.');
          p[m.coin] -= m.price;
          p.styles.push(id);
        }
        p.moves[m.group] = id;
        return save();
      }
      case 'buy': {
        let id = data.item,
          g = gear[id];
        if (!Number.isInteger(id) || !g) throw Error('Select an item');
        if (!p.owned.includes(id)) {
          if (g[2] === null) throw Error(id >= 70 ? 'Christmas Trail exclusive' : 'Spin exclusive');
          if (level(p) < g[4]) throw Error('Reach level ' + g[4] + ' first');
          const coin = engine.diamond(id) ? 'diamonds' : 'cash';
          if (p[coin] < g[2])
            throw Error(coin === 'cash' ? 'Collect more Drops' : 'Earn more Diamonds');
          p[coin] -= g[2];
          p.owned.push(id);
        }
        p.kit[g[1]] = id;
        if (g[1] === 1) p.hideScarf = false;
        return save();
      }
      case 'collect':
        if (p.lastClaim !== d) {
          p.cash += daily[p.claims % 7];
          p.diamonds += dailyGems[p.claims % 7];
          p.lastClaim = d;
          p.claims++;
        }
        return save();
      case 'claimMissions': {
        let count=0, gain=0;
        for(const [id,,goal,value] of tasks(d)){
          if(p.stats[id]>=goal&&!p.reward.includes(id)){
            p.reward.push(id);gain+=value;count++;
          }
        }
        p.cash+=gain;
        return {...save(),count,gain};
      }
      case 'claim': {
        let t = tasks(d).find((a) => a[0] === data.task);
        if (t && p.stats[t[0]] >= t[2] && !p.reward.includes(t[0])) {
          p.reward.push(t[0]);
          p.cash += t[3];
        }
        return save();
      }
      case 'seasonSeen':
        if(p.seasonNotice?.cycle===data.cycle)delete p.seasonNotice;
        return save();
      case 'season': {
        const rows = Object.values(users)
          .filter((v) => v.v === 2 && v.save.era)
          .map((v) => {recoverSoloRank(v,d);return publicInfo(v.save,d)})
          .filter((a) => a.rp > 0 || a.rankedHeats > 0)
          .sort((a, b) => b.stars - a.stars || b.rp - a.rp || a.id.localeCompare(b.id));
        return {
          rows: rows.slice(0, 100), current:memory(p),
          my: rows.findIndex((a) => a.id === p.code) + 1,
          day: d,
          save: p,
        };
      }
      case 'board': {
        const n=data.round??ptsNow;
        if(!Number.isSafeInteger(n)||n>ptsNow||n<Math.min(0,ptsNow))throw Error('Unknown PTS round.');
        const rows=board(n), index=rows.findIndex(a=>a.id===p.code);
        return {...ptsPeriod(n),active:ptsNow,day:d,now,rows:rows.slice(0,100),count:rows.length,
          my:index+1,score:rows[index]?.points||0};
      }
      case 'lobbies': {
        const rows=[];
        for(const a of Object.values(rooms)){
          if(!rankedRoom(a)||a.archived||!a.keys.length||now-a.at>16000)continue;
          const racing=a.phase==='run';
          if(!racing&&!queueOpen(a))continue;
          const attending=a.keys.filter(id=>live[id]&&users[id]?.room===a.id);
          if(!attending.length)continue;
          const riders=racing?a.roster.slice(0,a.keys.length):attending.map(id=>publicInfo(users[id].save,d));
          const watching=(a.watchers||[]).filter(w=>now-w.at<12000).length;
          rows.push({id:a.id,racing,i:a.i,riders,watching,ms:a.counting&&!racing?Math.max(0,a.until-now):0});
        }
        return {rows:rows.sort((x,y)=>Number(x.racing)-Number(y.racing))};
      }
      case 'watchRace': {
        if(!room||!rankedRoom(room)||room.id!==data.id||room.phase!=='run'||!room.states)throw Error('Race closed');
        const w=room.watchers?.find(w=>w.key===k);
        if(!w)throw Error('Seat expired.');
        if(now-w.at>2500)w.at=now;
        // A spectator never submits inputs. Reuse fresh committed frames so
        // watching a full room does not contend with the drivers' writes.
        data={id:room.id,view:data.view===1?1:0};
        if(data.view&&Math.floor((now-room.start)*.06)-room.frame<=(room.inputWindow||3)+13)
          return watchPacket(room);
        if(!room.archived)return sync(room,true);
        return watchPacket(room);
      }
      case 'watchNext': {
        if(!room||!rankedRoom(room)||!room.archived||room.id!==data.id||!room.watchers?.some(w=>w.key===k))throw Error('Seat expired.');
        return continueLobby(room,true);
      }
      case 'lobbyKick':
      case 'lobbyChat':
      case 'voiceState':
      case 'signalPeer': {
        if(!room||room.id!==data.id||slot<0||room.phase!=='queue'||room.practice||(room.counting&&room.until<=now))throw Error('Lobby closed.');
        const code=p.code;
        if(action==='lobbyKick'){
          if(!rankedRoom(room)||slot!==0)throw Error('Only the Rank Race host can remove a rider.');
          const n=room.keys.findIndex(id=>users[id].save.code===data.to);
          if(n<=0)throw Error('Select another rider.');
          const target=removeSeat(room,n);
          users[target].removedFrom=room.id;
          return sync(room);
        }
        if(u.banned)throw Error('Chat unavailable.');
        if(action==='lobbyChat'){
          if(now-(u.lobbySaid||0)<800)throw Error('Please slow down.');
          const type=data.type==='sticker'?'sticker':'text';
          const value=type==='sticker'?data.value:filter(data.value);
          if(type==='sticker'&&(!Number.isInteger(value)||value<0||value>=16))throw Error('Choose a Lofi sticker.');
          u.lobbySaid=now;
          (room.messages??=[]).push({from:code,name:displayName(p),squad:p.squad||'',type,value,at:now});
          room.messages=room.messages.slice(-30);
          return {ok:true};
        }
        if(action==='voiceState'){
          if(!Number.isSafeInteger(data.key)||data.key<1)throw Error('Invalid session.');
          dropComms(room,k);
          if(data.mic||data.listen)(room.talk??={})[code]={mic:data.mic===true,listen:data.listen===true,key:data.key};
          return {ok:true};
        }
        const {to,sdp,type}=data,local=room.talk?.[code],remote=room.talk?.[to];
        const other=room.keys.find(id=>users[id].save.code===to);
        if(!other||other===k||!local||!remote||local.key!==data.fromKey||remote.key!==data.toKey||
           users[other].ignored?.includes(code)||u.ignored.includes(to)||
           !(type==='offer'?local.mic&&remote.listen:type==='answer'&&remote.mic&&local.listen)||
           typeof sdp!=='string'||sdp.length>16000||!sdp.startsWith('v=0')||!sdp.includes('m=audio')||/m=(video|application)/i.test(sdp))
           throw Error('Audio session changed.');
        room.rtc=(room.rtc||[]).filter(m=>m.at>now-18000&&!(m.from===code&&m.to===to&&m.type===type));
        room.rtc.push({from:code,to,type,sdp,at:now});return {ok:true};
      }
      case 'stopStart': {
        if(!room||room.id!==data.id||room.endless||slot!==0||room.sessions?.[k]&&room.sessions[k].tab!==tab)
          throw Error('Only the lobby host can cancel the start.');
        // A rider can join between the last host poll and the Cancel tap.
        // Only accept older seat revisions from this exact countdown.
        const sameStart=rankedRoom(room)&&Number.isSafeInteger(data.rev)&&
          data.rev>=room.countRev&&data.rev<room.lobbyRev;
        if(!room.counting||(room.lobbyRev!==data.rev&&!sameStart))throw Error('The lobby changed. Try again.');
        if(room.phase==='run'){
          if(now>=room.start||room.frame||room.present.some(Boolean)||room.archived)
            throw Error('The race has already started.');
          // A host can also stop the map draw. Keep membership, private code,
          // chosen CPU seats and chat, but discard the unplayed course.
          for(const field of ['states','start','roster','present','rewards','controls','ack','pending','events','seq','friendPairs','frame','tape','verify','solo','tail','rules','circuit','jewels','laps','inputWindow'])delete room[field];
          if(!room.rematch)room.i=null;
          room.phase='queue';
        }
        room.counting=false;
        delete room.until;
        room.lobbyRev++;
        return sync(room);
      }
      case 'cpuSeat':
      case 'startLobby': {
        if (!room || room.id!==data.id || room.endless || room.phase!=='queue' || room.keys[0]!==k || room.sessions?.[k]&&room.sessions[k].tab!==tab)
          throw Error('Only the lobby host can do that.');
        if (room.counting) throw Error('The race is starting.');
        if (action==='cpuSeat') {
          if (!room.practice || !Number.isInteger(data.seat) || data.seat<1 || data.seat>4 || typeof data.add!=='boolean')
            throw Error('Choose a practice slot.');
          if(room.rematch)throw Error('Rematches keep the original CPU riders.');
          const n=data.seat-1,slots=room.cpuSlots??=[false,false,false,false];
          if(data.add&&!slots[n]){
            const peers=grid(room).filter(Boolean);
            bots(peers,room.seed+'|draw|'+n+'|'+(room.lobbyRev||0)+'|'+Math.random(),true,room.cpuDraws[n]);
            room.cpuDraws[n]=peers.at(-1);
          }
          slots[n]=data.add;
        } else {
          refreshSeats(room);
          if(needsOpponent(room,room.keys.length))throw Error('Waiting for all original players.');
          room.counting=true;
          room.countStart=now;
          room.waitingSolo=isRankRace(room)&&room.keys.length===1;
          room.windowMs=room.waitingSolo?soloWaitMs:groupWaitMs;
          room.countRev=(room.lobbyRev||0)+1;
          room.until=now+room.windowMs;
          // Private passcodes remain valid when the host pauses this countdown.
        }
        room.lobbyRev=(room.lobbyRev||0)+1;
        return sync(room);
      }
      case 'join': {
        const creating=data.createCustom===true;
        if(creating&&(data.room||data.endless||data.rematch||data.practice||typeof data.pin!=='string'||!/^\d{4}$/.test(data.pin)))
          throw Error('Choose a four-digit passcode.');
        if(data.room&&(typeof data.room!=='string'||!/^([0-9a-z]{6,32})$/.test(data.room)))throw Error('Invalid room ID.');
        if(data.again!=null){
          const prior=u.rematch;
          if(!prior||prior.endless||typeof data.again!=='string'||prior.id!==data.again||
            u.history?.[0]?.id!==prior.id||creating||data.room||data.rematch||data.endless||data.freshRank||
            (room&&room.id!==prior.id&&room.continuedFrom!==prior.id))throw Error('This race is unavailable.');
          return continueLobby(prior);
        }
        if(data.rematch!=null){
          const from=data.rematch;
          if(typeof from!=='string'||!from||data.room)throw Error('Invalid rematch.');
          if(room?.rematch===from&&room.keys.includes(k)){
            data.id=room.id;
            return sync(room);
          }
          const prior=u.rematch;
          if(!prior||prior.id!==from||u.history?.[0]?.id!==from)throw Error('Rematch unavailable. Choose Play again.');
          if(!prior.count)throw Error('Rematch unavailable. Choose Play again.');
          let next=Object.values(rooms).find(a=>a.rematch===from);
          if(next&&(next.phase!=='queue'||next.counting||next.keys.length>=next.returnCount))
            throw Error('That rematch already started. Choose Play again.');
          leave();
          if(!next){
            const id=now.toString(36)+Math.random().toString(36).slice(2,10);
            next=rooms[id]={id,rematch:from,returnCount:prior.count,phase:'queue',keys:[],at:now,
              i:prior.i,seed:prior.seed,practice:prior.practice,custom:prior.custom,endless:prior.endless,
              cpuSlots:prior.cpuSlots,cpuDraws:prior.cpuDraws,fillers:prior.fillers};
          }
          next.keys.push(k);
          next.lobbyRev=(next.lobbyRev||0)+1;
          u.room=data.id=next.id;
          // Keep the original roster eligible until the host starts the rematch.
          return sync(next);
        }
        const practice = data.practice === true && data.endless !== true;
        let exact = data.room && rooms[data.room];
        if(data.privateJoin&&data.room&&!queueOpen(exact))
          exact=Object.values(rooms).find(a=>a.custom&&a.lobbyId===data.room&&queueOpen(a));
        if(exact&&rankedRoom(exact)&&exact.phase==='run'&&!data.privateJoin&&!practice&&!data.endless){
          expireViewers(exact);
          if(exact.archived||!exact.states||exact.keys.includes(k))throw Error('This heat is unavailable.');
          if(exact.watchers?.some(w=>w.key===k))return watchPacket(exact);
          if(exact.keys.length+(exact.watchers?.length||0)>=5)throw Error('This lobby is full.');
          leave();delete u.rematch;u.room=exact.id;
          (exact.watchers??=[]).push({key:k,name:displayName(p),squad:p.squad||'',at:now});
          audience(exact,displayName(p),true,p.squad);
          return watchPacket(exact);
        }
        if (
          data.room &&
          (!exact || exact.practice || exact.rematch || practice ||
            !queueOpen(exact) ||
            exact.keys.length >= 5 ||
            data.endless)
        )
          throw Error('Queue already closed');
        if(data.privateJoin&&!exact?.custom)throw Error('Private room unavailable.');
        if(exact?.custom&&!exact.keys.includes(k)){
          const invited=u.invited.some(v=>v.room===exact.id&&exact.keys.includes(find(v.from)?.[0])&&find(v.from)?.[1].room===exact.id);
          if(!invited){
            const attempts=(u.pinAttempts||[]).filter(t=>t>now-60000);
            if(attempts.length>=5)throw Error('Too many attempts. Try again in a minute.');
            if(typeof data.pin!=='string'||data.pin!==exact.pin){
              u.pinAttempts=[...attempts,now];
              return {error:'Incorrect room passcode.'};
            }
          }
        }
        if (data.room) u.invited = u.invited.filter((v) => v.room !== data.room);
        if (
          (!data.freshRank && !creating && (!room?.custom||room===exact) && !practice && !room?.rematch && !room?.practice && (!data.room || data.room === room?.id)) &&
          room &&
          room.phase === 'queue' &&
          !data.endless
        ) {
          data.id = room.id;
          return sync(room);
        }
        leave();
        delete u.rematch;
        let r =
          exact ||
          (!data.freshRank && !creating && !practice && !data.endless &&
            Object.values(rooms).find(
              (a) => a.phase === 'queue' && !a.custom && !a.practice && !a.rematch && !a.counting && a.keys.length < 5,
            ));
        if (!r) {
          let id = now.toString(36) + Math.random().toString(36).slice(2, 10);
          r = rooms[id] = {
            id,
            i: data.endless ? 0 : null,
            phase: 'queue',
            at: now,
            keys: [],
            endless: !!data.endless,
            practice,
            ...(creating?{custom:true,pin:data.pin}:{}),
            ...(practice?{cpuSlots:[false,false,false,false]}:{}),
            seed: cp.digest + '|' + d + '|' + id,
          };
        }
        u.room = r.id;delete u.removedFrom;
        r.keys.push(k);
        if(r.keys.length>1)r.lobbyRev=(r.lobbyRev||0)+1;

        data.id = r.id;
        return sync(r);
      }
      case 'sync':
        return sync(room);
      case 'verify':
        return verifySolo(data,false);
      default:
        throw Error('Unknown action');
    }
    function verifySolo(data,exiting){
        if (!room || !room.solo || room.id !== data.id) throw Error('This run has expired');
        touchSeat(activeSeat());
        let r = room;
        room.at = now;
        let { log, until } = data;
        if (
          !Array.isArray(log) ||
          log.length > 9000 ||
          !Number.isInteger(until) ||
          until < r.frame ||
          until > r.frame + 9000 ||
          until > (now - r.start + 1750) * 0.06
        )
          throw Error('Check the race clock');
        if (!r.verify) r.verify = r.roster.map((_, j) => engine.startState(r,j));
        let all = r.verify,
          j = 0,
          s = all[0];
        while (!s.done && s.t < until) {
          let key = 0;
          if (log[j]?.[0] === s.t) key = log[j++][1] & 31;
          if(key&&!r.endless)(r.tape??=[]).push([s.t,0,key]);
          advance(all, r.roster, [key]);
        }
        r.frame = s.t;
        if (s.t !== until || j !== log.length) throw Error('Run out of sync');
        if(data.rescue && !data.final && r.circuit){
          const request=data.rescue;
          if(!s.down||s.fell!==request.fell)throw Error('This revive expired.');
          if(request.pay!=='pass'&&!spendRevive(p,request.pay))throw Error('Insufficient balance for this revive.');
          const mask=request.pay==='pass'?64:32;
          (r.tape??=[]).push([s.t,0,mask]);advance(all,r.roster,[mask]);r.frame=s.t;
          return {save:p,mask};
        }
        if (!data.final) return { ok: true };
        if(exiting)outAt(r,s,0);
        if (!s.done && !s.endless) throw Error('Finish the run first');
        r.present[0] = true;

        if (!r.endless)
          for (let n = 0; n < 11000 && !all.every((a) => a.done); n++) advance(all, r.roster, []);
        const reward = award(db, u, r, s, all, d);
        r.rewards[0] = reward;
        archive(r,all);
        remember(u, r, all, now);
        let rows = r.endless ? [] : engine.standings(all, r.roster);
        delete rooms[r.id];
        u.room = null;
        return { reward, save: p, rows };
    }
  }
  return {
    lineupMs, needsOpponent,
    moveDefs,
    moveTypes,
    awards, collectibles, medalProgress, holidayPool, chestOdds, dec, treats, winterTasks,
    divisions,
    division, ladder,
    starCost,
    stars,
    summit,
    displayName,
    nextReset,
    season, ptsRound, ptsPeriod, livePTS, outLoss,
    fresh,
    badges, trailState, trailClaimed, byActivity,
    packs,gcash,pesoPrice,
    offered,
    shopCatalog,giftOffer,
    hasBorder,
    portraitOwned, uploadDeadline,
    cardCost,festiveFrame,spinValues,
    progress,
    dailyGems,
    prizes,
    xpAt,
    bonus,
    wait,
    borders, cleanLook,
    spinLoot,
    emoji,
    filter,
    checkAlias,
    chatURL,
    request,
    initUser,
    daily,
    level,
    tasks,
    award,
    bots,
  };
})();
if (typeof module === 'object') module.exports = Club;
