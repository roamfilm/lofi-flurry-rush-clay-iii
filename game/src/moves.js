// Global move IDs are stable across loadouts, the race renderer and the host.
// Within each family: starter, two level gifts, two Drops items, sixteen Diamond items.
var moveBook = (() => {
  const grades = [
    'Common',
    'Common',
    'Rare',
    'Rare',
    'Epic',
    'Rare',
    'Rare',
    'Epic',
    'Epic',
    'Legendary',
    'Legendary',
    'Mythic',
    'Mythic',
  ];
  const rows = [
    // Trails
    ['Powder', '#9ddcff', 'Kick up a light dusting of snow.'],
    ['Blue Hour', '#268eff', 'Two blue ribbons skim the snow.'],
    ['Mint Swirl', '#08d4ae', 'A mint helix wraps around your wake.'],
    ['Peach Fizz', '#ff8653', 'Peach sparks rise from the board.'],
    ['Northern Lights', '#4bd497', 'Curtains of green light ripple behind you.'],
    ['Cherry Bloom', '#fb589b', 'Pink petals swirl on both sides.'],
    ['Solar Flare', '#ff6022', 'Burn a trail of gold and ember.'],
    ['Ghost Tide', '#646bff', 'Dive through a violet double wave.'],
    ['Star Atlas', '#3d67ec', 'Stars follow twin sapphire orbits.'],
    ['Volt Runner', '#ffd21c', 'Electric bolts race along the edges.'],
    ['Koi Stream', '#ef3048', 'Red and white streams weave together.'],
    ['Event Horizon', '#9e37ff', 'A violet vortex with a golden core.'],
    ['Prism Wings', '#0bbaf0', 'Twin fans of shifting light trail each tip.'],
    // Riding poses
    ['Easy Carve', '#9ddcff', 'Stay low and lean into every turn.'],
    ['Wingspan', '#2394ff', 'Stretch both arms out to balance.'],
    ['Snow Scout', '#20c29f', 'Raise one hand and scan the horizon.'],
    ['Low Profile', '#ef8050', 'Crouch forward and tuck both arms back.'],
    ['Hang Loose', '#8965f4', 'Slowly wave with your leading arm.'],
    ['Victory V', '#ff6458', 'Throw both fists into the air.'],
    ['Bow Rider', '#28bac1', 'Turn sideways and reach out like an archer.'],
    ['Off Axis', '#b661ff', 'Drop one shoulder and carve on edge.'],
    ['Sky Surfer', '#627efe', 'Ride a rolling wave with both arms out.'],
    ['Thunder Punch', '#f39418', 'Pump your fist forward on the beat.'],
    ['Snow Angel', '#ffc635', 'Sweep both arms like wings.'],
    ['Disco Drift', '#e354c5', 'Point to the sky and switch sides.'],
    ['Moonwalk', '#6658ed', 'Sway in a slow, floating rhythm.'],
    // Stunts
    ['Flat 360', '#9ddcff', 'Spin once around the vertical axis.'],
    ['Reverse 360', '#1988ff', 'Twist into a counterspin.'],
    ['Front Flip', '#16bc94', 'Tuck into a forward somersault.'],
    ['Back Flip', '#e88a3c', 'Lean back and loop over the board.'],
    ['Sidewinder', '#8464f5', 'Roll sideways with outstretched arms.'],
    ['Nose Dive', '#ff663d', 'Pitch forward and tweak the nose.'],
    ['Switchblade', '#3198fa', 'Spin flat with a sharp edge kick.'],
    ['Barrel Roll', '#8947ec', 'Roll left with a slow twist at the peak.'],
    ['Helicopter', '#f244ac', 'Spread out for a double flat spin.'],
    ['Golden Cork', '#ffa910', 'Combine a back flip and a full spin.'],
    ['Fire Twister', '#f75121', 'Throw a forward somersault with a twist.'],
    ['Black Comet', '#9364fb', 'Roll through a twisting violet orbit.'],
    ['Supernova', '#da359e', 'Cross two axes in a starburst.'],
    // Wipeouts
    ['Powder Slide', '#9ddcff', 'Skid sideways and slide to a stop in the snow.'],
    ['Snow Plow', '#148af1', 'Pitch forward into the snow.'],
    ['Oops!', '#23a78d', 'Spin around and throw your hands up.'],
    ['Head Rush', '#eb7143', 'Kick the board up in a reverse skid.'],
    ['Spin Out', '#9069f2', 'Spin into a deep crouch and tip over.'],
    ['Petal Fall', '#f8619c', 'Tip gently into a shower of petals.'],
    ['Dizzy Yeti', '#5a97f7', 'Turn in circles and see stars.'],
    ['Tumbleweed', '#936af3', 'Cartwheel into a puff of purple dust.'],
    ['Ice Breaker', '#00c8e3', 'Hop and crash down in a shower of ice.'],
    ['Meteor Drop', '#f45532', 'Fall out of a fiery forward flip.'],
    ['Thunderstruck', '#e9b414', 'Jolt backward in a burst of sparks.'],
    ['Zero Gravity', '#8648e1', 'Float back, then drop into a violet ring.'],
    ['Nova Collapse', '#fe448e', 'Spiral through a burst of starlight.'],
    // Finish moves
    ['High Five', '#9ddcff', 'Turn and wave at the finish.'],
    ['Hands Up', '#208df9', 'Finish with a two-arm salute.'],
    ['Take a Bow', '#2eb58b', 'Bow to the crowd at the line.'],
    ['Happy Hop', '#f47a46', 'Hop twice with a fist in the air.'],
    ['Twirl', '#8764eb', 'Finish a full twirl and wave.'],
    ['Pink Parade', '#f554a7', 'Dance through a shower of confetti.'],
    ['Air Guitar', '#3386ee', 'Lean back and play a victory riff.'],
    ['Butterfly', '#9765f8', 'Cartwheel into a wide flourish.'],
    ['Rocket Jump', '#e65336', 'Launch high and punch the sky.'],
    ['Gold Rush', '#fba51e', 'Spin into a shower of gold.'],
    ['Crown Me', '#eab122', 'Bow once and raise a golden crown.'],
    ['Lunar Salute', '#7250ed', 'Back flip into a moonlit salute.'],
    ['Star Champion', '#dd4bd1', 'Twist through the air and pose under stars.'],
  ];
  // Appending preserves the numeric keys stored by the original game, including past races.
  const editions = [
    [
      ['Sea Glass', '#09bfbb', 'Green ripples break into shards of sea glass.'],
      ['Fireflies', '#a4ca21', 'Twin streams of yellow lights wink in the wind.'],
      ['Peppermint', '#db174a', 'Candy stripes twist together like sugar rope.'],
      ['Silk Current', '#af52d8', 'Wide violet streamers roll outward as you carve.'],
      ['Afterburn', '#f64b20', 'Two blue jets leave a wake of orange embers.'],
      ['Sun Chaser', '#ff9c0b', 'Layers of molten gold flare on each turn.'],
      ['Moon Jelly', '#514fe4', 'Ghostly blue tendrils drift on the night air.'],
      ['Glacier Nova', '#0b8bf7', 'A fan of polar light opens when you turn.'],
    ],
    [
      ['First Tracks', '#0fb5ad', 'Keep one hand low and trace a line in the snow.'],
      ['Thunder Clap', '#f5970f', 'Meet your palms over your head on every fourth beat.'],
      ['Bass Drop', '#5776f8', 'Hit a deep squat and rock from edge to edge.'],
      ['Windmill', '#1dbf93', 'Make wide, looping sweeps with alternating arms.'],
      ['Sky Writer', '#c059ec', 'Paint a slow circle in the sky with one hand.'],
      ['Twin Guard', '#ed4448', 'Throw a pair of quick punches from a low guard.'],
      ['Sun Crane', '#f49e04', 'Fold your arms like wings and rise into a glide.'],
      ['Gravity Wave', '#7953db', 'Flow from a deep cut into a rolling shoulder wave.'],
    ],
    [
      ['Tail Whip', '#08b9ad', 'Snap the tail out and pull it back under you.'],
      ['Crosswind', '#ec6a39', 'Roll to the right with a windward twist.'],
      ['Inverted V', '#1b80ff', 'Throw both hands up in an inverted half-spin.'],
      ['Snow Dial', '#df5894', 'Roll through a double cartwheel with a short tuck.'],
      ['Ember Orbit', '#f84b22', 'Lift off into a forward double somersault.'],
      ['King Tide', '#0784de', 'Kick out of a backflip into a flat spin.'],
      ['Pink Cyclone', '#eb308f', 'Turn through two axes with a late counterspin.'],
      ['Polar Axis', '#683ed1', 'Carve a corkscrew through two rising blue rings.'],
    ],
    [
      ['Snow Pillow', '#2491f9', 'Lean back and flop into a puff of powder.'],
      ['Cart Crash', '#06bdba', 'Throw a crooked cartwheel and hit the hill sideways.'],
      ['Pinwheel', '#e45ba0', 'Spin twice before toppling into the snow.'],
      ['Face Plant', '#f59119', 'Get one last hop before a face-first landing.'],
      ['Cinder Roll', '#e84220', 'Tuck into a tumbling roll with a burst of sparks.'],
      ['Ice Quake', '#129ede', 'Buck upward and send two icy ripples across the snow.'],
      ['Lost Orbit', '#7f47df', 'Drift upside down and fall through a violet halo.'],
      ['Star Crash', '#de3182', 'Fall through a spiraling shower of pink stars.'],
    ],
    [
      ['Victory Lap', '#12ad96', 'Spin into a sweeping salute with one hand.'],
      ['The Shuffle', '#6279e8', 'Roll your shoulders and bounce to the beat.'],
      ['Snow Drum', '#e07a11', 'Play a quick drum solo with both hands.'],
      ['Moon Leap', '#7044e0', 'Leap into a slow side roll and touch down low.'],
      ['Sun King', '#f99f05', 'Catch a radiant golden sun between your hands.'],
      ['Ice Phoenix', '#0c9dd7', 'Spring into a double twist with frozen wings.'],
      ['Star Catch', '#e745b2', 'Grab a falling star and hold it over your head.'],
      ['Aurora King', '#5c44dc', 'Spin through a halo and rise under an ice crown.'],
    ],
  ];
  const catalog = rows.map(([name, color, description], i) => ({
    name,color,description,rarity:grades[i%13],group:Math.floor(i/13),slot:i%13
  }));
  editions.forEach((groupRows,group)=>groupRows.forEach(([name,color,description], j)=>{
    catalog.push({name,color,description,group,slot:13+j,rarity:['Rare','Epic','Legendary','Mythic'][Math.floor(j/2)]});
  }));
  [['Sleigh Lights','#ed3352','Red ribbons and snowflakes follow the full deck.'],['Snow Angel','#59d7ff','Trace angel wings in the falling snow.'],['Peppermint Twist','#ec3055','A tucked spin with a striped flourish.'],['Snowball Roll','#bdeeff','Tumble into a soft snowdrift.'],['Polar Parade','#1ad19c','Raise both hands under the northern lights.']].forEach(([name,color,description],group)=>catalog.push({group,name,color,description,slot:[18,16,19,15,20][group],rarity:'Christmas',winter:true}));
  return catalog;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = moveBook;

// Keep the pose independent of score and collision state. Angles are in radians.
// Positions are in the original model's local units (the race actor supplies scale).
var playMove = (() => {
  const { sin, cos, abs, PI, max, min } = Math,
    tau = PI * 2;
  const sat = (v) => max(0, min(1, v));
  function ease(x) {
    x = sat(x);
    return x * x * (3 - 2 * x);
  }
  const between = (x, a, b) => ease((x - a) / (b - a));
  const blend = (a, b, k) => a + (b - a) * k;

  // Arm elevations use positive values on both sides. Negative reach goes forward.
  function stance(p, i, t) {
    const f = sin(3 * t),
      g = cos(2 * t),
      s = sin(4.3 * t);
    switch (i) {
      case 1:
        p.raise = [1.38 + 0.12 * f, 1.39 - 0.12 * f];
        p.reach = [-0.2, -0.15];
        p.tilt = 0.09 * f;
        break;
      case 2:
        p.raise = [0.37, 2.41 + 0.14 * f];
        p.sweep = [0, -0.55];
        p.twist = 0.28 * g;
        p.bend = -0.14;
        p.q = 0.57;
        break;
      case 3:
        p.reach = [0.52, 0.49];
        p.raise = [0.23, 0.21];
        p.q = 1.19 + 0.06 * s;
        p.bend = 0.33;
        p.nod = -0.27;
        break;
      case 4:
        p.raise = [1.1, 2.32 + 0.43 * s];
        p.tilt = -0.13;
        p.twist = 0.23;
        p.q = 0.59;
        break;
      case 5:
        p.raise = [2.55 + 0.11 * f, 2.55 - 0.11 * f];
        p.bend = -0.13;
        p.q = 0.48 + 0.14 * f;
        break;
      case 6:
        p.raise = [0.42, 1.47];
        p.reach = [-1.08, -0.19];
        p.sweep = [0.47, -0.45];
        p.twist = 0.56;
        p.bend = -0.14;
        break;
      case 7:
        p.raise = [0.28, 1.82 + 0.23 * g];
        p.tilt = -0.37;
        p.q = 1.04;
        p.twist = -0.36;
        p.bend = 0.09;
        break;
      case 8:
        p.raise = [1.41 + 0.49 * f, 1.41 - 0.49 * f];
        p.tilt = 0.22 * f;
        p.twist = 0.4 * g;
        p.q = 0.75 + 0.24 * g;
        break;
      case 9:
        p.raise = [0.62, 0.19];
        p.reach = [0.12, -1.41 - 0.33 * s];
        p.twist = -0.42 - 0.24 * s;
        p.q = 0.63 - 0.18 * s;
        break;
      case 10:
        p.raise = [1.72 + 0.89 * f, 1.72 + 0.89 * f];
        p.bend = -0.14 + 0.09 * g;
        p.q = 0.73 - 0.22 * f;
        break;
      case 11: {
        const swing = Math.tanh(f * 2.2);
        p.raise = [1.58 + swing, 1.58 - swing];
        p.tilt = -0.16 * swing;
        p.twist = 0.21 * g;
        p.q = 0.48 + 0.24 * g * g;
        break;
      }
      case 12: {
        const m = sin(t * 2.73),
          n = cos(t * 2.73);
        p.raise = [0.82 + 0.46 * m, 0.82 - 0.46 * m];
        p.sweep = [0.25 * m, 0.25 * m];
        p.reach = [-1.11 * n, 1.11 * n];
        p.q = 0.65 + 0.29 * m * m;
        p.bend = -0.21;
        p.tilt = 0.28 * n;
        p.nod = 0.13 * m;
        break;
      }
      case 13: {
        const edge = .5 + .5 * sin(2.45*t);
        p.raise = [.25, 1.53 + .34 * edge];
        p.reach = [-.22, .32];
        p.tilt = -.42 - .2*edge;
        p.bend = .22;
        p.nod = -.15;
        p.q = .95 + .34*edge;
        p.twist = .21;
        break;
      }
      case 14: {
        const clap = between(cos(3.1*t), -.92,.85);
        p.raise = [1.35+1.72*clap,1.35+1.72*clap];
        p.reach = [.28+.03*clap,.28+.03*clap];
        p.sweep = [-.09, .09];
        p.q = .81-.52*clap;
        p.bend = -.17;
        p.nod = -.08;
        p.shrug = .17*clap;
        break;
      }
      case 15: {
        const beat = sin(2.9*t);
        p.raise = [1.25+.47*beat,1.25-.47*beat];
        p.reach = [-1.12, -1.08];
        p.tilt = .39*beat;
        p.twist = .5 * cos(2.9*t);
        p.q = .55 + .72*beat*beat;
        p.nod = -.21;
        break;
      }
      case 16:
        p.raise=[1.19,1.19];
        p.twist=.21*f;
        p.q=.64+.18*g;
        break;
      case 17: {
        const cycle=t*2.4;
        p.raise = [1.42 + .32 * f,2.55+.57*cos(cycle)];
        p.reach = [.29,-.79*sin(cycle)];
        p.tilt=.22*sin(cycle);
        p.twist=-.41*cos(cycle);
        p.bend=-.2;
        p.nod=-.19;
        break;
      }
      case 18: {
        const jab = Math.pow(max(0,cos(t*3.9)),4),cross=Math.pow(max(0,cos(t*3.9-1.53)),4);
        p.raise=[.21+.42*cross,.21+.48*jab];
        p.reach=[-.89-.64*jab,-.78-.83*cross];
        p.sweep=[-.52*jab,.48*cross];
        p.tilt=.18*(cross-jab);
        p.twist=.5*(cross-jab);
        p.q=.95+.22*sin(t*7.8);
        p.nod=.04;
        break;
      }
      case 19: {
        const fold = ease(.5+.5*sin(t*2.47));
        p.raise=[.73+1.31*fold,.73+1.31*fold];
        p.sweep=[.46*(1-fold),-.46*(1-fold)];
        p.reach=[-.99*(1-fold),-.99*(1-fold)];
        p.tilt=.14*f;
        p.bend=.21-.37*fold;
        p.nod=-.2+.24*fold;
        p.q=1.19-.94*fold;
        break;
      }
      case 20:{
        const glide=t*2.83;
        p.raise=[1.63+.88*sin(glide),1.63+.88*sin(glide+2.19)];
        p.reach=[-.73*cos(glide),-.73*cos(glide+2.19)];
        p.tilt=.47*cos(glide+.75);
        p.twist=.51*sin(glide+.75);
        p.q=.74+.41*cos(2*glide);
        p.nod=-.12*f;
        break;
      }
    }
  }
  // Secondary arcs are sampled from the same clock as the main pose, including
  // on replays. Lead with the shoulder, bend at the elbow, then follow through
  // at the wrist. The bend plane rotates from forward to up as an arm opens.
  function articulate(p,id,t,lean,air,quiet) {
    const wave=sin(t*3), lag=sin(t*3-.58), breathe=sin(t*2.36), sway=sin(t*1.52);
    p.quiet=quiet;
    p.elbow=[.53,.68];
    p.plane=[.44,.49];
    p.roll=[.14,-.09];
    p.flick=[0,0];
    p.curl=[0,0];
    p.shift=0;
    if(quiet)return;
    p.shift=.11*sway-.14*p.tilt;
    p.nod+=.024*sin(t*2.36-.36);
    switch(id){
      case 0: // Easy Carve
        p.shift=.34*sway;
        p.tilt+=.058*sin(t*1.52-.42);
        p.twist+=.112*cos(t*1.52);
        p.raise[0]+=.14*cos(t*1.52-.21);
        p.raise[1]-=.11*sway;
        p.elbow=[.64+.18*sway,.77-.19*sway];
        p.plane=[.13,.32];
        break;
      case 1: // Wingspan
        p.elbow=[.29+.14*lag,.27-.13*lag];
        p.curl=[-.18*lag,.18*lag];
        p.roll=[.59,.53];
        break;
      case 2: // Snow Scout
        p.elbow=[.53,1.08+.13*lag];
        p.plane=[.36,1.22];
        p.raise[1]=2.13+.064*wave;
        p.roll[1]=.64;
        p.curl[1]=.25*lag;
        break;
      case 3: // Low Profile
        p.elbow=[.56,.49];p.plane=[-.19,-.12];
        p.roll=[.62,.57];p.twist+=.09*sway;
        break;
      case 4: { // Hang Loose
        const beat=sin(t*4.3);
        p.raise=[.92+.16*sway,1.69+.18*beat];
        p.elbow=[.43,.94+.33*sin(t*4.3-.62)];
        p.plane=[.47,1.23];p.roll[1]=.82;
        p.curl[1]=.38*sin(t*4.3-1.1);
        p.flick[1]=.2*cos(t*4.3);
        break;
      }
      case 5: // Victory V
        p.elbow=[.42-.19*lag,.42+.19*lag];
        p.plane=[1.08,1.08];p.roll=[.45,.45];
        break;
      case 6: // Bow Rider
        p.elbow=[1.47+.17*sway,.21];
        p.plane=[-.68,.14];p.roll=[.65,.07];
        p.reach[0]=-.84;p.sweep[0]=-.46;
        break;
      case 7:
      case 13: // Edge carve
        p.elbow=[.31,.84+.21*lag];
        p.plane=[.34,.91];p.shift+=.19*cos(t*2.45);
        p.curl[0]=.24;p.roll[0]=.78;
        break;
      case 8:
      case 20: { // Sky Surfer and Gravity Wave
        const a=id===8?t*3:t*2.83;
        p.elbow=[.54+.31*sin(a-.76),.54+.31*sin(a+2.38)];
        p.plane=[.87,.87];
        p.curl=[.28*sin(a-1.24),-.28*sin(a-1.24)];
        p.roll=[.54+.34*cos(a),.54-.34*cos(a)];
        p.shift=.52*sin(a-.41);
        break;
      }
      case 9: { // Thunder Punch, extend after the torso starts its turn
        const hit=between(sin(t*4.3-.21),-.66,.97);
        p.elbow=[.93,1.56-1.38*hit];
        p.plane=[.23,-.14];
        p.reach[1]=-.68-1.06*hit;p.roll[1]=.58*hit;
        p.shift=-.32*hit;
        break;
      }
      case 10:
        p.elbow=[.56-.34*lag,.56-.34*lag];
        p.plane=[1.04,1.04];p.roll=[.62,.62];
        break;
      case 11:
        p.elbow=[.86-.6*lag,.86+.6*lag];
        p.plane=[.93,.93];p.shift=-.39*wave;
        break;
      case 12:
        p.elbow=[.75-.32*cos(t*2.73-.59),.75+.32*cos(t*2.73-.59)];
        p.plane=[.08,.08];p.shift=.47*sin(t*2.73);
        break;
      case 14: { // Thunder Clap, draw an arc with both palms
        const clap=between(cos(3.1*t),-.87,.86);
        p.elbow=[.5+.04*clap,.5+.04*clap];
        p.plane=[1.52,1.52];p.roll=[.41,.41];
        p.curl=[-.16*clap,-.16*clap];p.shift=0;
        break;
      }
      case 15:
        p.elbow=[.86-.54*lag,.86+.54*lag];p.plane=[.79,.79];
        p.flick=[-.18*wave,.18*wave];p.shift=-.54*wave;
        break;
      case 16: { // Windmill, alternate rather than winding the shoulder through 360 degrees
        const a=t*3.2;
        p.reach=[-.91*cos(a),.91*cos(a)];
        p.raise=[1.19+.96*sin(a),1.19-.96*sin(a)];
        p.elbow=[.65-.43*sin(a-.49),.65+.43*sin(a-.49)];
        p.plane=[.81,.81];p.tilt=.19*cos(a);
        break;
      }
      case 17:
        p.elbow=[.49,.56+.24*sin(t*2.4-.7)];
        p.plane=[.47,.81];p.curl[1]=.26*sin(t*2.4-1);
        break;
      case 18: { // Twin Guard, pull the other hand back during each jab
        const a=t*3.9-.28;
        const jab=max(0,cos(a))**4, cross=max(0,cos(a-1.53))**4;
        p.elbow=[1.76-1.59*jab,1.76-1.59*cross];
        p.plane=[-.38,-.38];p.roll=[.25+.54*jab,.25+.54*cross];
        p.sweep=[.14*jab,-.14*cross];p.shift=.34*(jab-cross);
        break;
      }
      case 19: {
        const fold=ease(.5+.5*sin(t*2.47-.36));
        p.elbow=[1.55-1.31*fold,1.55-1.31*fold];
        p.plane=[fold-.43,fold-.43];p.roll=[.5,.5];
        break;
      }
    }
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      const delay=sin(2.36*t-.43+side*.81);
      p.elbow[i]=max(.1,p.elbow[i]+.06*delay+.11*air-.13*side*lean);
      p.flick[i]+=.087*sin(t*2.36-.82+side*.81)+side*.15*lean;
      p.raise[i]+=(id===14?.012:.051)*delay+.12*side*lean;
      p.roll[i]+=.09*breathe;
    }
  }
  function gesture(p,k,elbow,plane,flick=0) {
    for(let i=0;i<2;i++) {
      p.elbow[i]=blend(p.elbow[i],elbow[i],k);
      p.plane[i]=blend(p.plane[i],plane[i],k);
      p.flick[i]=blend(p.flick[i],(i?1:-1)*flick,k);
      p.roll[i]=blend(p.roll[i],.28,k);
      p.curl[i]*=1-k;
    }
    p.shift*=1-k;
  }
  function apply(p, k, arms, q, tilt = 0, bend = 0, twist = 0, reach = [-0.18, -0.18], nod = 0) {
    for (let i = 0; i < 2; i++) {
      p.raise[i] = blend(p.raise[i], arms[i], k);
      p.reach[i] = blend(p.reach[i], reach[i], k);
      p.sweep[i] *= 1 - k;
    }
    p.shrug=(p.shrug||0)*(1-k);
    for (let [name, v] of Object.entries({ q, tilt, bend, twist, nod }))
      p[name] = blend(p[name], v, k);
  }
  function trick(p, r, i, u) {
    const k = ease(sin(u * PI)),
      phase = tau * u - .86*sin(tau * u),
      twist = sin(tau * u)*sin(PI*u);
    let arms = [0.49, 1.55],
      bend = 0.07,
      tuck = 0.95;
    if(i>=21&&i<=23){
      const arc=sin(PI*u),lock=between(u,.12,.32)*(1-between(u,.61,.84)),land=sin(PI*between(u,.76,1));
      const sweep=between(u,.09,.57),release=between(u,.47,.94),cross=sin(PI*sweep);
      if(i===21){
        r.y+=tau*(sweep+release);r.x+=.63*twist;r.z+=.74*arc*sin(tau*u+.35);
        arms=[.34+1.98*release,2.26-1.91*sweep];tuck=.72+.39*lock;bend=.24*lock;
      }else if(i===22){
        r.z-=.67*arc;r.x+=tau*between(u,.11,.88);r.y-=tau*between(u,.28,.92);
        arms=[.19+1.38*release,2.35-.77*cross];tuck=.81+.51*lock;bend=.47*lock;
      }else{
        r.z-=phase;r.x+=.82*arc;r.y+=tau*(between(u,0,.63)-between(u,.4,1));
        arms=[1.68-1.08*cross,1.68+1.06*cross];tuck=.72+.34*cross;bend=-.19*arc;
      }
      apply(p,k,arms,tuck+.27*land,twist*.21,bend+.12*land,twist*.51,[-.51*lock,.38*lock],-.14*lock);
      gesture(p,k,[.26+.85*cross,.38+.81*lock],[.36,.77],.4*twist);
      return;
    }
    switch (i) {
      case 0:
        r.y += phase;
        r.z += 0.25 * twist;
        break;
      case 1:
        r.y -= phase;
        r.z -= 0.38 * twist;
        arms = [1.67, 0.51];
        break;
      case 2:
        r.x += phase;
        bend = 0.31;
        tuck = 1.17;
        arms = [0.32, 0.32];
        break;
      case 3:
        r.x -= phase;
        bend = -0.26;
        arms = [2.26, 2.26];
        break;
      case 4:
        r.z += phase;
        arms = [1.59, 1.59];
        r.x += 0.25 * twist;
        break;
      case 5:
        r.x += phase;
        r.z += 0.89 * k;
        r.y -= 1.04 * twist;
        arms = [0.21, 2.11];
        break;
      case 6:
        r.y -= phase;
        r.z -= 1.38 * k;
        r.x += 0.66 * twist;
        arms = [2.13, 0.22];
        break;
      case 7:
        r.z -= phase;
        r.y += 1.79 * k;
        r.x += 0.24 * k;
        arms = [1.72, 1.84];
        break;
      case 8:
        r.y += 2 * phase;
        r.z += 0.31 * twist;
        arms = [1.61, 1.61];
        tuck = 0.39;
        break;
      case 9:
        r.x -= phase;
        r.y += phase;
        r.z += 0.52 * k;
        arms = [1.89, 0.22];
        break;
      case 10:
        r.x += phase;
        r.y -= phase;
        r.z -= 0.85 * k;
        tuck = 1.2;
        arms = [0.24, 0.49];
        break;
      case 11:
        r.z += phase;
        r.y += phase;
        r.x -= 0.77 * k;
        arms = [0.34, 2.27];
        break;
      case 12:
        r.z -= phase;
        r.x += phase;
        r.y += phase + 0.68 * twist;
        arms = [2.34, 2.34];
        bend = -0.22;
        break;
      case 13:
        r.y += phase + .99*twist;
        r.x -= .49*k;
        r.z += 1.19*twist;
        arms=[.29,1.93];
        tuck=1.21;
        break;
      case 14:
        r.z -= phase;
        r.y -= 2.62*k;
        r.x += .4*twist;
        arms=[1.81,.52];
        break;
      case 15:
        r.x += phase;
        r.y += PI*k;
        r.z += .4*twist;
        arms=[2.62,2.62];
        tuck=.29;
        break;
      case 16:
        r.z += 2*phase;
        r.x += .67*k;
        r.y -= .55*twist;
        arms=[.39,.35];
        tuck=1.22;
        break;
      case 17:
        r.x += 2*phase;
        r.z += .25*twist;
        arms=[.29,.39];
        tuck=1.28;
        bend=.42;
        break;
      case 18:
        r.x -= tau*between(u,0,.66);
        r.y += tau*between(u,.39,1);
        r.z += .48*k;
        arms=[.47,2.55];
        break;
      case 19:
        r.z += phase;
        r.y += tau*between(u,0,.7) - tau*between(u,.57,1);
        r.x -= .4*twist;
        arms=[1.99,.69];
        break;
      case 20:
        r.x -= phase;
        r.z += 2*phase;
        r.y -= phase;
        arms=[1.61,1.61];
        bend=-.19;
        tuck=.54;
        break;
    }
    apply(p, k, arms, tuck, twist * 0.12, bend, 0.31 * twist);
    // The hands trail the rotation. Pull in during the tuck and open up
    // before the base of the board comes back down.
    const load=between(u,.02,.25)*(1-between(u,.63,.91)),
      landing=sin(PI*between(u,.76,1));
    const tight=tuck>.98;
    const fold=tight ? 1.09:.51;
    gesture(p,ease(k),[fold+.2*twist,fold-.2*twist],
      tight?[.08,.12]:[.72,.72],.24*sin(tau*u-.42));
    p.q+=.16*landing;
    p.bend+=.12*landing;
    p.twist+=.21*load*sin(tau*u+.7);
    for(let j=0;j<2;j++){
      p.raise[j]+=.24*landing;
      p.reach[j]-=tight?.44*load:0;
    }
  }
  function ending(p, r, i, u, lost, reduce) {
    const entry = between(u, 0, 0.24),
      land = between(u, 0.12, 0.74),
      hit = between(u, 0.43, 0.78),
      pulse = sin(PI * land),
      swing = sin(PI * hit),
      cycle = sin(PI * 2 * land),
      wave = sin(u * PI * 5);
    let arms = [0.61, 2.48 + 0.33 * wave],
      tilt = -0.09,
      bend = -0.12,
      q = 0.4,
      turn = 0,
      reach = [-0.12, -0.12],
      nod = 0;
    if (lost) {
      // Stagger, lose balance, settle. The board remains attached through each tumble.
      arms = [1.39 - 0.99 * hit, 1.26 - 0.89 * hit];
      bend = 0.29;
      q = 1.22;
      tilt = -0.28;
      switch (i) {
        case 0:
          turn = -0.86 * pulse;
          tilt = -0.34 - 0.23 * swing;
          r.z -= 0.43 * swing;
          break;
        case 1:
          bend = 0.6 + 0.24 * swing;
          r.x += 0.53 * pulse;
          arms = [0.16, 0.23];
          reach = [-1.21, -1.21];
          break;
        case 2:
          arms = [2.46, 2.43];
          bend = -0.42;
          nod = 0.29;
          tilt = 0.24 * wave;
          turn = 0.71 * cycle;
          break;
        case 3:
          r.x -= 0.85 * pulse;
          turn = -1.23 * pulse;
          tilt = 0.31;
          bend = -0.49;
          arms = [0.66, 1.17];
          break;
        case 4:
          turn = -tau * land;
          r.z -= 0.41 * swing;
          arms = [0.34, 0.48];
          break;
        case 5:
          turn = 0.39 * pulse;
          tilt = 0.55;
          arms = [2.43 - 0.53 * hit, 0.18];
          r.z += 0.38 * hit;
          break;
        case 6:
          turn = tau * land;
          tilt = 0.48 * wave;
          arms = [1.49, 0.86];
          nod = 0.18 * wave;
          q = 0.91;
          break;
        case 7:
          r.z -= tau * land;
          r.lift = 0.72 * pulse;
          tilt = 0.03;
          arms = [1.1, 0.72];
          break;
        case 8:
          r.lift = 1.07 * pulse;
          r.x += 0.4 * cycle;
          bend = 0.53;
          arms = [2.21 - 2 * hit, 2.21 - 2 * hit];
          break;
        case 9:
          r.x += tau * land;
          r.lift = 0.87 * pulse;
          arms = [0.21, 0.23];
          tilt = 0.27;
          break;
        case 10:
          r.x -= 0.68 * pulse;
          r.z += 0.23 * sin(35 * u) * pulse;
          arms = [2.53 - 1.37 * hit, 2.27 - 1.06 * hit];
          bend = -0.4;
          nod = 0.21;
          break;
        case 11:
          r.x -= 1.36 * pulse;
          r.lift = 1.02 * pulse;
          turn = 0.62 * cycle;
          arms = [1.64, 1.64];
          bend = -0.32;
          break;
        case 12:
          turn = -tau * land;
          r.z += tau * land;
          r.lift = 0.95 * pulse;
          arms = [2.12 - 1.83 * hit, 0.32];
          break;
        case 13:
          r.x -= .54 * pulse;
          r.lift = .26 * pulse;
          turn = .46*cycle;
          arms = [2.31,2.29];
          break;
        case 14:
          r.z += tau * land;
          turn = -.58 * pulse;
          r.lift = 1.15*pulse;
          arms = [1.18,.26];
          break;
        case 15:
          turn = -2*tau*land;
          arms=[1.59,1.59];
          tilt=.34*cycle;
          break;
        case 16:
          r.lift = .84 * pulse;
          r.x += .6 * pulse;
          arms=[.5,.47];
          reach=[-1.36,-1.31];
          break;
        case 17:
          r.x+=tau*land;
          turn=-PI*.62*cycle;
          r.lift=1.05*pulse;
          arms=[.23,.21];
          q=1.27;
          break;
        case 18:
          r.lift=1.18*pulse*pulse;
          r.x-=.45*cycle;
          r.z-=.51*pulse;
          arms=[2.55,2.11];
          break;
        case 19:
          r.x-=tau*land;
          r.lift=1.35*pulse;
          turn=tau*land;
          arms=[1.55,1.65];
          break;
        case 20:
          turn=-tau*land;
          r.lift=1.23*pulse;
          r.z=-tau*land;
          arms=[.21,2.2];
          break;
      }
    } else {
      switch (i) {
        case 0:
          break;
        case 1:
          arms = [2.54, 2.54];
          q = 0.23 + 0.16 * wave;
          break;
        case 2:
          bend = 0.98 * swing;
          nod = 0.26 * swing;
          tilt = 0;
          arms = [0.2, 0.24];
          reach = [-0.69, 0.32];
          break;
        case 3:
          r.lift = 0.66 * cycle * cycle;
          arms = [2.55, 0.47];
          tilt = 0.19 * cycle;
          break;
        case 4:
          turn = tau * land;
          r.lift = 0.41 * pulse;
          arms = [1.48 - 0.72 * hit, 1.49 + 0.93 * hit + 0.26 * wave];
          break;
        case 5:
          tilt = 0.25 * wave;
          arms = [1.48 + 0.78 * wave, 1.48 - 0.78 * wave];
          q = 0.37 + 0.33 * wave * wave;
          break;
        case 6:
          tilt = 0.22 + 0.18 * wave;
          bend = -0.39;
          q = 0.74;
          arms = [1.06, 0.19];
          reach = [-0.87, -1.04 + 0.51 * wave];
          nod = 0.22 * wave;
          break;
        case 7:
          r.z += tau * land;
          r.lift = 0.87 * pulse;
          tilt = 0;
          arms = [1.82, 1.82];
          break;
        case 8:
          r.lift = 1.13 * pulse;
          q = 0.24 + 0.63 * swing;
          arms = [0.43, 2.72];
          tilt = -0.22;
          break;
        case 9:
          turn = -tau * land;
          r.lift = 0.84 * pulse;
          arms = [2.25, 2.25];
          r.z += 0.42 * cycle;
          break;
        case 10:
          tilt = 0;
          bend = 0.63 * pulse - 0.12;
          arms = [0.19 + 2.26 * hit, 0.19 + 2.26 * hit];
          break;
        case 11:
          r.x -= tau * land;
          r.lift = 0.9 * pulse;
          arms = [2.57, 0.53];
          tilt = 0.12;
          break;
        case 12:
          r.z -= tau * land;
          turn = tau * land;
          r.lift = 1.02 * pulse;
          arms = [2.52, 1.35];
          tilt = 0.17;
          break;
        case 13:
          turn=tau*land;
          arms=[1.17,1.15+1.59*hit];
          tilt=-.24*cycle;
          break;
        case 14:
          tilt=.31*wave;
          q=.75+.36*cos(PI*10*u);
          arms=[1.09+.71*wave,1.09-.71*wave];
          reach=[-.68,.51];
          nod=-.09*wave;
          break;
        case 15:
          q=.54+.21*wave*wave;
          arms=[.28,.28];
          reach=[-.9-.68*wave,-.9+.68*wave];
          tilt=.13*wave;
          nod=.18*wave*wave;
          break;
        case 16:
          r.z-=tau*land;
          r.lift=1.21*pulse;
          q=.58+.72*swing;
          arms=[1.21,2.09];
          break;
        case 17:
          arms=[1.36+1.38*hit,1.36+1.38*hit];
          nod=-.31*hit;
          tilt=0;
          bend=-.11;
          q=1.22-.94*hit;
          break;
        case 18:
          turn=2*tau*land;
          r.lift=1.04*pulse;
          q=.97-.55*hit;
          arms=[.34+1.44*hit,.34+1.44*hit];
          break;
        case 19:
          r.lift=.79*pulse;
          arms=[1.12,1.45+1.49*hit];
          tilt=.21*cycle;
          nod=-.28;
          break;
        case 20:
          turn=-tau*land;
          r.x-=tau*land;
          r.lift=.95*pulse;
          tilt=.04;
          arms=[2.55,2.55];
          q=.81-.49*hit;
          break;
      }
    }
    r.y += PI * between(u, 0.035, 0.63) + (reduce ? 0 : turn);
    if (reduce) {
      r.z = 0;
      r.x = 0;
      r.lift = 0;
    }
    apply(p, entry, arms, q, tilt, bend, 0, reach, nod);
    // Give each finish a separate hand accent, then settle after touchdown.
    const beat=sin(u*5*PI-.53);
    if(lost) {
      const rest=between(u,.53,.79);
      gesture(p,entry,[.89-.54*rest,.63-.37*rest],[.49,.63],.33*cycle);
      p.settle=rest;
    } else {
      const accent=reduce?0:beat;
      const left=.51+.19*accent, right=.51-.19*accent;
      if(i===0 || i===4 || i===13){
        gesture(p,entry,[.55,.82+.31*accent],[.64,1.19],.12*accent);
        p.raise[1]-=.35*entry;
        p.curl[1]=.36*entry*accent;
      } else if(i===6 || i===15){
        gesture(p,entry,[1.19+.55*accent,1.19-.55*accent],[-.17,.09],.35*accent);
        p.roll[0]=.64*entry;
      } else if(i===2 || i===10){
        gesture(p,entry,[1.09-.7*hit,.65-.31*hit],[-.29+.99*hit,.56],.17*accent);
      } else if(i===14){
        gesture(p,entry,[1+.56*accent,1-.56*accent],[.84,.72],.27*accent);
      } else {
        gesture(p,entry,[left,right],[.82,.82],.16*accent);
      }
      if(!reduce) {
        const spring=sin(PI*between(u,.67,.91));
        p.q+=.27*spring;
        p.nod+=.08*spring;
      }
    }
    if (lost) {
      // Ground the rider across the slope. Spins resolve into a fall with a short snow rebound.
      const forward = [1,4,5,7,8,9,12,14,16,17,20].includes(i);
      const dir=forward?1:-1, side=(i%3===1?-1:1);
      const fall=between(u,.39,.765),settle=between(u,.54,.79);
      const angle=dir*(PI*.5-(forward?.047:.029));
      r.y+=side*(1.02+.105*(i%4))*fall;
      r.x+=angle*fall;
      const roll=reduce?0:i===7||i===20?-tau:i===12||i===14?tau:0;
      r.z=blend(r.z,roll,settle);
      r.lift+=.13*sin(PI*between(u,.761,.91));
      r.ground=settle;
      const low=i%3===0?.71:1.09;
      apply(p,settle,[low,1.32-(i%4)*.18],.36,.031*side,forward?-.048:-.14,0,
        [dir*-.059,dir*-.135],forward?.012:.057);
    }
  }
  // A single batched transparent mesh holds the edge ribbons, orbit glints and impact shards.
  // Retain the actual board positions from previous ticks to preserve curves through a lane switch.
  function brush(a) {
    const T = THREE,
      g = new T.BufferGeometry(),
      n = 2400;
    const pos = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage),
      rgba = new T.BufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage),
      index = new T.BufferAttribute(new Uint16Array(n * 4), 1).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', pos);
    g.setAttribute('color', rgba);
    g.setIndex(index);
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    });
    mat.forceSinglePass = true;
    const m = new T.Mesh(g, mat);
    m.userData.yeti = true;
    m.frustumCulled = false;
    m.renderOrder = 2;
    a.root.add(m);
    a.moveFx = m;
    let v = 0,
      k = 0;
    function pt(x, y, z, col, alpha) {
      pos.setXYZ(v, x, y, z);
      rgba.setXYZW(v, col.r, col.g, col.b, sat(alpha));
      return v++;
    }
    function tri(A, B, C) {
      index.array[k++] = A;
      index.array[k++] = B;
      index.array[k++] = C;
    }
    function quad(A, B, C, D) {
      tri(A, B, C);
      tri(C, B, D);
    }
    function strip(j, x, y, z, w, h, c, opacity) {
      const b = pt(x - w, y - h, z, c, opacity);
      pt(x + w, y + h, z, c, opacity);
      if (j) quad(b - 2, b - 1, b, b + 1);
    }
    function fleck(x, y, z, w, c, alpha, angle = 0, type = 0) {
      if (w < 0.001 || alpha < 0.005) return;
      const dx = cos(angle) * w,
        dy = sin(angle) * w;
      if (type !== 0) {
        const h = type === 1 ? 0.56 : 0.35;
        const b = pt(x + dx, y + dy, z, c, alpha);
        pt(x - dy * h, y + dx * h, z, c, alpha * 0.86);
        pt(x + dy * h, y - dx * h, z, c, alpha * 0.86);
        pt(x - dx, y - dy, z, c, alpha * 0.53);
        quad(b, b + 1, b + 2, b + 3);
      } else {
        const b = pt(x, y, z, c, alpha);
        for (let i = 0; i < 8; i++) {
          const ang = angle + (i * PI) / 4,
            rad = i % 2 ? 0.24 : 1;
          pt(
            x + w * cos(ang) * rad,
            y + w * sin(ang) * rad,
            z,
            c,
            i % 2 ? alpha * 0.91 : alpha * 0.18,
          );
          tri(b, b + 1 + i, b + 1 + ((i + 1) % 8));
        }
      }
    }
    const palette = {};
    return {
      m,
      strip,
      pt,quad,
      fleck,
      history: [],
      center:new T.Vector3(),
      left: new T.Vector3(),
      right: new T.Vector3(),
      color: (s) => (palette[s] ??= new T.Color(s)),
      begin(scale) {
        v = k = 0;
        m.scale.setScalar(scale);
      },
      end() {
        g.setDrawRange(0, k);
        m.visible = k > 0;
        if (k) {
          pos.needsUpdate = rgba.needsUpdate = index.needsUpdate = true;
        }
      },
    };
  }

  const secondary = [
    '#ffffff','#e0fbff','#c4ffff','#ffcf62','#bc79ff','#ffe4f8',
    '#ffdb3b','#53dbff','#bde5ff','#2cc7ff','#ffffff','#ffbb42',
    '#ff7bcc','#99fff4','#fff090','#fffcf5','#ffa5ee','#00ddff',
    '#ffea7d','#49ecff','#ff82ca',
  ];
  const shimmer = [
    ['#50f9ff','#587aff','#b83aff','#eb78ce','#ffe6af','#eb78ce','#b83aff','#587aff','#50f9ff'],
    ['#1fd3ff','#0076e3','#4422f7','#833dff','#ffffff','#ff60ce','#7d36ff','#00bdff','#6efff2']
  ];
  // A moving cross-section spans the whole twin tip. The edges follow the actual board
  // transform through a flip, while their history leaves a continuous line across lane changes.
  function wake(f,a,t,trailId,studio,rush,mini,opacity,lean,showcase) {
    const {history,left,right,center,color,strip,fleck,pt,quad}=f,
          b=a.pivot,sc=b.scale.x,root=a.root.position;
    const signature = moveBook[trailId],i=signature.slot,
          c=color(signature.color), accent=color(secondary[i]),white=color('#ffffff');
    const first=history[0];
    if(first && (t<first.t || t-first.t>.32 || abs(first.z-root.z)>11 || first.id!==trailId))history.length=0;
    // Lift at the nose and tail follows the deck camber in makeBoard().
    const dir=studio?1:-1;
    const current={t,id:trailId,z:root.z,anchors:[]};
    for(const [q,x,y,z] of [[left,-dir*2.045,.118,-.23],[center,0,-.056,-.455],[right,dir*2.045,.118,-.23]]){
      q.set(x,y,z).multiplyScalar(sc).applyQuaternion(b.quaternion).add(b.position).add(root);
      current.anchors.push(q.x,q.y,q.z);
    }
    if(history[0]?.t===t)history[0]=current;
    else history.unshift(current);
    if(history.length>48)history.length=48;
    const n=mini?10:20,
      strands=i===20||i===12||i===19?7:i===17||i===18||i===16?5:3,
      columns=mini?4:8,
      span=studio?(showcase?5.9:3.3):rush?13.9:11.4;
    const momentum=history.find(v=>v.t<=t-.072)||history.at(-1),
      carve=studio?.55*sin(t*2.1):Math.tanh((current.anchors[3]-momentum.anchors[3])/sc*.51+lean*.29),
      pressure=abs(carve);
    const rows=f.rows??=[],anchor=f.anchor??=[];
    let h=0;
    function pick(row,v) {
      const sign=v<0?-1:1,k=abs(v),p=row.pos,
        x=blend(p[3],p[3+3*sign],k),y=blend(p[4],p[4+3*sign],k),z=blend(p[5],p[5+3*sign],k);
      return [x,y,z];
    }
    function station(v) {
      if(i===12||i===20)return color(shimmer[i===12?0:1][Math.round((v+1)*4)]);
      if(i===17)return abs(v)>.6?c:accent;
      if(i===15)return Math.round(v*4)%2?accent:c;
      return abs(v)<.08?white:v<0?accent:c;
    }
    for(let j=0;j<=n;j++){
      const u=j/n,goal=t-u*(rush?.165:.211);
      while(h<history.length-2 && history[h+1].t>goal)h++;
      const p=history[h],q=history[h+1]||p,k=sat((p.t-goal)/max(.0001,p.t-q.t)),
        row=rows[j]??={pos:[]};
      row.u=u;
      row.fade=(1-u)**.78;
      row.wave=u*12-t*5;
      row.cross=sin(row.wave*.63+1.6)*u;
      const gust=u*u*(sin(t*2.2-u*3)*.43+sin(t*.76)*.65-carve*.77);
      for(let s=-1;s<=1;s++){
        let l=(s+1)*3;
        for(let a=0;a<3;a++)anchor[l+a]=blend(p.anchors[l+a],q.anchors[l+a],k);
        let x=(anchor[l]-root.x)/sc,y=(anchor[l+1]-root.y)/sc,z=(anchor[l+2]-root.z)/sc;
        if(studio){
          x+=u*(showcase?3.1:1.22);
          z-=u*span;
          y+=u*(showcase?1.26:.42);
        }else {
          // Complete a short wake during the launch countdown; keep moving trails in world space.
          if(history.at(-1).t>goal)z+=min(u,(history.at(-1).t-goal)/.211)*span*.24;
          if(z>span)z=span+(z-span)*.16;
        }
        x+=gust+s*u*(.41+pressure*.53+(rush?.51:0));
        y+=u*(.06+.12*pressure);
        row.pos[l]=x;
        row.pos[l+1]=max(y,(-root.y+.055)/sc);
        row.pos[l+2]=z;
      }
      for(let a=0;a<=columns;a++){
        const v=2*a/columns-1,[x,y,z]=pick(row,v);
        const pulse=i===15?sin(28*u+t*8+v*5):cos(11*u-t*7+v*1.9);
        const strength=i===0?.13:i===15?.58:i===20?.58:.34;
        const alpha=opacity*row.fade*strength*(1+.34*pulse+.23*pressure);
        const hue=i===15?(pulse>.06?accent:c):station(v);
        const index=pt(x,y+.027+u*.12*cos(v*4-t*6),z,hue,alpha);
        if(a&&j)quad(index-columns-2,index-columns-1,index-1,index);
      }
    }
    // Separate fine, bright threads and their softer glows share the sampled deck history.
    for(let s=0;s<strands;s++){
      const lane=2*s/(strands-1)-1,side=lane<0?-1:1,edge=abs(lane),
          hue=station(lane),centerLine=edge<.1;
      let layers=f.layers??=[[],[],[]];
      for(let j=0;j<=n;j++){
        const row=rows[j],{u,fade,wave}=row;
        const q=wave+lane*1.2, w=sin(q), arc=sin(u*PI), breeze=sin(.63*q+side*.6);
        let [x,y,z]=pick(row,lane), tint=hue,
          width=.127, height=.056,alpha=opacity*fade*(i===0?.41:.84);
        switch(i){
          case 0: x+=lane*u*.4; y+=.12*u; width=.22; break;
          case 1: x+=.21*u*sin(q*.55);y+=u*.15;break;
          case 2: x+=.47*lane*arc*cos(wave);y+=.46*u+.34*arc*sin(wave+side);height=.117;break;
          case 3: x+=lane*u*(.76+.24*w); y+=u*(.77+.28*w);break;
          case 4: x+=lane*u*.49;y+=u*(.89+.41*w);height=.42*u+.11;break;
          case 5: x+=lane*u*.78; y+=u*(.59+.37*breeze);break;
          case 6: x+=lane*u*.21;y+=u*(.47+.22*sin(u*38-t*8));height=.22;width=.28;break;
          case 7: x+=u*.66*cos(.81*q);y+=u*(.89+.63*w);height=.24;break;
          case 8: x+=lane*u*(.75+.28*cos(wave));y+=.28*u;height=.081;break;
          case 9: x+=min(u*4,1)*.26*sin(j*15.2+lane*4+Math.floor(t*13));y+=.22*u;height=.092;break;
          case 10:x+=lane*arc*(cos(wave)+1)*-1.24;y+=.39*u+arc*(.43+.32*lane*sin(wave));height=.171;width=.24;break;
          case 11:x+=lane*.75*breeze*u;y+=u*(.77+.66*cos(.67*wave));height=.18;break;
          case 12:x+=lane*(1.3+.31*cos(q))*u;y+=u*(1.21+.28*w)*edge;height=.2;width=.25;break;
          case 13:x+=lane*u*.55*breeze;y+=u*(.33+.32*w);width=.22+.085*w;alpha*=.74+.25*breeze;break;
          case 14:x+=.31*arc*sin(q*.83);y+=.24*u;alpha*=.63+.37*cos(q*1.8);break;
          case 15:x+=lane*.73*arc*cos(wave*1.2);y+=u*(.5+.44*w);width=.27;tint=w>.06?accent:c;break;
          case 16:x+=lane*arc*.41;y+=u*(1.21+.87*w);height=.34+.22*u;width=.17+.11*w;break;
          case 17:x-=lane*u*.36;y+=u*(.51+.24*sin(u*43+t*11));width=.31-.08*w;height=.135+.07*w;break;
          case 18:x+=lane*(.61+1.47*pressure)*u;y+=u*(.39+.23*breeze+.85*pressure*edge);height=.27;width=.187;break;
          case 19:x+=u*.56*sin(q*.62+t*.73+lane);y+=u*(.86+.79*cos(q+lane));height=.09;width=.102;tint=edge>.54?accent:c;break;
          case 20:x+=lane*u*(1.46+pressure*.73);y+=edge*u*(1.37+.52*breeze);height=.19;width=.24+.052*w;break;
        }
        // Loft is measured from the edge of the deck, away from the rider.
        y=max(y+.035,(-root.y+.078)/sc);
        const weight=fade*(rush?1.19:1)*(centerLine?.65:1);
        const wx=width*weight,hy=height*weight;
        layers[0][j]=[j,x,y,z,wx*2.27,hy*2.41,tint,alpha*.27];
        layers[1][j]=[j,x,y+.006,z,wx,hy,tint,alpha];
        layers[2][j]=[j,x,y+.012,z,.23*wx,.23*hy,white,alpha*.81];
        if(!mini && j>0&&(j+s)%(i===14||i===17||i===5?2:4)===0){
          const life=(j*.288+t*(i===17?1.7:.96)+s*.28)%1,
            lift=i===14||i===6?1.57:i===5?1.14:.75;
          fleck(x+life*(.31*cos(q+j)-.48*carve),y+.04+life*lift,z,
            (i===13?.26:i===14?.21:.147)*fade*sin(life*PI),j%2?accent:tint,opacity*.92,q+j,
            i===5||i===13?1:i===6||i===17?2:0);
        }
      }
      for(let layer=mini?1:0;layer<3;layer++)
        for(let j=0;j<=n;j++)strip(...layers[layer][j]);
    }
  }
  function burst(f, u, id, outcome, mini) {
    const { strip, color, fleck } = f,
      c = color(moveBook[id].color),
      d = color('#fff6b1');
    const age = outcome ? between(u, moveBook[id].group===3?.62:.38, 1) : u,
      fade = sin(PI * age);
    if (fade < 0.004) return;
    const i = moveBook[id].slot,
      n = mini ? 12 : 40;
    for (let j = 0; j <= n; j++) {
      const x = (PI * 2 * j) / n;
      const radius = outcome ? 0.42 + 3.8 * age : 2.18 + 0.99 * fade;
      const height = outcome ? 0.14 + sin(x * 4) * 0.057 : 2.88 + 1.72 * sin(x + u * tau);
      strip(j, radius * cos(x), height, radius * sin(x), 0, 0.096 * fade, c, fade * 0.77);
    }
    if(i>=13 && (!mini||i>=19)){
      const warm=[13,15,17,19].includes(i),tint=color(warm?'#ffe493':'#86ffff');
      for(let j=0;j<=n;j++){
        const rad=tau*j/n;
        const loop=outcome?1.1+2.1*age:1.89+.67*fade;
        const height=outcome?.36+.23*cos(rad*3-tau*age):2.86-1.78*sin(rad+u*tau);
        strip(j,loop*cos(rad),height,loop*sin(rad),0,.073*fade,tint,fade*.81);
      }
    }
    if (mini) return;
    const count = i < 3 ? 11 : i < 7 ? 18 : 32;
    for (let j = 0; j < count; j++) {
      const a = j * 2.39996,
        k = 1.89 + 1.42 * ((j * 0.386) % 1),
        h = 2.23 + ((j * 0.748) % 1) * 4.62;
      let x, z, y;
      if (outcome) {
        x = k * cos(a) * age * 1.3;
        z = k * sin(a) * age;
        y = 0.22 + h * 4 * age * (1 - age) * (moveBook[id].group===4 ? 1 : .53);
      } else {
        x = k * cos(a + u * PI) * fade;
        z = k * sin(a + u * PI) * fade;
        y = 2.86 + k * sin(a * 3 + u * PI) * fade;
      }
      fleck(
        x,
        y,
        z,
        (i < 7 ? 0.16 : 0.23) * fade,
        j % 3 === 0 ? d : c,
        0.93 * fade,
        a + u * 5,
        i === 5 || i === 8 ? 1 : i === 9 || i === 10 ? 2 : 0,
      );
    }
  }
  function crown(f, u, i) {
    if (u < 0.58) return;
    const { color, strip, fleck } = f,
      k = between(u, 0.58, 0.81),
      c = color(i===20?'#6732e7':'#ffb00b'),
      d = color(i===20?'#61f0ff':'#ffe86a');
    const h = 6.41 + 0.22 * k;
    if (i === 10 || i===20) {
      for (let j = 0; j <= 20; j++) {
        const x = j * 0.095 - 0.95,
          w = [0.31, 0.24, 0.18, 0.24][j % 4] * k;
        strip(j, x * k, h + w, 0.21, 0, w, j % 4 === 0 ? d : c, k);
      }
    }
    for (let j = -2; j <= 2; j++) {
      fleck(j * 0.52 * k, h + 0.85 - j * j * 0.105, 0.16, 0.23 * k, j % 2 ? c : d, k, j * 0.33 + u);
    }
  }
  function finale(f,u,i,mini){
    if(i===10 || i===12 || i===20)crown(f,u,i);
    if(i<17 || u<.47)return;
    const k=between(u,.47,.86),{strip,fleck,color}=f;
    if(i===18){
      // Feather fans belong to the finish animation only.
      for(let side of [-1,1])for(let a=0;a<(mini?3:6);a++){
        const tint=color(['#347aff','#5cecff','#e6ffff'][a%3]);
        for(let j=0;j<=8;j++){
          const v=j/8;
          strip(j,side*(.53+v*(2.61-.16*a)*k),3.4-.16*a+v*(2.6-.41*a)*k+.44*sin(PI*v),-.55,
            0,.23*sin(PI*v)*k,tint,.91*k);
        }
      }
      return;
    }
    const sun=i===17,star=i===19;
    const c=color(sun?'#ffb721':star?'#ff40bc':'#33cffc'),
      d=color(sun?'#fff265':star?'#ffeaa1':'#fff2fd');
    const h=sun?6.74:star?7.74-k*1.3:5.15;
    const x=star?1.03+.84*(1-k):0,z=star?.1:-.61;
    for(let j=0;j<=32;j++){
      const a=tau*j/32,rad=(sun?.61:star?.45:1.86)*k;
      strip(j,x+cos(a)*rad,h+sin(a)*rad,z,cos(a)*.069*k,sin(a)*.069*k,c,k*.88);
    }
    for(let j=0;j<8;j++){
      const a=tau*(j/8+u*.4),rad=(sun?.87:star?.68:1.92)*k;
      fleck(x+rad*cos(a),h+rad*sin(a),z,.119*k,d,k,a,2);
    }
    if(sun||star){
      fleck(x,h,z,(star?.61:.75)*k,c,k,u*3);
      fleck(x,h,z+.03,.38*k,d,k,u*3+.8);
    }
  }
  return function playMove(
    a,
    {
      t = 0,
      ang = PI,
      lean = 0,
      spin = 0,
      air = 0,
      stun = false,
      intro = 0,
      moves = [],
      finish = 0,
      out = false,
      studio = false,
      showcase = false,
      reduce = false,
      rush = false,
      compression = 0,
      tuck = 0,
    } = {},
  ) {
    if (!a.drawn) return;
    const global=(k)=>moveBook[moves?.[k]]?.group===k ? moves[k] : k*13;
    const id=(k)=>moveBook[global(k)].slot;
    const q = (0.72 + 0.053 * sin(t * 5) + 0.12 * abs(lean)) * (1 - 0.8 * intro),
      lift = sat(air);
    const p = {
      q,
      tilt: 0,
      twist: 0,
      bend: 0,
      nod: 0,
      raise: [q * (0.44 + 0.35 * lift) + 0.06, q * (0.78 + 0.35 * lift) + 0.06],
      reach: [-0.18, -0.49],
      sweep: [0, 0],
    };
    const r = { x: -0.031, y: ang, z: 0.17 * lean, lift: 0 };
    stance(p, id(1), t);
    articulate(p,id(1),t,lean,lift,reduce);
    if(!reduce&&!finish&&!stun) {
      p.q+=.36*compression+.18*tuck+.09*abs(lean);
      p.bend+=.15*compression+.21*tuck;
      p.nod-=.09*compression+.13*tuck;
      p.twist+=.1*lean;
      for(let j=0;j<2;j++){
        p.raise[j]+=(.24*compression+.18*lift)*(1-between(p.raise[j],2.2,3));
        p.reach[j]+=.16*tuck-.15*compression;
      }
    }
    if (finish) ending(p, r, id(out ? 3 : 4), sat(finish), out, reduce);
    else if (stun) {
      apply(p, 1, [1.92, 2.29], 0.91, 0.23, 0.26, -0.19);
      gesture(p,1,[.87,.65],[.73,.5]);
      r.z += reduce ? 0 : 0.22 * cos(t * 19);
    } else if (spin > 0) {
      if (!reduce) trick(p, r, id(2), sat(spin));
      else apply(p, sin(PI * spin), [1.45, 1.45], 1);
      r.lift = studio ? 0.72 * sin(PI * spin) : 0;
    }
    if(!reduce){
      if(moveBook[global(1)].winter&&!finish&&!spin&&!stun){
        const sweep=.5+.5*cos(t*3);
        p.raise=[.5+2*sweep,.5+2*sweep];p.reach=[-.12,-.12];p.q=.6+.22*sweep;r.z+=.12*sin(t*1.5);
        gesture(p,1,[.66-.43*sweep,.66-.43*sweep],[.91,.91],.1*sin(3*t));
      }
      if(spin>0&&moveBook[global(2)].winter){r.y+=tau*ease(spin);r.z+=.43*sin(spin*tau)*sin(spin*PI)}
      if(finish&&moveBook[global(out?3:4)].winter){
        if(out)r.z+=tau*between(finish,0,.6);
        else {
          const salute=between(finish,0,.31);
          p.raise=p.raise.map(a=>blend(a,2.7,salute));
          r.y+=tau*between(finish,0,.68);r.lift+=.8*sin(finish*PI);
        }
      }
    }
    const b = a.pivot,
      scale = b.scale.x;
    b.rotation.set(r.x, r.y, r.z, 'YXZ');
    // Rotate about the rider's center of mass rather than the board origin.
    const centered=finish ? between(finish,0,.1) : spin ? between(spin,0,.11)*(1-between(spin,.89,1)) : 0;
    const waist = centered * 2.79 * scale;
    b.position.set(0, -waist, 0).applyQuaternion(b.quaternion);
    b.position.y += waist + scale * ((studio ? 0 : 0.148) + r.lift);
    if(r.ground){
      // Descend from the waist pivot to the snow. The board edge and chest settle together.
      b.position.y=blend(b.position.y,(.598+r.lift)*scale,r.ground);
      b.position.x*=1-r.ground;
      b.position.z*=1-r.ground;
      const axis=b.userData.fallAxis??=new THREE.Vector3();
      axis.set(0,2.81*scale,0).applyQuaternion(b.quaternion);
      b.position.x-=axis.x*r.ground;
      b.position.z-=axis.z*r.ground;
    }
    if (!spin) {
      // Compensate for the downhill edge when tilting or rolling onto the side.
      const minY = scale * (abs(sin(r.z) * cos(r.x)) * 2.06 + abs(sin(r.x)) * 0.36 + 0.044);
      b.position.y = max(b.position.y, minY);
    }
    a.drawn.draw(t, r.y, p.q, lean, lift, 'ride', b, p);
    a.pose = [t, r.y, p.q, lean, lift];
    if (a.moveFx) a.moveFx.visible = false;
    if (!reduce) {
      const trail = global(0),
        mini = a.drawn.mini,
        active = spin > 0 || finish > 0;
      if (!trail && !active && (mini || (studio&&!showcase))) return;
      const f = (a.moveBrush ??= brush(a));
      f.begin(scale);
      const opacity = (mini ? 0.62 : 1) * (1 - between(finish, 0, 0.41));
      if (opacity>.01 && (trail || (!studio && !mini) || showcase)) {
        wake(f,a,t,trail,studio,!!rush,mini,opacity,lean,showcase);
      }
      if (finish>0) {
        burst(f,sat(finish),global(out?3:4),true,mini);
        if(!out)finale(f,finish,id(4),mini);
      } else if(spin>0)burst(f,sat(spin),global(2),false,mini);
      f.end();
    }
  };
})();
