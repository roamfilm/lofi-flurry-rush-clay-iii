// Both detail levels use Yeti-Polished.blend with the soles fitted to the board pads.
const decodeYeti = (raw, Type) => new Type(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)).buffer);
function makeYeti(K, pivot, mini, id, scarf, studio) {
  const { T, ell, loft, group } = K;
  const variant = Core.gear[id],
    base = id === 70 ? 13 : (variant[8] ?? id),
    coat = ![10, 11, 14, 24].includes(base);
  const rig = group(pivot, 0, 0.07, -0.09);
  // Bind in model space. Coordinates come from the two LODs of the same groom.
  const bones = [], sides = [-1, 1];
  function bone(p, name, x, y, z = 0) {
    const joint = new T.Bone();
    joint.name = name;
    joint.position.set(x, y, z);
    p.add(joint);
    joint.slot = bones.length;
    bones.push(joint);
    return joint;
  }
  function pair(parent, name, x, y, z) {
    return sides.map((s,i)=>bone(parent[i] || parent, name + (i ? '.R' : '.L'), x*s,y,z));
  }
  const anchor = bone(rig, 'Board', 0, 0),
    pelvis = bone(anchor, 'Pelvis', 0, 2.8),
    chest = bone(pelvis, 'Spine', 0, .72),
    neck = bone(chest, 'Neck', 0, 1.42),
    clavicles = pair(chest, 'Clavicle', .23, .94),
    shoulders = pair(clavicles, 'UpperArm', .516, -.04),
    elbows = pair(shoulders, 'Forearm', .234, -.695, -.042),
    wrists = pair(elbows, 'Wrist', .122, -.655, .12),
    thighs = pair(anchor, 'Hip', .46, 2.74),
    knees = pair(thighs, 'Knee', .135, -1.18, -.015),
    ankles = pair(knees, 'Ankle', .11, -1.05, .015);
  rig.updateWorldMatrix(true, true);
  const skeleton = new T.Skeleton(bones), rest = rig.matrixWorld.clone();
  const clothBind = [chest, ...shoulders].map(b=>skeleton.boneInverses[b.slot].clone().invert());
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide }),
    eyeMat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.06,
      side: T.DoubleSide,
    });
  const hairMat = mat.clone();
  hairMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace(/normal\s*\*=\s*faceDirection\s*;/g, ''),
    );
  };
  const norm = (x) => Math.min(1, Math.max(0, x));
  const smooth = (lo,hi,x)=>{
    const u = norm((x-lo)/(hi-lo));
    return u*u*(3-2*u);
  };
  // Reuse a single set of influences during construction. Each tapered strand
  // gets its root's skin weights, including both sides and its tip.
  let j,k,l,v,w;
  function mix(a,b,amount,c=anchor,extra=0) {
    j=a.slot;k=b.slot;l=c.slot;v=1-amount-extra;w=amount;
  }
  function sleeve(i,y) {
    if (y < 3.34) mix(elbows[i],wrists[i],1-smooth(2.99,3.18,y));
    else mix(shoulders[i],elbows[i],1-smooth(3.48,3.95,y));
  }
  function spine(y) {
    mix(pelvis,chest,smooth(2.93,3.94,y));
  }
  function weights(x, y, part) {
    const i = x > 0 ? 1 : 0, a = Math.abs(x);
    if (part === 'head' || part === 'eyes') return mix(neck,anchor,0);
    if (part === 'foot') return mix(anchor,knees[i],.42*smooth(.32,.66,y));
    if (part === 'hand') return mix(elbows[i],wrists[i],1-smooth(2.99,3.18,y));
    // Below the armpit there is an actual gap between arm and torso.
    // Do not extrapolate the shoulder falloff down through the wider hips.
    if (y < 1) return mix(anchor,knees[i],smooth(.38,.87,y));
    if (y < 2.32) return mix(knees[i],thighs[i],smooth(1.16,1.93,y));
    if (y < 2.94) return mix(thighs[i],pelvis,smooth(2.32,2.85,y));
    if (y < 4.02) {
      if (a > .71-.10*smooth(3.5,4.02,y)) return sleeve(i,y);
      return spine(y);
    }
    const lift = smooth(.39,.83,a)*(1-smooth(4.52,4.88,y)),
      arm = smooth(.565,.895,a)*(1-smooth(4.38,4.83,y));
    // Allow a little scapula travel, while keeping the neck seam anchored.
    mix(chest,shoulders[i],arm,clavicles[i],lift*(1-arm)*.72);
  }
  function append(skin,values) {
    skin.push(j,k,l,0);
    values.push(v,w,Math.max(0,1-v-w),0);
  }
  // The garment generator batches the stitches, outlines and fabric together.
  // Bind those batches to the very same elbows and spine as the model.
  function sew(parent,geometry,material) {
    const slot = parent===chest ? 0 : parent===shoulders[0] ? 1 : parent===shoulders[1] ? 2 : -1;
    if (slot < 0) return;
    const points=geometry.attributes.position;
    const skin=new Uint16Array(points.count*4), values=new Float32Array(points.count*4);
    for(let i=0;i<points.count;i++){
      if(slot) sleeve(slot-1,points.getY(i)+4.42);
      else spine(points.getY(i)+3.52);
      const a=i*4;
      skin[a]=j;skin[a+1]=k;
      values[a]=v;values[a+1]=w;
    }
    geometry.setAttribute('skinIndex',new T.BufferAttribute(skin,4));
    geometry.setAttribute('skinWeight',new T.BufferAttribute(values,4));
    const layer=new T.SkinnedMesh(geometry,material);
    layer.frustumCulled=false;
    layer.bind(skeleton,clothBind[slot]);
    return layer;
  }
  function mesh(pos, nor, col, idx, skin, weights, eyes, hair = false) {
    const g = new T.BufferGeometry();
    for (let [key, data] of [
      ['position', pos],
      ['normal', nor],
      ['color', col],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(
      idx instanceof Uint16Array
        ? new T.BufferAttribute(idx, 1)
        : new T.Uint32BufferAttribute(idx, 1),
    );
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    const obj = new T.SkinnedMesh(g, eyes ? eyeMat : hair ? hairMat : mat);
    obj.frustumCulled = false;
    obj.userData.yeti = true;
    rig.add(obj);
    obj.bind(skeleton, rest);
  }
  for (const src of YetiData.levels[mini ? 1 : 0]) {
    const pos = Float32Array.from(decodeYeti(src.p, Int16Array), (v) => v / 5000),
      nor = Float32Array.from(decodeYeti(src.n, Int8Array), (v) => v / 127),
      col = Float32Array.from(decodeYeti(src.c, Uint8Array), (v) => (v / 255) ** 2.2),
      ix = decodeYeti(src.i, Uint16Array);
    const skin = [],
      w = [];
    for (let i = 0; i < pos.length; i += 3) {
      if (src.part === 'eyes') {
        if (col[i] < 0.08) {
          pos[i + 2] += 0.006;
          col[i] = 0.004;
          col[i + 1] = 0.005;
          col[i + 2] = 0.01;
        } else if (col[i + 1] > 0.988) {
          pos[i + 2] += 0.033;
          pos[i + 1] -= 0.024;
        }
      }
      if (
        src.part === 'head' &&
        pos[i + 2] > 0.42 &&
        pos[i + 1] > 5.596 &&
        pos[i + 1] < 5.85 &&
        Math.abs(pos[i]) < 0.42
      )
        pos[i + 1] += 0.026 * norm((5.85 - pos[i + 1]) / 0.15);
      if (src.part === 'head' && col[i + 2] > col[i] * 1.8) {
        col[i + 1] *= 1.24;
        col[i + 2] *= 1.3;
      }

      weights(pos[i],pos[i+1],src.part);
      append(skin,w);
      if (coat && src.part === 'body' && pos[i + 1] > 2.78) {
        let tint = new T.Color(variant[3]);
        col[i] = tint.r * 0.76;
        col[i + 1] = tint.g * 0.76;
        col[i + 2] = tint.b * 0.76;
      }
    }
    mesh(pos, nor, col, ix, skin, w, src.part === 'eyes');
  }
  // The tapered strips follow sampled three-point splines in the original groom.
  const P = [],
    N = [],
    C = [],
    I = [],
    S = [],
    W = [];
  for (let g of YetiData.groom) {
    if (!g.dec)
      g.dec = [
        decodeYeti(g.p, Int16Array),
        decodeYeti(g.n, Int8Array),
        decodeYeti(g.side, Int8Array),
      ];
    let [p, n, side] = g.dec;
    const count = Math.floor((p.length / 9) * (mini ? 0.059 : studio ? 0.67 : 0.213));
    for (let i = 0; i < count; i++) {
      let a = i * 9,
        b = i * 3,
        x = p[a] / 5000,
        y = p[a + 1] / 5000,
        z = p[a + 2] / 5000;
      if (g.body === 'body' && coat && y > 2.66) continue;
      if (g.body === 'head' && ![10, 12, 13, 20, 22, 24].includes(base) && y > 5.67) continue;
      weights(x,y,g.body);
      const start = P.length / 3;
      let width =
        (g.kind === 'base' ? 0.011 : 0.017) * (mini ? 2.7 : studio ? 1 : 1.6) * (1 + (i % 5) * 0.12);
      let tone = 0.764 + (i % 11) * 0.016;
      for (let m = 0; m < 5; m++) {
        const d = m >> 1,
          h = (m === 4 ? 0 : (m % 2 ? -1 : 1) * (d ? 0.75 : 1)) * width;
        for (let q = 0; q < 3; q++) P.push(p[a + 3 * d + q] / 5000 + (side[b + q] / 127) * h);
        N.push(n[b] / 127, n[b + 1] / 127, n[b + 2] / 127);
        let f = tone * (0.83 + d * 0.15);
        C.push(0.95 * f, 0.975 * f, f);
        append(S,W);
      }
      I.push(
        start,
        start + 1,
        start + 2,
        start + 1,
        start + 3,
        start + 2,
        start + 2,
        start + 3,
        start + 4,
      );
    }
  }
  mesh(P, N, C, I, S, W, false, true);
  const frame = group(chest, 0, -3.52);
  frame.scale.set(1.13, 1.087, 1.34);
  const arms = shoulders.map((a) => {
    let g = group(a);
    g.scale.set(1.08, 1.07, 1.17);
    return g;
  });
  const head = group(neck, 0, 0.54, 0.048);
  head.scale.set(1.16, 1.2, 1.3);
  const collar = group(chest, 0, 1.20, 0.005);
  collar.scale.set(1.22, 1.1, 1.34);
  if (coat || base === 24) makeGarment(K, { frame, arms, smooth: loft }, mini, base, scarf, id);
  if (id === 70) {
    loft(
      head,
      0xcf1733,
      [
        [0.21, 0.53, 0.52],
        [0.42, 0.5, 0.48],
        [0.58, 0.4, 0.39, -0.12],
        [0.68, 0.23, 0.23, -0.31],
        [0.55, 0.028, 0.028, -0.66],
      ],
      0,
      32,
    );
    ell(head, 0xffffff, -0.67, 0.48, 0, 0.14, 0.14, 0.14);
    loft(
      head,
      0xfaffff,
      [
        [0.16, 0.54, 0.52],
        [0.24, 0.57, 0.55],
        [0.325, 0.55, 0.53],
      ],
      0,
      32,
    );
  } else if(Core.cyber(id)) flightSuit(K,id-112,head,chest,shoulders,elbows,knees);
  else makeHeadwear(K, head, mini, base, id);
  // Holiday headpieces use the same skinning and scene lighting as the base outfit.
  if (id === 97) {
    for (const s of [-1,1]) {
      const x = s*.38;
      K.tube(head,0xd6a052,[[x,.37,0],[s*.49,.63,0],[s*.46,.84,0]],.046);
      K.tube(head,0xe5b462,[[s*.48,.61,0],[s*.62,.72,0]],.037);
      ell(head,0xf62b43,x,.4,.21,.084,.084,.084);
      ell(head,0xffe9b0,x,.4,.278,.036,.036,.028);
    }
  } else if (id === 98 || id === 99) {
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      ell(head,i%2 ? 0xfff7de : id===98 ? 0x78edff : 0xfbbc39,Math.sin(a)*.55,.325+.04*Math.cos(a*4),Math.cos(a)*.54,.078,.078,.078,0,10);
    }
    if (id===99) {
      for(const s of [-1,1])ell(head,0xfffcf0,s*.53,.12,0,.1,.19,.23);
    }
  }
  // The ankle stays at its pad. Project a knee pole forward and slightly
  // outward, then intersect the thigh and shin lengths in that plane.
  const legs = sides.map((s,i)=>{
    const upper=knees[i].position.clone(), lower=ankles[i].position.clone();
    return {
      thigh:upper.length(), shin:lower.length(),
      thighAxis:upper.normalize(), shinAxis:lower.normalize(),
      foot:new T.Vector3(.705*s,.51,0),
    };
  });
  const line=new T.Vector3(),pole=new T.Vector3(),shin=new T.Vector3(),axis=new T.Vector3();
  const inv=new T.Quaternion();
  function plant(i,edge,twist) {
    const hip=thighs[i], knee=knees[i], ankle=ankles[i], leg=legs[i], side=sides[i];
    line.subVectors(leg.foot,hip.position);
    const dist=Math.min(line.length(),leg.thigh+leg.shin-.00002);
    line.normalize();
    hip.position.copy(leg.foot).addScaledVector(line,-dist);
    const along=(dist*dist+leg.thigh**2-leg.shin**2)/(2*dist);
    const depth=Math.sqrt(Math.max(0,leg.thigh**2-along**2));
    pole.set(side*.16+edge*.19+twist*.15,0,1);
    pole.addScaledVector(line,-line.dot(pole)).normalize().multiplyScalar(depth).addScaledVector(line,along);
    shin.copy(line).multiplyScalar(dist).sub(pole);
    hip.quaternion.setFromUnitVectors(leg.thighAxis,pole.normalize());
    knee.quaternion.setFromUnitVectors(leg.shinAxis,shin.normalize());
    ankle.quaternion.copy(knee.quaternion).invert();
    knee.quaternion.premultiply(inv.copy(hip.quaternion).invert());
  }
  return {
    collar, mini, head, joints:bones, sew,
    draw(t, turn, q, lean, air, mode, pivot, motion) {
      const {sin,cos}=Math;
      const p=motion, reduce=p?.quiet, alive=reduce?0:1-(p?.settle||0);
      const breath=alive*sin(t*2.36), flow=alive*sin(t*2.36-.67);
      const tilt=p?.tilt||0, twist=p?.twist||0;
      const edge=.8*lean-tilt*.46+(p?.shift||0)+.052*flow;
      const ride=Math.max(.035,Math.min(1.39,q+air*.21-.023*breath));
      const drop=.41*ride, swivel=ride*.22+twist;
      const pitch=.31*ride+(p?.bend||0)+.021*breath;
      const roll=-lean*.18+tilt-.028*flow*ride;
      pelvis.position.set(.205*edge,2.8-drop,-.39*ride);
      pelvis.rotation.set(.24*pitch,.35*swivel,.23*roll);
      chest.rotation.set(.76*pitch,.65*swivel,.77*roll,'YXZ');
      neck.rotation.set(
        -.21*ride+.022*flow+(p?.nod||0),
        -.18*ride+.084*alive*sin(t*.96)-lean*.22-twist*.57,
        lean*.14-tilt*.51+.019*breath,
      );
      for (let i=0;i<2;i++){
        const side=sides[i], beat=alive*sin(2.36*t-.8+side*1.16);
        const lift=p?.raise[i] ?? (mode==='cheer'?2.36:mode==='crash'?1.93:.04+.014*beat);
        const reach=p?.reach[i] ?? -.06;
        const high=smooth(.48,2.43,lift);
        const flex=p?.elbow?.[i] ?? .29+.06*beat;
        const plane=p?.plane?.[i] ?? .26+.47*high;
        const shrug=.16*high+.023*beat+.034*side*edge;
        clavicles[i].position.y=.94+(p?.shrug||0);
        clavicles[i].rotation.set(0,side*(.06*reach+.02*flow),side*shrug);
        shoulders[i].rotation.set(
          reach+.33*flex*cos(plane)+.028*beat,
          (p?.sweep[i]||0)+side*(.05*flow-.041*ride),
          side*(lift-.74*shrug-.24*flex*sin(plane))+.23*lean,
        );
        axis.set(-cos(plane),0,side*sin(plane));
        elbows[i].quaternion.setFromAxisAngle(axis,flex);
        wrists[i].rotation.set(
          (p?.flick?.[i]||0)+.079*beat-.07*flex,
          side*((p?.roll?.[i]||0)+.1*flow+.08*high),
          side*((p?.curl?.[i]||0)+.061*flow-.063),
        );
        thighs[i].position.set(side*.46,-.06,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
        plant(i,edge,twist);
      }
    },
  };
}

// Three flight suits, sharing Lofi's skeleton. Keep the helmet clear of the face,
// gauntlets below the elbow and the shin plates on the planted leg rig.
function flightSuit(K,model,head,chest,arms,elbows,knees){
 const {ell,loft,poly,group,tube,mini}=K;
 const [plate,signal,edge]=[[0x0874dc,0x17ffff,0xd2fcff],[0xde1b0b,0xffad03,0xfff18c],[0x6323bc,0xff32c7,0xe5b2ff]][model];
 const cat=model===0,oni=model===1,white=0xf5ffff,black=0x030919;
 const dark=[0x06264b,0x380d22,0x14092b][model],steel=[0x4282b6,0x97250f,0x382061][model];
 const alloy=[0xc4e8fa,0xfac954,0x9926d8][model];
 const lens=(p,c,x,y,z,w,h,d)=>ell(p,c,x,y,z,w,h,d,0,16);
 const cut=(parent,c,path,z,depth=.05)=>poly(parent,c,path,z,depth,mini?0:.009);
 const panel=(parent,c,path,z,s,d)=>cut(parent,c,path.map(([x,y])=>[x*s,y]),z,d);
 loft(chest,dark,[[-.76,.54,.51],[-.61,.69,.6],[.13,.74,.64],[.59,.844,.7],[.92,.817,.625],[1.1,.63,.55]],.008,16);
 // The same jacket volume carries three different silhouettes and plate layouts.
 const bolt=(g,x,y,z)=>{if(!mini)lens(g,edge,x,y,z,.022,.022,.016)};
 for(let r=0;r<(oni?4:3);r++){
   const y=-.71+(oni?.17:.211)*r;
   const w=oni?.898-r*.047:cat?.706:.742-r*.027;
   loft(chest,oni?steel:r===0?plate:dark,[[y,w-.04,.616],[y+.04,w,.657],[y+.149,w-.04,.65],[y+.178,w-.11,.59]],0,16);
   if(oni||r===0)loft(chest,oni?alloy:signal,[[y+.02,w,.665],[y+.047,w+.012,.666]],0,16);
 }
 for(const side of [-1,1]){
   const g=group(chest,0,.25,0);g.rotation.y=side<0?Math.PI:0;
   const core=group(g,0,.018,.754);
   for(const s of [-1,1]){
     const wing=group(g);wing.rotation.y=.52*s;
     if(cat){
       // Porcelain composite yoke, inset intakes and forked lightning.
       panel(wing,alloy,[[-.19,.19],[.03,.41],[.36,.43],[.546,.27],[.446,.106],[.09,-.041],[-.18,-.18]],.676,s,.105);
       panel(wing,plate,[[-.14,.054],[.23,.309],[.45,.34],[.41,.196],[.06,-.018],[-.156,-.116]],.742,s,.022);
       for(let j=0;j<3;j++){
         const x=.13+.084*j,y=-.31+.049*j;
         panel(wing,j===2?signal:steel,[[x,y],[x+.055,y+.034],[x+.134,y+.245],[x+.067,y+.205]],.659,s,.038);
       }
       panel(wing,signal,[[.138,.006],[.194,.034],[.03,-.24],[-.051,-.274]],.738,s,.02);
       bolt(wing,.376*s,.39,.733);
     }else if(oni){
       // Lapped lacquer plates with contrasting lacing and two rows of studs.
       for(let j=0;j<3;j++){
         const y=-.335+j*.199, z=.674+j*.028;
         panel(wing,j===1?steel:plate,[[-.27,y+.02],[.36,y+.082],[.51,y+.24],[-.23,y+.227]],z,s,.083);
         panel(wing,alloy,[[-.27,y+.021],[.36,y+.082],[.4,y+.123],[-.27,y+.056]],z+.05,s,.024);
         bolt(wing,.283*s,y+.159,z+.046);
       }
       panel(wing,dark,[[.023,-.223],[.145,-.19],[.236,.406],[.118,.412]],.786,s,.039);
       for(let j=0;j<4;j++)bolt(wing,s*(.112+.022*j),-.091+.128*j,.814);
     }else{
       // Asymmetric facets fan out from a segmented insect sternum.
       panel(wing,plate,[[-.23,.385],[.342,.414],[.531,.304],[.262,-.075],[-.132,-.284]],.684,s,.127);
       panel(wing,alloy,[[-.22,.39],[.339,.46],[.529,.303],[.22,.229],[-.064,.061]],.751,s,.044);
       panel(wing,dark,[[-.09,.011],[.52,.294],[.18,-.12],[-.154,-.262]],.758,s,.032);
       panel(wing,signal,[[-.12,-.105],[.403,.201],[.241,.008],[-.13,-.173]],.787,s,.021);
       for(let j=0;j<3;j++){
         const y=-.328-j*.161;
         panel(g,j===1?alloy:plate,[[0,y],[.461-j*.05,y+.17],[.30,y-.055],[0,y-.158]],.666,s,.063);
         panel(g,signal,[[0,y+.005],[.33,y+.127],[0,y-.051]],.705,s,.012);
       }
     }
   }
   if(cat){
     cut(core,dark,[[0,.304],[.233,.14],[.19,-.164],[0,-.38],[-.19,-.164],[-.233,.14]],.032,.07);
     cut(core,signal,[[.135,.253],[-.053,.155],[-.189,-.065],[-.032,-.045],[-.073,-.259],[.14,.044],[.009,.023]],.08,.03);
   }else if(oni){
     for(let k=0;k<12;k++){
       const ray=group(core);ray.rotation.z=k*Math.PI/6;
       cut(ray,alloy,[[-.049,.215],[0,k%2?.294:.34],[.049,.215]],.062,.035);
     }
     for(const [i,r] of [.245,.211,.163,.103].entries())lens(core,[dark,alloy,0xab2007,signal][i],0,0,.071+i*.033,r,r,.043);
   }else{
     for(const [i,r] of [.267,.215,.159,.101].entries())cut(core,[dark,signal,black,edge][i],[[0,r],[r,.28*r],[r*.66,-r*.382],[0,-1.41*r],[-r*.66,-r*.382],[-r,.28*r]],.064+.033*i);
   }
 }
 // Open helmet. All of the opaque shell stays above the eyebrows.
 loft(head,dark,[[.269,.594,.606],[.33,.612,.617],[.57,.41,.452],[.661,.178,.17],[.68,.04,.04]],-.04,18);
 loft(head,plate,[[.313,.614,.623],[.38,.608,.615],[.55,.496,.472],[.679,.236,.243],[.7,.06,.056]],-.014,16);
 loft(head,signal,[[.301,.619,.625],[.326,.62,.633]],-.015,18);
 for(let i=0;i<2;i++){
   const s=i?1:-1,ear=group(head,.602*s,.054,.012);
   ear.rotation.y=s*1.22;
   for(const [j,r] of [.237,.206,.157,.116,.062].entries())lens(ear,[dark,plate,signal,black,white][j],0,0,j*.044,r,r,.088);
   // Lit comms arc hugs the temple, leaving Lofi's eyes and muzzle clear.
   tube(head,plate,[[.38*s,.46,.073],[.535*s,.338,.116],[.584*s,.12,.12]],.074,0,6,6);
   tube(head,signal,[[.397*s,.47,.141],[.545*s,.348,.186],[.589*s,.125,.188]],.019,0,6,6);
   if(cat){
     panel(head,dark,[[.158,.462],[.62,.951],[.666,.344],[.54,.17]],.104,s,.221);
     panel(head,plate,[[.221,.461],[.584,.843],[.606,.357],[.53,.243]],.242,s,.08);
     panel(head,signal,[[.32,.446],[.536,.699],[.536,.351]],.292,s,.03);
     panel(head,edge,[[.102,.344],[.219,.632],[.313,.572],[.211,.339]],.552,s,.061);
   }else if(oni){
     panel(head,signal,[[.195,.333],[.48,.531],[.756,.92],[.69,.475],[.416,.196]],.21,s,.17);
     panel(head,edge,[[.316,.323],[.701,.809],[.556,.493]],.307,s,.028);
     for(let k=0;k<3;k++)panel(head,k===1?plate:dark,[[.446,.086-.13*k],[.66,.003-.13*k],[.824,-.169-.13*k],[.501,-.146-.13*k]],.03,s,.29);
   }else{
     tube(head,dark,[[.19*s,.529,.21],[.32*s,.807,.26],[.516*s,.936,.357]],.044,0,6,6);
     lens(head,signal,.51*s,.936,.357,.074,.076,.073);
     const fin=group(chest,.61*s,.64,-.48);
     fin.rotation.y=-.24*s;
     for(let j=0;j<2;j++){
       const g=group(fin);g.rotation.z=-s*j*.45;
       panel(g,dark,[[0,0],[.76,1.64],[.83,1.02],[.212,-.17]],-.034*j,s,.067);
       panel(g,plate,[[.056,.1],[.743,1.416],[.731,1.04],[.188,-.048]],.052,s,.064);
       for(let k of [-1,1])panel(g,signal,[[.11,.119],[.693,1.218],[.59,.868]],k*.098,s,.021);
     }
   }
   const shoulder=group(arms[i]);shoulder.rotation.z=s*.29;
   loft(shoulder,dark,[[-.455,.316,.36],[-.32,.359,.422],[.034,.373,.43],[.202,.171,.197]],0,12);
   if(oni){
     for(let n=0;n<3;n++){
       const y=-.37+.201*n,r=.51-.033*n;
       loft(shoulder,n===2?plate:steel,[[y,r,.48],[y+.204,r-.103,.417],[y+.23,r-.147,.356]],.008,10);
       loft(shoulder,alloy,[[y,r+.014,.495],[y+.043,r,.492]],0,10);
     }
     panel(shoulder,alloy,[[.048,.139],[.484,.473],[.385,.057],[.194,-.153]],0,s,.134);
   }else if(cat){
     loft(shoulder,alloy,[[-.192,.349,.42],[-.05,.422,.46],[.169,.352,.384],[.251,.21,.271]],.008,12);
     for(const [k,y] of [-.33,-.247].entries())loft(shoulder,k?signal:plate,[[y,.387,.45],[y+.047,.393,.457]],0,12);
     panel(shoulder,plate,[[-.117,.191],[.159,.148],[.198,.026],[.015,.036]],.423,s,.037);
   }else{
     loft(shoulder,plate,[[-.275,.381,.438],[-.071,.43,.481],[.2,.316,.396],[.28,.155,.21]],.008,8);
     panel(shoulder,signal,[[-.24,.074],[.152,.246],[.3,.057],[.15,-.17]],.404,s,.04);
     panel(shoulder,dark,[[-.139,.061],[.115,.158],[.183,.077],[.107,-.088]],.445,s,.04);
   }
   for(const [j,limb] of [elbows[i],knees[i]].entries()){
     const a=group(limb);a.rotation.z=s*(j?.09:.18);const h=j?.89:.55,v=j?1.05:1;
     loft(a,dark,[[-h,.246*v,.296],[-h+.06,.323*v,.348],[-.143,.362*v,.37],[.027,.29,.284]],.008,12);
     loft(a,plate,[[-h+.17,.34*v,.359],[-.13,.38*v,.393],[-.04,.356*v,.325]],0,12);
     loft(a,signal,[[-h+.068,.338*v,.362],[-h+.128,.341*v,.368]],0,12);
     if(oni){
       for(let row=0;row<(j?3:2);row++){
         const y=-.1-row*.17;
         cut(a,alloy,[[-.22,y],[0,y+.09],[.22,y],[0,y-.066]],.381,.063);
       }
     }else if(cat){
       cut(a,alloy,[[-.184,-.1],[0,.038],[.184,-.1],[.159,-h+.19],[0,-h+.1],[-.159,-h+.19]],.373,.056);
       cut(a,plate,[[-.079,-.087],[0,-.024],[.078,-.087],[0,-h+.19]],.407,.023);
       panel(a,signal,[[.295,-.222],[.41,.026],[.37,-h+.192],[.29,-h+.082]],0,s,.06);
     }else{
       panel(a,dark,[[.11,-.044],[.507,.22],[.375,-.224],[.107,-h+.092]],.082,s,.197);
       panel(a,signal,[[.151,-.159],[.467,.147],[.336,-.14],[.136,-h+.154]],.182,s,.02);
       cut(a,signal,[[-.084,-.177],[0,-.055],[.084,-.177],[0,-h+.148]],.393,.031);
     }
   }
 }
 cut(head,oni?signal:edge,[[0,.612],[.094,.393],[0,.32],[-.094,.393]],.641,.04);
}
