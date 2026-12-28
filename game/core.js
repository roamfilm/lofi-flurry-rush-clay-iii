'use strict';
const Core = (() => {
  const courses = [
    {
      name: 'Summit Sprint',
      len: 1240,
      v: 21,
      gap: 43,
      seed: 'summit',
      tag: 'Easy',
      area: 'Sunrise Ridge',
    },
    {
      name: 'Twilight Drift',
      len: 1620,
      v: 25,
      gap: 34,
      seed: 'twilight',
      tag: 'Expert',
      area: 'Lantern Pass',
    },
    {
      name: 'Sui Shuffle',
      len: 1440,
      v: 23,
      gap: 39,
      seed: '',
      tag: 'Daily',
      area: 'Crystal Basin',
    },
    {
      name: 'Snowbell Village',
      len: 1540,
      v: 24,
      gap: 36,
      seed: 'gift-trail',
      tag: 'Christmas',
      area: 'Snowbell Village',
    },
  ];
  const base = '25fuexvACzBrQg6ejSgnPARBwn2mcAZjohvmp9pBZdj8';
  function hash(s) {
    let a = 2166136261;
    for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(), 16777619);
    return a >>> 0;
  }
  function random(s) {
    let n = hash(s);
    return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const SEG = 1824;
  const pace = (d) => 21 + 20 * (1 - Math.exp(-d / 6400)) + 2 * Math.log1p(d / 7300);
  const tier = (d) => Math.floor(d / 620);
  const interval = (d) => Math.max(24, 42 - tier(d) * 1.25);
  function section(id, seed, sector = -1, lane = 0, rules = 2) {
    let loop = sector >= 0,
      offset = loop ? sector * SEG : 0,
      c = courses[id],
      r = random((c.seed || seed.split('|').slice(0, 2).join('|')) + (loop ? 'loop' + sector : '')),
      list = [],
      l = 0;
    function add(type, lane, d) {
      list.push({ type, x: lane * 2.4, d: d + offset });
    }
    if(!loop&&rules>=3){
      // All five start lanes exist for every rider. A station has one pickup
      // per lane, so taking a bubble never clears the entire row.
      for(let d=19;d<=54;d+=7)for(let j=-2;j<=2;j++)add(d===40?'mystery':'drop',j,d);
    }else{
      for (let d = 19; d <= 54; d += 7) add(!loop && d === 40 ? 'mystery' : 'drop', lane, d);
      if (!loop) for (let j of [-2, -1, 0, 1, 2].filter((j) => j !== lane)) add('mystery', j, 40);
    }
    for (
      let i = 0, d = 71;
      d < (loop ? SEG : c.len) - 18;
      d += loop ? interval(offset + d) : c.gap, i++
    ) {
      let p = l,
        step = i === 0 ? 0 : (r() < 0.5 ? -1 : 1) * (r() < 0.28 ? 2 : 1);
      l = clamp(l + step, -2, 2);
      if (l === p && i > 0) l = p === 0 ? 1 : 0;
      if (i % 5 === 0) {
        add('ramp', l, d);
        for (let j = 1; j <= 3; j++) add('air', l, d + j * 6);
      } else if (i % 5 === 3) add('pad', l, d);
      else if (i % 7 === 2) add('magnet', l, d);
      else add('drop', l, d);
      let lanes = [-2, -1, 0, 1, 2].filter((n) => n !== l);
      let hard = tier(offset + d);
      let count =
        i === 0
          ? 0
          : loop
            ? Math.min(
                4,
                1 + Math.floor(hard / 4) + (i % 3 === 2 ? 1 : 0) + (hard >= 2 && i % 4 === 0 ? 1 : 0),
              )
            : id === 1
              ? 3
              : id === 3
                ? 2 + (i % 4 === 2 ? 1 : 0)
                : i % 3 === 2
                  ? 2
                  : 1;
      // Keep one routed lane through each row. The first ramp is still clear.
      if(rules>=2&&i>1){
        if(loop) count=Math.min(4,count+(i%3!==0?1:0));
        else count=Math.min(4,count+(id===1 ? +(i%3!==0) : 1));
      }
      if (i === 1) {
        add('bar', 0, d);
        count = 0;
      }
      if (i > 4 && i % (loop ? Math.max(4, 8 - Math.floor(hard / 3)) : 6) === (loop ? 3 : 4)) {
        for (let k of lanes) add('bar', k, d);
      } else
        for (let j = 0; j < count; j++) {
          let k = lanes.splice(Math.floor(r() * lanes.length), 1)[0];
          add(r() < 0.49 ? 'bar' : 'rock', k, d);
        }
      for (let j = 1; j <= 3; j++)
        if (i % 5 !== 0) add(!loop && j === 2 && i % 3 === 1 ? 'mystery' : 'drop', l, d + j * 6);
      if (!loop && i % 3 === 1)
        for (let k of [-2, -1, 0, 1, 2]) if (k !== l && Math.abs(l - k) >= 2) add('mystery', k, d + 12);
    }
    list.sort((a, b) => a.d - b.d);
    return list;
  }
  function init(id = 0, seed = '', slot = 0, endless = false, rules = 2) {
    let c = courses[id],
      lane = endless ? 0 : [0, -1, 1, -2, 2][slot];
    return {
      c,
      id,
      seed,
      slot,
      endless,
      sector: 0,
      lives: endless ? 1 : 3,
      out: false,
      loot: 0,
      frost: 0, jam:0, waiting:false,practice:false,launchAt:0,
      ward: 0,
      delay: 0,
      rules, pickD:-1, pickX:0, bubbleD:-1, bubbleX:0,
      list: section(id, seed, endless ? 0 : -1, lane, rules),
      x: lane * 2.4,
      lane,
      y: 0,
      t: 0,
      d: 0,
      idx: 0,
      v: c.v,
      air: 0,
      total: 0,
      spin: 0,
      drops: 0,
      charge: 0,
      rush: 0,
      mag: 0,
      boost: 0,
      combo: 0,
      bestCombo: 0,
      crashes: 0,
      tricks: 0,
      points: 0,
      stun: 0,
      immune: 0,
      airtime: 0,
      casts: 0,
      pads: 0,
      clears: 0,
      magCount: 0,
      rushes: 0,
      done: false,
      flash: '',
    };
  }
  function collected(mask,a){
    return a.pickup!==undefined && !!(mask?.[a.pickup>>>5] & (1<<(a.pickup&31)));
  }
  function takeItem(s,a,emit){
    const mystery=a.type==='mystery';
    if(s.taken)s.taken[a.pickup>>>5]|=1<<(a.pickup&31);
    if(mystery){
      s.bubbleD=a.d;s.bubbleX=a.x;
      if(s.loot)return; // Touching another bubble never replaces a held power.
      const roll=hash(s.seed+'-'+s.slot+'@'+a.d)%100;
      s.loot=roll<35?1:roll<49?2:roll<59?3:roll<66?6:roll<73?7:roll<80?8:roll<92?4:5;
      s.delay=0;emit('loot',s.loot);
    }else{
      s.pickD=a.d;s.pickX=a.x;
      if(a.type==='magnet'){
        s.magCount++;s.mag=370;s.points+=85;emit('magnet');
      }else{
        s.drops++;s.combo++;s.bestCombo=Math.max(s.combo,s.bestCombo);
        s.points+=40*Math.min(5,1+Math.floor(s.combo/6));
        if(!s.rush)s.charge=Math.min(15,s.charge+1);
        emit('drop',a);
      }
    }
  }
  function tick(s, key = 0, emit = () => {}, claims = null) {
    if (s.done) return;
    s.t++;
    if(s.down){
      if(key&32){s.down=0;s.lives=1;s.stun=0;s.immune=80;s.reviveFX=240;s.y=s.air=s.spin=0;s.v=s.c.v;emit('backOnBoard')}
      else if((key&64)||!--s.down){s.down=0;s.out=s.done=true}
      return;
    }
    if(s.waiting)return;
    if(s.bumpLock>0)s.bumpLock--;
    for (let k of ['stun', 'boost', 'rush', 'mag', 'immune', 'frost', 'ward', 'delay', 'jam','reviveFX','castFX','hitFX'])
      if (s[k] > 0) s[k]--;
    // v4 recordings keep their original freeze. In v5 contact only affects
    // the speed target, never the input, jump or pickup simulation.
    if(s.rules>=5 && s.bump>0)s.bump--;
    else if(s.bump>0){
      s.bump--;
      s.v=0;
      if(!s.bump)s.v=s.resumeV;
      return;
    }
    const prevX=s.x,prevY=s.y,prevD=s.d;
    if (key & 1) s.lane = Math.max(-2, s.lane - 1);
    if (key & 2) s.lane = Math.min(2, s.lane + 1);
    s.x += (s.lane * 2.4 - s.x) * 0.235;
    function launch(dur) {
      s.airtime++;
      s.air = s.total = dur;
      s.spin = 0;
      emit('jump');
    }
    function trick() {
      s.tricks++;
      s.points += 240 + 10 * s.combo;
      s.charge += 2;
      s.boost = Math.max(52, s.boost);
      emit('land');
    }
    if (key & 4) {
      if (!s.air && !s.stun) launch(49);
      else if (s.air > 15 && !s.spin) {
        s.spin = s.air;
        emit('spin');
      }
    }
    if (s.air) {
      s.air--;
      s.y = (s.total > 52 ? 3.6 : 2.45) * 4 * (s.air / s.total) * (1 - s.air / s.total);
      if (!s.air) {
        if (s.spin) trick();
        else emit('down');
        s.spin = 0;
      }
    }
    if (key & 8 && s.charge >= 15) {
      s.rush = 255;
      s.charge = 0;
      s.rushes++;
      s.stun = 0;
      emit('rush');
    }
    const glancing=s.rules===5 && s.bump>24;
    s.v +=
      ((s.stun
        ? 9
        : glancing ? Math.max(9,s.c.v*.52)
        : s.frost && !s.rush
          ? 12
          : (s.endless ? pace(s.d) : s.c.v) +
            (s.bonus || 0) / 3.6 +
            (s.rush ? 11 : s.boost ? 6 : 0) +
            Math.min(3, s.combo * 0.12)) -
        s.v) *
      0.095;
    s.d += s.v / 60;
    // The rider and board occupy space on both sides of the position origin.
    // Intersect the swept lane change with the item's longitudinal window.
    // Grouped bubbles offer one roll per station. Never mark cached track objects.
    if(s.rules>=2 && s.list.length){
      const sweep=s.rules<4 && s.rush; // preserve recordings made before v50
      const reach=1.55, trail=1.35, step=Math.max(.0001,s.d-prevD);
      let first=s.idx;
      while(first>0 && s.list[first-1].d>=prevD-trail)first--;
      for(let k=first;k<s.list.length;k++){
        const a=s.list[k];
        if(a.d>s.d+reach)break;
        const mystery=a.type==='mystery';
        if(a.d<=(mystery?s.bubbleD:s.pickD)||a.d<prevD-trail)continue;
        if(a.type!=='drop'&&a.type!=='air'&&a.type!=='mystery'&&a.type!=='magnet')continue;
        const t0=clamp((a.d-reach-prevD)/step,0,1),t1=clamp((a.d+trail-prevD)/step,0,1);
        const x0=prevX+(s.x-prevX)*t0,x1=prevX+(s.x-prevX)*t1;
        const delta=Math.max(0,Math.min(x0,x1)-a.x,a.x-Math.max(x0,x1));
        if(collected(s.taken,a))continue;
        const radius=mystery?1.41:a.type==='magnet'?1.45:sweep?Infinity:s.mag?5.2:1.53;
        if(mystery){
          if((s.loot&&!s.taken)||delta>radius)continue;
        }else if(a.type==='magnet'){
          if(delta>radius)continue;
        }else{
          const touch=delta<=1.53&&(a.type==='drop'||Math.max(prevY,s.y)>.42);
          if(!touch&&!sweep&&!(s.mag&&delta<5.2)){
            if(s.d>a.d+trail)s.combo=0;
            continue;
          }
        }
        if(!claims){takeItem(s,a,emit);continue}
        // A shared item is awarded at first contact, regardless of seat or
        // packet order. Exact ties are resolved by distance then seeded draw.
        const dx=s.x-prevX;
        let enter=t0;
        if(dx)enter=Math.max(enter,(a.x-Math.sign(dx)*radius-prevX)/dx);
        if(a.type==='air'&&!sweep&&!s.mag&&prevY<=.42&&s.y>prevY)
          enter=Math.max(enter,(.42-prevY)/(s.y-prevY));
        const gap=Math.abs(prevX+dx*enter-a.x);
        const pick={s,a,emit,enter,gap};
        const old=claims.get(a.pickup);
        if(!old||enter<old.enter||(enter===old.enter&&(gap<old.gap||
          (gap===old.gap&&hash(s.seed+'|'+a.pickup+'|'+s.slot)<hash(s.seed+'|'+a.pickup+'|'+old.s.slot)))))
          claims.set(a.pickup,pick);
        break;
      }
    }
    while (s.idx < s.list.length && s.list[s.idx].d <= s.d) {
      let a = s.list[s.idx++],
        delta = Math.abs(a.x - s.x);
      if(a.type==='jewel')continue;
      if(s.rules>=2&&(a.type==='drop'||a.type==='air'||a.type==='mystery'||a.type==='magnet'))continue;
      if (a.type === 'drop' || a.type === 'air') {
        if ((delta < 1.49 && (a.type === 'drop' || s.y > 1)) || s.rush || (s.mag && delta < 5.2)) {
          s.drops++;
          s.combo++;
          s.bestCombo = Math.max(s.combo, s.bestCombo);
          s.points += 40 * Math.min(5, 1 + Math.floor(s.combo / 6));
          if (!s.rush) s.charge++;
          if(!staticTracks.has(s.list))a.hit=true;
          emit('drop', a);
        } else s.combo = 0;
      } else if (delta < 1.33) {
        if (a.type === 'mystery') {
          if (!s.loot) {
            let roll = hash(s.seed + '-' + s.slot + '@' + a.d) % 100;
            s.loot = roll < 35 ? 1 : roll < 49 ? 2 : roll < 59 ? 3 : roll < 66 ? 6 : roll < 73 ? 7 : roll < 80 ? 8 : roll < 92 ? 4 : 5;
            s.delay = 0;
            if(!staticTracks.has(s.list))a.hit=true;
            emit('loot', s.loot);
          }
        } else if (a.type === 'pad') {
          s.pads++;
          s.boost = 124;
          s.points += 95;
          emit('pad');
        } else if (a.type === 'magnet') {
          s.magCount++;
          s.mag = 370;
          s.points += 85;
          if(!staticTracks.has(s.list))a.hit=true;
          emit('magnet');
        } else if (a.type === 'ramp') {
          if (s.y < 0.85) {
            launch(70);
            s.points += 110;
            emit('ramp');
          }
        } else if (s.y > (a.type === 'bar' ? 0.8 : 1.24)) {
          s.clears++;
          s.points += 120;
          emit('clear');
        } else if (!s.immune) {
          s.stun = 60;
          s.rush = 0;
          s.immune = 69;
          s.combo = 0;
          s.boost = 0;
          s.crashes++;
          if (!s.practice) s.lives--;
          emit('crash');
          if (!s.lives) {
            if(s.circuit && s.human){s.down=720;s.fell=s.t;s.v=0;s.stun=0;s.air=s.spin=s.y=0}
            else s.out = s.done = true;
            return;
          }
        }
      } else if (delta < 1.95 && ['bar', 'rock'].includes(a.type) && !s.stun) {
        s.points += 70;
        emit('close');
      }
    }
    if(s.circuit&&!s.lastLap&&s.d>=s.c.len/2){s.lastLap=true;emit('finalLap')}
    s.charge = Math.min(15, s.charge);
    if (s.endless) {
      if (s.d > (s.sector + 1) * SEG - 165 && s.list.at(-1).d < (s.sector + 1) * SEG)
        s.list.push(...section((s.id + 1) % courses.length, s.seed, s.sector + 1, 0, s.rules||1));
      if (s.d >= (s.sector + 1) * SEG) {
        s.sector++;
        s.id = (s.id + 1) % courses.length;
        s.c = courses[s.id];
        s.list.splice(0, s.idx);
        s.idx = 0;
        emit('zone', s.id);
      }
    } else if (s.d >= s.c.len) {
      if(s.practice){s.d=s.c.len;s.waiting=true;s.v=0;emit('practiceEnd');return}
      s.done = true;
      s.d = s.c.len;
      s.points += Math.max(0, Math.round((s.c.len / 16 - (s.t-(s.launchAt||0)) / 60) * 120));
      emit('finish');
    }
  }

  const loot = ['Mystery', 'Snowball', 'Ice trap', 'Blizzard', 'Guard', 'Jet boost', 'Short circuit', 'Snow anchor', 'Radio silence'];
  const desc = [
    'Catch a ? bubble',
    'Slow the nearest rider ahead',
    'Freeze the closest rider behind',
    'Chill every rival',
    'Block attacks for 6 seconds',
    'Burst forward for 4 seconds',
    'Drain 8 Rush charges from the rider ahead',
    'Stop the boost of the rider behind and slow them',
    'Lock rival items for 3 seconds',
  ];
  function weapon(s, all, emit) {
    if ((s.bump && s.rules<5) || !s.loot || s.down || s.done || s.waiting || s.jam || s.delay) return;
    let id = s.loot,
      targets = all.filter((b) => b !== s && !b.done && !b.down && !b.waiting);
    if (id < 3 || id === 6 || id === 7) {
      let dir = id === 1 || id === 6 ? 1 : -1;
      targets = targets
        .filter((b) => (b.d - s.d) * dir >= 0)
        .sort((a, b) => (a.d - b.d) * dir)
        .slice(0, 1);
    }
    if ((id <= 3 || id>=6) && !targets.length) {
      emit(s, 'miss', id);
      s.loot = 0;
      s.casts++;
      return;
    }
    s.loot = 0;
    s.casts++;
    if (id === 4) {
      s.ward = 360;
      s.frost = 0;
    }
    if (id === 5) {
      s.boost = 240;
      s.frost = 0;
    }
    emit(s, 'used', [id, targets.map((b) => b.slot)]);
    s.castID=id;s.castFX=id===5?240:id===4?360:54;
    if (id <= 3 || id >= 6)
      for (let b of targets) {
        if (b.ward || b.rush) {
          emit(b, 'blocked');
          continue;
        }
        if(id===6)b.charge=Math.max(0,b.charge-8);
        else if(id===7){b.boost=0;b.frost=82}
        else if(id===8)b.jam=180;
        else b.frost = id === 3 ? 73 : id === 1 ? 104 : 122;
        b.hitID=id;b.hitFX=Math.max(b.frost,b.jam,60);
        b.ward = b.frost + 60;
        emit(b, 'frozen', [id, s.slot]);
      }
  }
  // v7 riders read the next barrier row rather than chasing a pickup
  // on its far side. Shared tracks are immutable, including during replay.
  function raceBot(s,skill){
    if(s.done||s.down||s.d<44)return 0;
    const elapsed=s.t-(s.launchAt||0), expert=skill===2;
    let op=s.charge>=15&&(expert||s.stun||elapsed%43===s.slot*4)?8:0;
    if(s.loot&&!s.delay&&s.d>61&&elapsed%91===s.slot*12)op|=16;
    let blocked=0,gate=0,guide=null;
    for(let i=s.idx;i<s.list.length;i++){
      const a=s.list[i];
      if(a.d-s.d>36||(gate&&a.d>gate))break;
      if(a.type==='bar'||a.type==='rock'){
        gate=a.d;
        blocked|=1<<(2+Math.round(a.x/2.4));
      }else if(a.type==='pad'||a.type==='ramp'||a.type==='magnet'||a.type==='drop'){
        if(!guide||a.d===gate)guide=a;
      }
    }
    const dx=gate-s.d, near=gate&&dx<Math.max(9,s.v*.6);
    const laneBlocked=k=>blocked&(1<<(k+2));
    let target=s.lane;
    const cautious=expert||s.lives===1;
    const pace=cautious?5:7+s.slot;
    if(elapsed%pace===0){
      let score=Infinity;
      for(let k=-2;k<=2;k++){
        if(laneBlocked(k))continue;
        const cost=Math.abs(k-s.lane)+(guide?Math.abs(guide.x/2.4-k)*1.2:0);
        if(cost<score){score=cost;target=k}
      }
      // Some riders prefer to jump rather than commit to a late switch.
      if(!cautious&&gate&&hash(s.seed+'line'+s.slot+gate)%9===0)target=s.lane;
      if(target!==s.lane)op|=target<s.lane?1:2;
    }
    if(!s.air&&near&&dx<s.v*.43&&(laneBlocked(target)||laneBlocked(Math.round(s.x/2.4)))){
      if(cautious||hash(s.seed+'leap'+gate+s.slot)%100>=6)op|=4;
    }
    if(s.air>27&&!s.spin&&(expert||(gate+s.slot)%4!==0))op|=4;
    return op;
  }
  function bot(s, skill = 1) {
    if(s.rules>=7)return raceBot(s,skill);
    if (s.d < 44 && !s.endless) return 0;
    let op = s.charge === 15 && (skill === 2 || s.slot < 3 || (s.t-(s.launchAt||0)) % 330 === 0) ? 8 : 0;
    if (s.loot && !s.delay && (s.t-(s.launchAt||0)) % 107 === s.slot * 12 && s.d > 61) op |= 16;
    let path, obs;
    for (let i = s.idx; i < s.list.length; i++) {
      let a = s.list[i],
        z = a.d - s.d;
      if (z > 31) break;
      if (['bar', 'rock'].includes(a.type)) {
        if (!obs && Math.abs(a.x - s.x) < 1.7) obs = a;
      } else if (!path && a.type !== 'mystery' && a.type !== 'air') path = a;
    }
    let n = hash(s.seed + ':' + s.slot + '~' + Math.floor((path?.d || 0) / 32)) % 100;
    if (path && (s.t-(s.launchAt||0)) % (skill === 2 ? 6 : 10) === 0 && (skill === 2 || n > 7 + s.slot * 11)) {
      let x = path.x - s.lane * 2.4;
      if (Math.abs(x) > 1) op |= x < 0 ? 1 : 2;
    }
    if (
      !s.air &&
      obs &&
      obs.d - s.d < s.v * 0.48 &&
      (skill === 2 || hash('b' + s.slot + '_' + obs.d) % 100 > 12 + s.slot * 4)
    )
      op |= 4;
    if (s.air > 27 && !s.spin && (skill === 2 || n > 35 + s.slot * 14)) op |= 4;
    return op;
  }
  // Same marked gates for every rider. Resolve the first crossing within a
  // simulation frame before broadcasting the shared pickup mask.
  function gemCrossings(all,roster,emit){
    const spots=all[0]?.c.jewels;
    if(!spots||all[0].gemMask===7)return;
    for(const gem of spots){
      if(all[0].gemMask&gem.bit)continue;
      let best=null,first=Infinity;
      for(const s of all){
        if(roster[s.slot].bot||s.done||s.down||s.d<gem.d-1.4||s.d>gem.d+1.4)continue;
        const step=s.d-s.gemPrevD,dx=s.x-s.gemPrevX;
        if(!(step>0))continue;
        let enter=Math.max(0,(gem.d-1.4-s.gemPrevD)/step),exit=Math.min(1,(gem.d+.55-s.gemPrevD)/step);
        if(Math.abs(dx)<1e-7){if(Math.abs(s.x-gem.x)>1.25)continue}
        else{
          const a=(gem.x-1.25-s.gemPrevX)/dx,b=(gem.x+1.25-s.gemPrevX)/dx;
          enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
        }
        if(enter<=exit&&enter<first){best=s;first=enter}
      }
      if(best){
        all.forEach(s=>s.gemMask|=gem.bit);
        best.wonGems++;emit(best,'jewel',gem.bit);
      }
    }
  }
  // Legacy rules 4 and 5 only. Replays must reproduce the original race times.
  // The contact bit remains set until riders actually separate. This prevents
  // repeated stuns when two boards leave a collision side by side.
  function riderContacts(all,emit){
    let hit=0;
    for(let i=0;i<all.length;i++){
      const a=all[i];
      for(let j=i+1;j<all.length;j++){
        const b=all[j],ab=1<<b.slot,ba=1<<a.slot;
        const dx=Math.abs(a.x-b.x),dz=Math.abs(a.d-b.d),dy=Math.abs(a.y-b.y);
        if(a.done||b.done||a.down||b.down||dx>1.55||dz>2.1||dy>1.95){
          a.contacts&=~ab;b.contacts&=~ba;
          continue;
        }
        if(dx>1.13||dz>1.48||dy>1.35||(a.contacts&ab))continue;
        a.contacts|=ab;b.contacts|=ba;
        if(a.bumpLock||b.bumpLock||a.reviveFX>160||b.reviveFX>160)continue;
        hit|=(1<<a.slot)|(1<<b.slot);
      }
    }
    if(hit)for(const s of all)if(hit&(1<<s.slot)){
      if(s.rules>=5){
        // Brief impact, then coast back to speed. Do not consume hearts,
        // active powers or the rider's protection against real obstacles.
        s.bump=48;s.bumpLock=90;
      }else{
        s.resumeV=Math.min(s.v,s.c.v);
        s.v=0;s.bump=60;s.bumpLock=120;
        s.rush=0;s.boost=0;
      }
      emit(s,'bump');
    }
  }
  function advance(all, roster, inputs, emit = () => {}) {
    let ops = all.map((s, i) => (roster[i].bot ? bot(s) : inputs[i] || 0));
    all.forEach((s, i) => {
      if(s.c.jewels){s.gemPrevD=s.d;s.gemPrevX=s.x}
      s.bonus = speedKit(roster[i]);
      if (ops[i] & 16) weapon(s, all, emit);
    });
    const mask=all[0]?.taken;
    const claims=mask?new Map():null;
    all.forEach((s, i) => {
      if(mask)s.taken=mask;
      tick(s, ops[i], (e, a) => emit(s, e, typeof a === 'object' ? null : a),claims);
    });
    if(claims)for(const {s,a,emit} of claims.values())takeItem(s,a,emit);
    gemCrossings(all,roster,emit);
    // Current races allow riders to pass through one another.
    if(all.length>1&&(all[0].rules===4||all[0].rules===5))riderContacts(all,emit);
    if(all.some(s=>s.practice)&&all.every(s=>s.done||s.waiting)){
      const launchAt=Math.max(...all.map(s=>s.t));
      for(const s of all){
        s.practice=false;
        if(s.done)continue;
        Object.assign(s,init(s.id,s.seed,s.slot,false,s.rules||1),{t:launchAt,launchAt});
        emit(s,'finalLap');
      }
    }
  }
  // Only collision locations are cached. The authoritative cursor and all
  // collectible, inventory and health data are specific to each rider.
  const staticTracks=new WeakSet(),lanes=new Map();
  function resumeCircuit(room,j,row){
    if(!room.circuit||room.endless||room.laps!==2)return Object.assign(startState(room,j),row);
    const k=JSON.stringify([room.i,room.seed,j,room.rules||1,!!room.jewels]);
    let map=lanes.get(k);
    if(!map){
      const {c,list}=startState(room,j);
      staticTracks.add(list);
      map={c,list};lanes.set(k,map);
      if(lanes.size>30)lanes.delete(lanes.keys().next().value);
    }
    return {...row,c:map.c,list:map.list};
  }
  function startState(r,j){
    const s=init(r.i,r.seed,j,!!r.endless,r.rules||1);
    if(r.laps===2&&r.circuit){
      const len=s.c.len;
      s.c={...s.c,len:2*len,circuit:true};
      s.list=s.list.concat(s.list.map(a=>({...a,d:a.d+len})));
      if(r.jewels){
        const rand=random(r.seed+'|crystals');
        s.c.jewels=[];s.gemMask=0;s.wonGems=0;
        for(let n=0;n<3;n++){
          const gates=s.list.filter(a=>a.type==='drop'&&a.d>Math.max(390,n*s.c.len/3+70)&&a.d<(n+1)*s.c.len/3-65&&a.d%len>80);
          const gate=gates[Math.floor(rand()*gates.length)];
          if(gate){gate.type='jewel';gate.bit=1<<n;s.c.jewels.push(gate)}
        }
      }
      if(s.rules>=3){
        let n=0;
        for(const a of s.list)if(['drop','air','mystery','magnet'].includes(a.type))a.pickup=n++;
        s.taken=[];
      }
      s.human=!r.roster[j].bot;s.circuit=true;s.lastLap=false;s.lives=2;
    }else s.practice=r.laps===2;
    return s;
  }
  function place(s, all)  {
    return (
      1 +
      all.filter(
        (a) =>
          a !== s &&
          !a.out &&
          (a.d > s.d || (a.d === s.d && (a.t < s.t || (a.t === s.t && a.slot < s.slot)))),
      ).length
    );
  }
  function standings(all, roster) {
    let list = all.slice().sort((a, b) => {
      if (a.out !== b.out) return a.out ? 1 : -1;
      if (a.done !== b.done) return a.done ? -1 : 1;
      return b.d - a.d || a.t - b.t || a.slot - b.slot;
    });
    return list.map((s, i) => ({
      ...roster[s.slot],
      place: s.out ? null : i + 1,
      slot: s.slot,
      status: s.out ? 'Out' : s.done ? 'Finish' : 'Racing',
      d: Math.floor(s.d),
      t: s.t-(s.launchAt||0),
    }));
  }
  // Live responses omit track geometry, static kit and progression fields.
  // The room and the server's full simulation stay authoritative.
  const wireKeys='t d x y v lane air total spin idx lives out done stun frost rush boost mag ward delay loot charge drops combo points immune bonus jam practice waiting launchAt down fell lastLap pickD pickX bubbleD bubbleX reviveFX castID castFX hitID hitFX gemMask wonGems bump resumeV'.split(' ');
  function wire(s){return wireKeys.map(k=>s[k]??0)}
  function unpack(row){const v={};wireKeys.forEach((k,i)=>v[k]=row[i]??0);return v}
  function compact(s) {
    let { c, list, gemPrevD, gemPrevX, ...v } = s;
    return v;
  }
  const gear = [
    ['Glacier', 0, 0, '#086eff', 1],
    ['Tangerine', 1, 0, '#ff510d', 1],
    ['Sea glass', 0, 350, '#00cba6', 2],
    ['Berry blast', 1, 290, '#db2585', 2],
    ['Solar flare', 0, 740, '#ff9a00', 4],
    ['Mint twist', 1, 580, '#04cfb7', 4],
    ['Starfall', 0, 1450, '#902bee', 8],
    ['Midnight', 1, 1200, '#26256d', 7],
    ['Eclipse', 0, 2800, '#172451', 15],
    ['Golden hour', 1, 2100, '#ffbd00', 12],
    ['Classic Lofi', 2, 0, '#ffffff', 1, 'classic', '#79d6ff', 0],
    ['Fireside', 2, 480, '#fe591f', 2, 'pom', '#ffc122', 1],
    ['Bass Drop', 2, 800, '#64da2c', 4, 'phones', '#182941', 2],
    ['Redline', 2, 1100, '#df1745', 6, 'visor', '#ffb600', 3],
    ['Puddle Duck', 2, 1550, '#ffce15', 8, 'duck', '#ff6819', 4],
    ['Portside', 2, 1800, '#173281', 10, 'sailor', '#ffffff', 12],
    ['Lily Pad', 2, 2250, '#14bb76', 12, 'frog', '#8eec42', 9],
    ['Strawberry Cat', 2, 2600, '#ff639f', 14, 'cat', '#ffe6d2', 10],
    ['Dust Rider', 2, 3100, '#98502b', 16, 'west', '#ffba32', 14],
    ['Crimson Corsair', 2, 3600, '#900835', 18, 'pirate', '#ffbf28', 7],
    ['Midnight Ninja', 2, 4250, '#172036', 21, 'ninja', '#ff6100', 11],
    ['Moonwalker', 2, 4900, '#ff792d', 24, 'space', '#f1ffff', 8],
    ['Blue Voltage', 2, 5500, '#132859', 27, 'phones', '#08ffe0', 15],
    ['Spellbound', 2, 6300, '#5920ac', 30, 'mage', '#ffba18', 5],
    ['Gold Standard', 2, 7100, '#231848', 34, 'shades', '#ffb60d', 13],
    ['Royal Flurry', 2, 8500, '#5714a8', 40, 'king', '#ffb010', 6],
    ['Ice Sovereign', 2, 10500, '#008adf', 50, 'ice', '#89ffff', 16],
    ['Candy cane', 0, 3800, '#ff2d61', 20],
    ['Blue comet', 1, 3100, '#00c9ff', 19],
    ['Aurora', 0, 5100, '#7bff59', 28],
    ['Rose quartz', 1, 4700, '#ff85b4', 26],
    ['Sun king', 0, 7400, '#ffcf24', 38],
    ['Royal violet', 1, 6600, '#9728ff', 35],
    ['Ice crystal', 0, 9400, '#87faff', 46],
    ['Northern lights', 1, 8900, '#6eff96', 43],
    ['Aurora Phantom', 2, null, '#302466', 0, 'phantom', '#2bffdf', 15],
    ['Prism Drift', 0, null, '#ec4fff', 0],
    ['Comet Tail', 1, null, '#21ffd3', 0],
    ['Koi Circuit', 0, 11200, '#ff5b3e', 52],
    ['Persimmon', 1, 9500, '#ff5b3e', 52],
    ['Moon Tide', 0, 12300, '#378eff', 55],
    ['Sea Mist', 1, 10600, '#378eff', 55],
    ['Matcha Run', 0, 13600, '#85d640', 58],
    ['Pear Blossom', 1, 11900, '#85d640', 58],
    ['Black Opal', 0, 15100, '#893ace', 62],
    ['Orchid Veil', 1, 13400, '#893ace', 62],
    ['Heatwave', 0, 16800, '#ff801f', 66],
    ['Mango Stripe', 1, 15100, '#ff801f', 66],
    ['Afterglow', 0, 18700, '#ff3f81', 70],
    ['Pink Lemonade', 1, 17000, '#ff3f81', 70],
    ['Sea Dragon', 0, 20800, '#0ec58c', 74],
    ['Emerald Silk', 1, 19100, '#0ec58c', 74],
    ['Deep Orbit', 0, 23100, '#4c56d5', 78],
    ['Starlight', 1, 21400, '#4c56d5', 78],
    ['Red Shift', 0, 25600, '#ce093d', 83],
    ['Phoenix Fire', 1, 23900, '#ce093d', 83],
    ['Icebreaker', 0, 28300, '#77d4ff', 88],
    ['Polar Mist', 1, 26600, '#77d4ff', 88],
    ['Wild Current', 0, 31200, '#28e5da', 94],
    ['Neon Pulse', 1, 29500, '#28e5da', 94],
    ['Daybreak', 0, 34300, '#ffbb27', 100],
    ['Solstice', 1, 32600, '#ffbb27', 100],
    ['Bubblegum Beats', 2, 14500, '#ff82c7', 54, 'phones', '#851576', 2, 12],
    ['Green Flag', 2, 17500, '#0ac89b', 60, 'visor', '#fdff43', 3, 13],
    ['Blueberry Cat', 2, 20000, '#7566ed', 65, 'cat', '#67f4fc', 10, 17],
    ['Solar Frequency', 2, 23500, '#5b2036', 72, 'phones', '#ffc333', 15, 22],
    ['Deep Space', 2, 27500, '#332d94', 80, 'space', '#7bffff', 8, 21],
    ['Rose Mage', 2, 30500, '#bb1c67', 86, 'mage', '#ffe394', 5, 23],
    ['Jade Regent', 2, 33500, '#006958', 92, 'king', '#c1ff76', 6, 25],
    ['Sun Sovereign', 2, 37500, '#ff8507', 100, 'ice', '#fdf77f', 16, 26],
    ['Santa Flurry', 2, null, '#d51c3b', 0, 'santa', '#ffd05b', 17],
    ['Sleigh Ride', 0, null, '#ca1037', 0],
    ['Peppermint', 1, null, '#12966d', 0],
    ['Pulse Pilot', 2, 85, '#fb3658', 0, 'visor', '#75f7ff', 0, 13],
    ['Prism Cat', 2, 95, '#27dbcc', 0, 'cat', '#da7cff', 0, 17],
    ['Solar Voyager', 2, 135, '#ffab18', 0, 'space', '#1b1644', 0, 21],
    ['Circuit Ninja', 2, 145, '#283358', 0, 'ninja', '#34f9ee', 0, 20],
    ['Stardust Mage', 2, 195, '#b947fa', 0, 'mage', '#fce39f', 0, 23],
    ['Glacier Monarch', 2, 215, '#008ae9', 0, 'ice', '#fffbbb', 0, 26],
    ['Ember Regent', 2, 290, '#8e142c', 0, 'king', '#ffbc37', 0, 25],
    ['Eclipse Phantom', 2, 325, '#181437', 0, 'phantom', '#efcc68', 0, 35],
    ['Pulse Line', 0, 70, '#fb3658', 0],
    ['Prism Shard', 0, 80, '#27dbcc', 0],
    ['Solar Ray', 0, 120, '#ffab18', 0],
    ['Circuit Rider', 0, 130, '#283358', 0],
    ['Stardust Drift', 0, 180, '#b947fa', 0],
    ['Glacier Flow', 0, 200, '#008ae9', 0],
    ['Ember Arc', 0, 275, '#8e142c', 0],
    ['Eclipse Edge', 0, 310, '#181437', 0],
    ['Pulse Ribbon', 1, 55, '#fb3658', 0],
    ['Prism Mist', 1, 65, '#27dbcc', 0],
    ['Solar Stripe', 1, 105, '#ffab18', 0],
    ['Circuit Wrap', 1, 115, '#283358', 0],
    ['Stardust Veil', 1, 165, '#b947fa', 0],
    ['Glacier Breeze', 1, 185, '#008ae9', 0],
    ['Ember Tail', 1, 260, '#8e142c', 0],
    ['Eclipse Silk', 1, 295, '#181437', 0],
    ['Holly Lynx', 2, null, '#00805f', 0, 'cat', '#ffcb56', 0, 17],
    ['Snowglobe Sage', 2, null, '#3e41b5', 0, 'mage', '#89fffa', 0, 23],
    ['Nutcracker King', 2, null, '#c61939', 0, 'king', '#ffe084', 0, 25],
    ['Fir & Gold',0,null,'#009567',0], ['Solstice Light',0,null,'#5954d2',0], ['Royal Sleigh',0,null,'#cf1a43',0],
    ['Holly Stripe',1,null,'#00805f',0], ['Starlit Velvet',1,null,'#5344a8',0], ['Gilded Knit',1,null,'#bd1638',0],
    ['Ginger Snap',0,null,'#ba5720',0], ['Polar Bells',0,null,'#00acda',0], ['Berry Fizz',0,null,'#ef3272',0],
    ['Cinnamon Twist',1,null,'#dd692d',0], ['Frost Lace',1,null,'#0089bd',0], ['Sugarplum',1,null,'#e02978',0],
  ];
  // Equipment IDs 112–120 are retired. Do not reuse these IDs.
  const cyber = () => false;
  const diamond = id => Number.isInteger(id) && id >= 73 && id < 97;
  const speed = id => diamond(id) ? 2 + Math.floor(((id-73)%8)/2) : 0;
  const speedKit = (r) =>
    r?.kit?.reduce((v, id, k) => v + (k === 1 && r.hideScarf ? 0 : speed(id)), 0) || 0;
  const rare = (id) => diamond(id) || (!!gear[id] && (gear[id][2] === null || gear[id][4] >= 5));
  return {
    rare, cyber,
    diamond,
    speed,
    speedKit,
    pace,
    tier,
    interval,
    standings,
    init,
    tick,
    base,
    courses,
    hash,
    random,
    clamp,
    SEG,
    section,
    advance,
    bot,
    weapon,
    startState,resumeCircuit,collected,gemCrossings,
    loot,
    desc,
    place,
    compact, wire, unpack,
    gear,
  };
})();
if (typeof module === 'object') module.exports = Core;
