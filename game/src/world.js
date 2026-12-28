// A finished rider's race clock and distance must stay frozen for standings,
// rewards and replay verification. Only the rendered board crosses the run-out.
function finishGlide(s,field,clock,reduce){
  if(!s.done||s.endless||s.out||s.d<s.c.len)return s;
  const place=Core.place(s,field)-1;
  const age=Math.max(0,(clock-s.t)/60);
  const travel=56-7*place;
  // The same initial glide speed keeps every finish in arrival order.
  const u=Math.min(1,age*13/travel);
  const lane=[0,-1,1,-2,2][place]??0;
  const drift=Math.min(1,age/1.85),blend=drift*drift*(3-2*drift);
  const x=s.x+(lane*2.4-s.x)*blend;
  return {...s,d:s.d+travel*u*(2-u),x,lane:x/2.4,
    y:(s.y||0)*Math.max(0,1-age*3),stun:0,air:0,spin:0,rush:0,boost:0,
    finishFx:reduce?0:(s.finishFx??Math.min(1,age/3.2))};
}
// Use the original impact tick across revive, spectator and replay camera changes.
const fallTicks = 46;
function fallProgress(s, clock=s.t){
  return Math.max(.001, Math.min(1, (Math.max(s.t,clock)-s.fell)/fallTicks));
}
function mountain() {
  const T = THREE,
    $ = (id) => document.getElementById(id),
    pi = Math.PI,
    { random, clamp } = Core;
  const renderer = new T.WebGLRenderer({
    canvas: $('gl'),
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const camera = new T.PerspectiveCamera(60, 1, 0.12, 220),
    L = new T.Vector3(),
    obj = new T.Object3D();
  let studioRenderer,
    studioCanvas,
    studioWidth = 0,
    studioHeight = 0,
    scene,
    r,
    cursor = 0,
    actor,focusSlot=-1,focusName,
    gear,
    skyID,
    lastId,
    turn,
    clouds,
    camX = 0,
    yaw = 0,
    camY = 0,
    fov = 58,
    low = false,
    items = [],
    chunks = [],
    other = [],
    particles, resolutionScale=1,frameCost=16,adaptAt=0,viewWidth=1,viewHeight=1,
    trail = [],
    bits = [],
    tim = 0;
  const geo = {
    box: new T.BoxGeometry(),
    ball: new T.SphereGeometry(1, 22, 14),
    low: new T.IcosahedronGeometry(1, 0),
    fir: new T.ConeGeometry(1, 1, 9),
    ring: new T.TorusGeometry(1, 0.09, 7, 28),
    disc: new T.CircleGeometry(1, 28),
    pole: new T.CylinderGeometry(1, 1, 1, 10),
    plane: new T.PlaneGeometry(),
  };
  {
    let p = [],
      rng = Core.random('spruce');
    for (let k = 0; k < 13; k++) {
      let t = (k * 2 * pi) / 13,
        g = ((k + 1) * 2 * pi) / 13,
        j = (g + t) * 0.5;
      let tip = [0.14, 0.63, 0],
        v = [Math.sin(t) * 0.73, -0.32, Math.cos(t) * 0.73],
        q = [Math.sin(g) * 0.73, -0.32, Math.cos(g) * 0.73],
        f = [Math.sin(j) * 1.08, -0.5 - rng() * 0.2, Math.cos(j) * 1.08],
        m = [Math.sin(j) * 0.63, -0.109, Math.cos(j) * 0.63];
      p.push(
        ...tip,
        ...v,
        ...m,
        ...tip,
        ...m,
        ...q,
        ...m,
        ...v,
        ...f,
        ...m,
        ...f,
        ...q,
        ...f,
        ...v,
        0,
        -0.42,
        0,
        ...q,
        ...f,
        0,
        -0.42,
        0,
      );
    }
    geo.pine = new T.BufferGeometry();
    geo.pine.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.pine.computeVertexNormals();
  }
  const matCache = {},
    cache = {};
  function mat(color, flat = false) {
    let k = color + ':' + flat;
    if (!matCache[k])
      matCache[k] = flat ? new T.MeshBasicMaterial({ color }) : new T.MeshLambertMaterial({ color });
    return matCache[k];
  }
  // Three normally walks even hidden subtrees. Off-course chunks and
  // pickups can wait until they enter the camera's visibility window.
  class CourseGroup extends T.Group {
    updateMatrixWorld(force) {
      if(this.visible)super.updateMatrixWorld(force);
    }
  }
  function node(par, x = 0, y = 0, z = 0, course = false) {
    let a = course ? new CourseGroup() : new T.Group();
    a.position.set(x, y, z);
    par.add(a);
    return a;
  }
  function part(par, type, col, x, y, z, w, h, d, flat = false) {
    let m = new T.Mesh(
      typeof type === 'string' ? geo[type] : type,
      typeof col === 'object' ? col : mat(col, flat),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    par.add(m);
    return m;
  }
  function canvasMat(key, w, h, paint, repeat) {
    if (cache[key]) return cache[key];
    let el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    let ctx = el.getContext('2d');
    paint(ctx, w, h);
    let tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
    if (repeat) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
    }
    return (cache[key] = new T.MeshBasicMaterial({
      map: tex,
      transparent: !repeat,
      depthWrite: !!repeat,
      side: T.DoubleSide,
    }));
  }
  function sign(label, bg = '#073d9e', c = 'white') {
    return canvasMat('sign' + label + bg, 768, 144, (a, w, h) => {
      a.fillStyle = bg;
      a.fillRect(0, 0, w, h);
      a.fillStyle = c;
      a.textAlign = 'center';
      a.font = '104px Rush';
      a.fillText(label, w / 2, 117, w * 0.93);
    });
  }
  function shadow(parent, x, y, z, w, d) {
    let m = canvasMat('shade', 96, 96, (a) => {
      let g = a.createRadialGradient(48, 48, 1, 48, 48, 48);
      g.addColorStop(0, '#183981a3');
      g.addColorStop(0.57, '#2055b26b');
      g.addColorStop(1, '#1e60bb00');
      a.fillStyle = g;
      a.fillRect(0, 0, 96, 96);
    });
    let q = part(parent, 'plane', m, x, y, z, w, d, 1);
    q.rotation.x = -pi / 2;
    return q;
  }
  const blue = 0x4e9deb,
    ink = 0x062457,
    snow = 0xf5fcff,
    red = 0xff4421,
    green = 0x04f2c7;
  // Light only the wearables. The fur, skin, face, and contours use the original
  // materials. Object-space grain stays attached to the rig through every trick.
  const finishes=new Map(),wearClock={value:0};
  function fitFinish(root,deck,collar,kit){
    const which=node=>{
      for(let p=node.parent;p&&p!==root;p=p.parent){
        if(p===deck)return 0;
        if(p===collar)return 1;
      }
      return 2;
    };
    root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const slot=which(mesh),id=kit[slot],record=Core.gear[id],base=mesh.material;
      if(!record||base?.userData?.yeti||mesh.userData.yeti)return;
      const printed=slot!==2&&!!base.map;
      if(mesh.name!=='Sculpt'&&!printed)return;
      // Sharing one program per material type avoids a draw call for extra VFX.
      const key=id+':'+base.uuid;
      let mat=finishes.get(key);
      if(!mat){
        const cy=Core.cyber(id),family=cy?(id-112)%3:(id>=73&&id<=96?(id-73)%8:id%8);
        const festive=rarity(id)==='Christmas',radiant=festive||radiantGear(id),steel=slot===0||cy&&slot===2;
        const ink=new T.Color(cy?['#17eeff','#ff9818','#fa49ff'][family]:record[6]||record[3]);
        if(!cy)ink.lerp(new T.Color('#c8faff'),.23);
        mat=base.clone();
        if(mat.isMeshStandardMaterial){
          mat.metalness=steel ? .32:(slot===1 ? .025:.075);
          mat.roughness=slot===1 ? .81:steel ? .37:.69;
        }
        mat.name=record[0]+' / '+(printed?'print':'trim');
        // Lower tiers retain the material's natural lighting, without a time uniform or extra light.
        if(!radiant){
          finishes.set(key,mat);
          mesh.material=mat;
          return;
        }
        mat.customProgramCacheKey=()=> 'wear-surface-epic';
        mat.onBeforeCompile=program=>{
          Object.assign(program.uniforms,{
            wearTime:wearClock,wearInk:{value:ink},wearFestive:{value:festive?1:0},
            wearParams:{value:new T.Vector3(slot,family,cy?1:0)}
          });
          program.vertexShader='varying vec3 wearPos;\n'+program.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nwearPos=position;');
          program.fragmentShader='varying vec3 wearPos;uniform vec3 wearInk;uniform vec3 wearParams;uniform float wearTime;uniform float wearFestive;\n'+
            program.fragmentShader.replace('#include <opaque_fragment>',`
              float part=wearParams.x, family=wearParams.y, mech=wearParams.z;
              vec3 dye=diffuseColor.rgb;
              float topChannel=max(max(dye.r,dye.g),dye.b);
              float saturation=topChannel-min(min(dye.r,dye.g),dye.b);
              // Weave, etched aluminium and the signal seams use different scales.
              vec2 cut=vec2(wearPos.x+.27*wearPos.z,wearPos.y+.12*wearPos.z);
              if(part<.5) cut=vec2(wearPos.x*.43,wearPos.z+.25*wearPos.y);
              #ifdef USE_MAP
                cut=(vMapUv-.5)*vec2(2.1,.69);
              #endif
              float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.65);
              float linear=cut.y+.43*abs(cut.x);
              float radius=length(vec2(cut.x,cut.y-.245));
              float u=wearTime*(1.92+family*.11);
              float wave=linear*9.0-u;
              if(family<.5) wave=abs(cut.x)*9.+linear*3.-u*1.7;
              else if(family<1.5) wave=radius*13.-u*1.13;
              else if(family<2.5) wave=linear*11.+cos(cut.x*10.+u*.73)*1.6-u;
              else wave+=family*1.7+sin(cut.x*(family+1.)+.64*u);
              float pulse=pow(.5+.5*cos(wave),6.);
              float enamel=smoothstep(.04,.34,saturation);
              float trim=smoothstep(.28,.86,topChannel)*smoothstep(.14,.62,dot(normalize(dye+vec3(.0001)),normalize(wearInk)));
              float grain=0.;
              #ifndef LAMBERT
                vec2 loom=vec2(cut.x+cut.y,cut.x-cut.y)*(part==1.?132.:76.);
                float resolve=1.-smoothstep(1.,3.,max(fwidth(loom.x),fwidth(loom.y)));
                grain=resolve*sin(loom.x)*sin(loom.y);
              #endif
              float gloss=pow(.5+.5*cos(5.2*normal.x+1.85*normal.y+linear*4.-u*.62),14.);
              vec3 lightEdge=mix(wearInk,vec3(.91,.97,1.),.61);
              if(wearFestive>.5){
                // A continuous warm lift across the fabric, without glitter or grain.
                float breath=.5+.5*sin(wearTime*1.85);
                vec3 silk=mix(dye,wearInk,.28);
                outgoingLight+=silk*(.10+.11*breath)*(.52+.48*enamel)
                              +lightEdge*(rim*.18+trim*(.06+.095*breath));
              }else{
                outgoingLight*=1.+grain*(part==1. ? .15:.095);
                outgoingLight+=lightEdge*(.006+.069*enamel+mech*.063)*gloss;
                outgoingLight+=lightEdge*rim*(.141+.078*mech);
                outgoingLight+=wearInk*((.015+.12*mech)*enamel*pulse+
                  trim*(.06+.26*pulse+mech*(.12+.72*pulse)));
              }
              #include <opaque_fragment>
            `);
        };
        finishes.set(key,mat);
      }
      mesh.material=mat;
    });
  }
  function dressed(par, kit, mini = false, studio = false, only = '', hide = false, moves=[]) {
    const K = IceKit.create(mini),
      root = K.group(par),
      pivot = K.group(root),
      deck = K.group(pivot);
    const [board, scarf, id] = kit,
      outfit = Core.gear[id][8] ?? id;
    if (!studio) pivot.scale.setScalar(0.456);
    const drawn = only ? null : makeYeti(K, pivot, mini, id, hide ? null : scarf, studio);
    const collar = drawn?.collar || K.group(pivot, 0, 4.43);
    if (only !== 'scarf') makeBoard(K, deck, mini, board);
    let { tail, links } =
      only !== 'board' && (!hide || only === 'scarf')
        ? makeScarf(K, collar, mini, scarf, id)
        : { tail: K.group(collar), links: [] };
    IceKit.pack(root, [pivot, deck, collar, tail, ...links, ...(drawn?.joints || [])], mini, drawn?.sew);
    tail.rotation.y = -1.91;
    fitFinish(root,deck,collar,kit);

    let shade = shadow(par, 0, studio ? -0.14 : 0.024, 0, studio ? 6.2 : 3.18, studio ? 2.21 : 1.54);
    shade.visible = !only;
    return { drawn, root, pivot, deck, tail, links, shade };
  }
  function wind(a, t, scale = 1) {
    wearClock.value=prefs.reduce?0:performance.now()*.001;
    a.links.forEach((v, i) => {
      const amplitude=(1+.27*(a.tuck||0))*(scale>1?.88:1)*(i<2?.46:1);
      v.rotation.x = 0.13 * Math.cos(t * 8 - i * 0.75) * amplitude - 0.016;
      v.rotation.y = 0.106 * Math.sin(t * 6 - i * 0.71) * amplitude - .036*(a.edge||0);
      v.rotation.z = 0.052 * Math.sin(t * 9 - i * 0.46) * amplitude;
    });

  }
  function boardLift(s) {
    if (s.out) return 0;
    if (s.air) return s.total === 70 ? 0.764 * s.air / 70 : 0;
    // The local rider and rivals use the same ramp surface, even across a slow frame.
    for(let n=Math.max(0,s.idx-1);n<s.list.length && s.list[n].d<s.d+3.4;n++){
      const a=s.list[n], gap=a.d-s.d;
      if (gap>=0 && a.type==='ramp' && Math.abs(a.x-s.x)<1.36) return 0.785-gap*.202;
    }
    return 0;
  }
  const powerColors=[0xffffff,0x70cfff,0xb055ff,0xbaf7ff,0x37f8ff,0xff8d27,0xffde23,0x2163ef,0xff41bb];
  function powerEffects(a,s,t,reduce){
    const guard=s.ward>0,revive=s.reviveFX>0,spell=s.hitFX>0?s.hitID:s.castFX>0?s.castID:0;
    if(s.out||s.done||(!guard&&!revive&&!spell)){
      if(a.power)a.power.group.visible=false;
      return;
    }
    if(!a.power){
      const group=node(a.root,0,1.12,0);
      const basic=()=>new T.MeshBasicMaterial({transparent:true,depthWrite:false});
      const rim=new T.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms:{ink:{value:new T.Color()},shine:{value:1},clock:{value:0}},
        vertexShader:'varying vec3 N;varying vec3 V;varying vec3 local;void main(){local=position;vec4 pos=modelViewMatrix*vec4(position,1.0);N=normalize(normalMatrix*normal);V=-pos.xyz;gl_Position=projectionMatrix*pos;}',
        fragmentShader:`
          varying vec3 N,V,local;
          uniform vec3 ink;
          uniform float shine,clock;
          void main(){
            float edge=1.-clamp(dot(normalize(N),normalize(V)),0.,1.);
            vec3 p=normalize(local);
            vec2 uv=p.xy*vec2(5.,5.5);
            vec2 unit=vec2(1.73205,1.);
            vec2 a=mod(uv,unit)-.5*unit;
            vec2 b=mod(uv+.5*unit,unit)-.5*unit;
            vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
            float d=max(dot(cell,vec2(.866025,.5)),cell.y);
            float grid=smoothstep(.46-fwidth(d),.5,d);
            float wave=pow(.5+.5*cos((p.y-.17*p.x)*9.-clock*4.),7.);
            float alpha=.045+edge*edge*shine+grid*(.055+.41*edge+.2*wave)+.075*wave;
            gl_FragColor=vec4(mix(ink,vec3(.8,1.,1.),min(.96,.72*edge+grid*.32+wave*.2)),min(.96,alpha));
          }`
      });
      const shell=part(group,'ball',rim,0,.05,0,1.43,1.55,1.43);
      const halo=part(group,new T.TorusGeometry(1,.023,5,42),basic(),0,0,0,1,1,1);
      const motes=new T.InstancedMesh(geo.low,basic(),28);
      motes.frustumCulled=false;
      group.add(motes);
      for(const m of [shell,halo,motes])m.userData.castEffect=true;
      a.power={group,shell,halo,motes};
    }
    const {group,shell,halo,motes}=a.power;
    group.visible=true;
    const c=powerColors[spell]||0x5acbff;
    const phase=reduce?0:t;
    shell.visible=guard;
    shell.material.uniforms.clock.value=phase;
    shell.material.uniforms.shine.value=1.4+.23*Math.cos(phase*5);
    shell.material.uniforms.ink.value.set(s.hitFX?c:0x078dff);
    const cycle=phase%1;
    halo.visible=guard||revive||spell===8||spell===2||spell===7;
    halo.material.color.set(revive?0x238dff:guard?0x45faff:c);
    halo.material.opacity=revive?Math.min(1,s.reviveFX/28):.83;
    const height=guard?.84*Math.sin(phase*3):-.91;
    halo.position.y=height;
    halo.rotation.set(Math.PI/2,0,0);halo.scale.setScalar(guard?Math.sqrt(2-height*height):1.18);halo.scale.z=.26;halo.scale.y*=.99;
    if(halo.visible&&!guard&&!revive){
      halo.position.y=spell===8?.81:-1.02;
      halo.scale.setScalar(.71+.94*cycle);
      halo.material.opacity=.9*(1-cycle*cycle);
    }
    motes.count=low||reduce?12:28;
    motes.material.opacity=revive?Math.min(1,s.reviveFX/28):.93;
    const hue=revive?0x2ba2ff:c;
    if(a.power.hue!==hue){
      // Per-instance highlights share one geometry and one draw for all particles.
      a.power.hue=hue;
      const tint=new T.Color(hue),white=new T.Color(0xffffff),accent=tint.clone().lerp(white,.48);
      for(let j=0;j<28;j++)motes.setColorAt(j,j%5===1?white:j%3===1?accent:tint);
      motes.instanceColor.needsUpdate=true;
    }
    for(let j=0;j<motes.count;j++){
      const index=revive?j>>1:j;
      const n=(index*.581+phase*(spell===5?.94:.65))%1;
      let angle=index*2.4+phase*(spell===3?7:spell===8?-4:2.1);
      let radius=revive?.89+n*.39:guard?1.32:1.1, y=n*2.65-1.1,z=0;
      let w=.035+.05*Math.sin(Math.PI*n),h=w,l=w;
      if(revive){
        const pulse=.25+.75*Math.pow(.5+.5*Math.cos(8*phase+index),2);
        w*=pulse;h=w*(j%2?2.9:.4);l=w*.42;w*=j%2?.44:2.5;
      }
      else if(spell===5){
        angle=(j%2?1:-1)*(1.57+.22*Math.sin(j*5));
        radius=.48+n*.52;y=-.81+.11*Math.cos(j*3+phase*10);z=n*3.65;w*=.58;h*=.6;l=.21+.66*(1-n);
      }else if(spell===6){
        angle=(j%3)*2.094+phase*3+.18*Math.sin(j*4+phase*19);
        h*=3.4;w*=.71;radius+=.14*Math.sin(j*4+phase*15);
      }else if(spell===2){
        y=-1.04+.1*n;h*=3+5*n;w*=1.6;radius+=n*.3;
      }else if(spell===7){
        radius=.55+1.18*n;y=-.98+Math.sin(n*pi)*.16;w*=1.6;l*=2.4;
      }else if(spell===8){
        y=.6+(j%3)*.19;radius=.57+.8*cycle;angle=j*2*pi/motes.count-3*phase;w*=1.6;h*=.58;
      }else if(spell===3){
        angle=n*6.28+phase*4+(j%2)*pi;radius=1.44-.73*n;y=1.7-2.72*n;l*=2.35;
      }else if(spell===1){
        angle=phase*7+n*7+pi*(j%2);radius=1.1*(1.-n)+.26;z-=n*3.5;w*=1.25;
      }else if(guard){
        y=2.78*n-1.34;radius=Math.sqrt(Math.max(0,1.-y*y/2.4))*1.43;w*=.59;h*=1.8;
      }
      obj.matrix.makeScale(w,h,l);
      obj.matrix.setPosition(Math.sin(angle)*radius,y,z+Math.cos(angle)*radius);
      motes.setMatrixAt(j,obj.matrix);
    }
    motes.instanceMatrix.needsUpdate=true;
  }
  function place(a, x, y, d, lean, spin, t, crash, intro = 0, meta = {}, reduce = false) {
    // Per-rider visual response only. Skip blending across a seek or respawn.
    const dt=t-a.poseClock;
    const moving=!reduce && !meta.out && !meta.down && !meta.finishFx;
    const continuous=moving && dt>=0 && dt<.22 && !meta.reviveFX;
    const tucking=moving && meta.rush ? 1 : 0;
    if(continuous){
      lean+=(a.edge-lean)*Math.exp(-21*dt);
      a.tuck=tucking+(a.tuck-tucking)*Math.exp(-9*dt);
      if(a.inAir && !meta.air && !crash)a.touchdown=t;
    }else{
      a.tuck=tucking;
      a.touchdown=-1;
    }
    a.poseClock=t;
    a.edge=lean;
    a.inAir=!!meta.air;
    const u=clamp((t-a.touchdown)/.34,0,1);
    const compression=continuous&&!a.inAir&&u<1 ? Math.sin(Math.PI*Math.pow(u,.69)) : 0;
    const xx = curve(d) + x,
      ang = pi + 0.19 + lean * 0.34 + 0.1 * intro;
    a.root.position.set(xx, y, -d);
    a.root.rotation.z=0;
    powerEffects(a,meta,t,reduce);
    playMove(a, {
      t,
      ang,
      lean,
      spin,
      air: y,
      stun: crash,
      intro,
      moves: meta.moves || [0, 13, 26, 39, 52],
      finish: meta.finishFx || 0,
      out: !!meta.out,
      studio: false,
      reduce,
      rush: !!meta.rush,
      compression,
      tuck:a.tuck,
    });
    const down=meta.out?clamp(((meta.finishFx||0)-.45)/.33,0,1):0;
    wind(a, t);
    if(down){
      a.links.forEach(link=>{link.rotation.y*=1-down;link.rotation.x*=1-down});

    }
    a.shade.position.set(xx + 0.08, 0.022, -d + 0.09);
    a.shade.scale.set(3.18+1.25*down,1.54+.78*down,1);
    a.shade.rotation.z = ang+(a.pivot.rotation.y-ang+pi/2)*down;
  }
  function curve(d) {
    return 7 * Math.sin(0.021 * d + turn) + 4.6 * Math.sin(0.033 * d) + 2.6 * Math.cos(0.047 * d);
  }
  function instanced(group) {
    let batch = {};
    return {
      put(type, col, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0, flat = false) {
        let key = type + ':' + flat;
        obj.position.set(x, y, z);
        obj.scale.set(w, h, d);
        obj.rotation.set(rx, ry, rz);
        obj.updateMatrix();
        (batch[key] ??= { type, flat, arr: [] }).arr.push([obj.matrix.clone(), new T.Color(col)]);
      },
      finish() {
        for (let { arr, type, flat } of Object.values(batch)) {
          let a = new T.InstancedMesh(geo[type], mat(0xffffff, flat), arr.length);
          arr.forEach(([mx, c], i) => {
            a.setMatrixAt(i, mx);
            a.setColorAt(i, c);
          });
          group.add(a);
        }
      },
    };
  }
  function landmarks(st, id, put, g) {
    const rnd = random('ridge/' + id + '/' + st),
      courseColor = [0xfe5525, 0xffbd61, 0x49efff, 0xffda57][id];
    let idx = Math.floor(st / 48),
      d = st + 16,
      x = curve(d);
    const midnight = id === 1 || id === 3;
    function bulb(x, y, z, size, col) {
      put('low', col, x, y, z, size, size, size, 0, 0, 0, true);
    }
    function beam(x, y, dx, dy, z, thick, col, flat = false) {
      put(
        'box',
        col,
        x + dx / 2,
        y + dy / 2,
        z,
        Math.hypot(dx, dy) + 0.01,
        thick,
        thick,
        Math.atan2(dy, dx),
        0,
        0,
        flat,
      );
    }
    // Tall peaks outside the winding track. Tilted blocks break up the snow line.
    if (!low)
      for (const side of [-1, 1]) {
        const px = x + side * (32 + 12 * rnd()),
          h = 9 + 18 * rnd(),
          rz = 0.26 * side * rnd();
        put('low', midnight ? 0x414272 : 0x538ac4, px, 0.4, -d, 13, h, 19, rz, idx);
        put(
          'low',
          midnight ? 0xadb0ec : 0xdaeeff,
          px - h * rz * 0.42,
          h * 0.41,
          -d,
          10,
          h * 0.68,
          15,
          rz,
          idx,
        );
        for (let i = 0; i < 5; i++) {
          const v = px - side * (4 + rnd() * 12),
            height = h * (0.24 + rnd() * 0.48);
          put(
            'low',
            midnight ? 0x60699b : 0x6791bd,
            v,
            h * 0.1,
            -d - i * 3,
            5,
            height,
            5,
            rz + 0.2,
            idx + i,
          );
          put(
            'low',
            midnight ? 0xadbef0 : 0xe4f9ff,
            v - side * 0.55,
            h * 0.1 + height * 0.42,
            -d - i * 3,
            3.96,
            height * 0.67,
            4.6,
            rz + 0.13,
            idx + i,
          );
        }
      }
    if (idx < 0) return;
    if (id === 2) {
      // Sui's aquamarine tunnels and prismatic ice deposits.
      for (const side of [-1, 1]) {
        for (let k = 0; k < 6; k++) {
          const q = st + 2 + k * 8,
            h = 1.6 + 3.8 * rnd(),
            u = curve(q) + side * (8 + rnd() * 1.5),
            lean = side * (0.18 + 0.36 * rnd());
          put('low', k % 2 ? 0x06b9d0 : 0x218fd4, u, h * 0.34, -q, 0.85, h * 0.64, 0.84, lean, 0);
          put('low', 0x9cffff, u - h * lean * 0.27, h * 0.74, -q, 0.51, h * 0.34, 0.54, lean, 0);
        }
      }
      if (idx % 3 === 0)
        for (let k = 0; k < 3; k++) {
          const q = st + 9 + 8 * k,
            c = curve(q);
          for (const s of [-1, 1]) {
            const path = [
              [6.96, 0.08],
              [6.96, 3.5],
              [4.3, 7.1],
              [0, 8.36],
            ];
            for (let i = 1; i < path.length; i++) {
              const [u, v] = path[i - 1],
                [u2, v2] = path[i];
              for (const [z, width, color] of [
                [0, 0.79, 0x103d73],
                [0.27, 0.44, 0x1394d2],
                [0.46, 0.134, k === 1 ? 0xffffff : 0x66fffc],
              ])
                beam(c + s * u, v, s * (u2 - u), v2 - v, -q + z, width, color, z > 0.4);
            }
            put('box', 0x194572, c + s * 6.93, 0.59, -q, 1, 1.18, 1.27);
          }
          put('ring', 0x80ffff, c, 7.28, -q + 0.35, 0.61, 0.61, 0.61, 0, 0, 0, true);
          bulb(c, 7.28, -q + 0.35, 0.23, 0xffffff);
        }
    }
    if (id === 1 || id === 3) {
      const height = id === 3 ? 8.65 : 7.47;
      if (idx % 2 === 0) {
        for (let j of [-1, 1]) {
          put('pole', 0x1e2f58, x + 7.2 * j, height / 2, -d, 0.125, height, 0.125);
          put('pole', 0xfcb345, x + 7.2 * j, height - 0.34, -d, 0.18, 0.42, 0.18);
          bulb(x + 7.2 * j, height + 0.04, -d, 0.23, 0xfff7bd);
        }
        const sag = (u) => height - 1.68 + 0.0305 * u * u;
        for (let k = 0; k < 24; k++) {
          const u = k * 0.6 - 7.2,
            y = sag(u);
          beam(x + u, y, 0.6, sag(u + 0.6) - y, -d, 0.045, 0x19263e);
          const color = (
            id === 3 ? [0xff4a4a, 0x56fcb3, 0xffe38c, 0xa4daff] : [0xffaa4e, 0xffdc98, 0xff7b76]
          )[k % (id === 3 ? 4 : 3)];
          bulb(x + u, y - 0.13, -d, 0.109, color);
          if (k % 4 === 0) {
            put('pole', 0x58394d, x + u, y - 0.26, -d, 0.028, 0.51, 0.028);
            put('pole', 0x702a33, x + u, y - 0.54, -d, 0.186, 0.13, 0.186);
            put('pole', color, x + u, y - 0.803, -d, 0.168, 0.42, 0.168, 0, 0, 0, true);
            put('pole', 0xffb944, x + u, y - 1, -d, 0.19, 0.07, 0.19);
            bulb(x + u, y - 1.13, -d, 0.079, 0xffef97);
          }
        }
      }
      if (id === 1 && idx % 3 === 1) {
        let data = [
          [-1, 0xffb784],
          [1, 0x99e7ff],
        ];
        for (const [side, lamp] of data) {
          const u = x + side * 14.5,
            h = 8 + rnd() * 6;
          put('pole', 0x243552, u, h / 2, -d, 2.21, h, 2.21);
          put('pole', lamp, u, h - 0.6, -d, 2.27, 1.1, 2.27, 0, 0, 0, true);
          put('pole', 0x191e49, u, h, -d, 2.6, 0.45, 2.6);
          put('fir', 0x76499f, u, h + 1.9, -d, 2.8, 3.87, 2.8);
          put('fir', 0xd7ecff, u, h + 2.32, -d, 2.4, 3.42, 2.4);
          for (let j = -2; j <= 2; j++)
            put(
              'box',
              0x181a38,
              u + Math.sin(j * 0.65) * 2.35,
              h - 0.6,
              -d + Math.cos(j * 0.65) * 2.35,
              0.17,
              1.36,
              0.17,
            );
          bulb(u, h + 4.05, -d, 0.27, lamp);
        }
      }
    }
    if (id === 0) {
      // Red avalanche galleries, trusses, hanging pennants and searchlights.
      if (idx % 4 === 1)
        for (let k = 0; k < 3; k++) {
          const q = st + 3 + k * 9,
            c = curve(q),
            red = 0xdc491e,
            navy = 0x173054;
          for (const s of [-1, 1]) {
            put('box', red, c + s * 7, 3.88, -q, 0.47, 7.8, 0.64);
            put('box', navy, c + s * 7, 0.68, -q, 1, 1.36, 1);
            beam(c + s * 7, 4, -s * 3.2, 3.4, -q, 0.38, red);
            put('box', 0xffd037, c + s * 7, 2.3, -q, 0.54, 0.44, 0.71);
            for (let l = 0; l < 3; l++) bulb(c + s * (4.88 + l * 0.51), 7.08, -q, 0.139, 0xffeead);
          }
          for (let j = 0; j <= 1; j++) put('box', navy, c, 7.36 + j * 1.15, -q, 15, 0.2, 0.72);
          for (let j = 0; j < 12; j++)
            beam(c - 7.15 + j * 1.19, j % 2 ? 8.47 : 7.36, 1.19, j % 2 ? -1.11 : 1.11, -q, 0.16, red);
          put('box', 0xf3faff, c, 8.73, -q, 15.38, 0.27, 1);
        }
      for (let j of [-1, 1]) {
        let u = x + 8.2 * j;
        put('pole', 0x123163, u, 3.4, -d, 0.099, 6.8, 0.099);
        put('box', 0x164174, u, 6.41, -d, 1.5, 0.87, 0.28);
        for (let i = 0; i < 6; i++)
          bulb(u + ((i % 3) - 1) * 0.43, 6.22 + Math.floor(i / 3) * 0.38, -d + 0.17, 0.16, 0xfff8cc);
      }
    }
  }
  let practiceGate=false;
  function terrain(c, id, offset = 0, loop = false) {
    const twilight = id === 1;
    let snowmat = canvasMat(
      'snow' + id,
      1024,
      1024,
      (a, w, h) => {
        let g = a.createLinearGradient(0, 0, w, 0),
          rand = random(958);
        let palette = [
          ['#a4cefa', '#e8f8ff', '#f6fcff'],
          ['#8c84cc', '#bfc8ff', '#d7dcff'],
          ['#8ad8e0', '#dbfcff', '#edfeff'],
          ['#84a4d4', '#c0e1f8', '#e1f7ff'],
        ][id];
        for (let [p, k] of [
          [0, 0],
          [0.15, 1],
          [0.5, 2],
          [0.85, 1],
          [1, 0],
        ])
          g.addColorStop(p, palette[k]);
        a.fillStyle = g;
        a.fillRect(0, 0, w, h);
        for (let i = 0; i < 3500; i++) {
          a.fillStyle = rand() < 0.56 ? '#6188ba13' : '#ffffff58';
          a.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 88);
        }
        for (let i = 1; i < 5; i++) {
          a.fillStyle = '#6096e535';
          a.fillRect((w * i) / 5 - 1, 0, 3, h);
          a.fillStyle = '#ffffff8f';
          a.fillRect((w * i) / 5 + 2, 0, 2, h);
        }
        for (let j of [0, 1]) {
          let sy = 150 + j * 500;
          a.fillStyle = '#3664a01c';
          a.beginPath();
          a.moveTo(0, sy - 105);
          for (let k = 0; k < 9; k++) {
            let x = 431 * Math.pow(k / 8, 0.89);
            a.lineTo(x, sy + x * 0.48 - 115 + k * 13);
            a.lineTo(x + 42, sy + x * 0.48 - 72 + k * 10);
          }
          a.lineTo(490, sy + 236);
          for (let k = 8; k >= 0; k--) {
            let x = (415 * k) / 8;
            a.lineTo(x, sy + x * 0.48 + 108 - k * 11);
            a.lineTo(x, sy + x * 0.48 + 60 - k * 8);
          }
          a.fill();
        }
        for (let x of [10, 1006]) {
          a.fillStyle = twilight ? '#ff9e7d' : '#2683ea';
          a.fillRect(x, 0, 7, h);
        }
      },
      true,
    );
    for (let st = offset || -48; st < offset + c.len + (loop ? 0 : 140); st += 48) {
      let g = node(scene,0,0,0,true);
      chunks.push([st, g]);
      let b = instanced(g),
        put = b.put;
      function strip(start, end, h0, h1, m) {
        let v = [],
          uv = [],
          ix = [];
        for (let j = 0; j <= 24; j++) {
          let d = st + j * 2,
            x = curve(d);
          v.push(x + start, h0, -d, x + end, h1, -d);
          uv.push(0, d / 12, 1, d / 12);
          let i = j * 2;
          if (j) ix.push(i - 2, i - 1, i, i - 1, i + 1, i);
        }
        let q = new T.BufferGeometry();
        q.setAttribute('position', new T.Float32BufferAttribute(v, 3));
        q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        q.setIndex(ix);
        q.computeVertexNormals();
        part(g, q, m, 0, 0, 0, 1, 1, 1);
      }
      strip(-6, 6, 0, 0, snowmat);
      landmarks(st, id, put, g);
      if (id === 3) {
        strip(-46, -6, 0, 0, mat(0x92b6de, true));
        strip(6, 46, 0, 0, mat(0x92b6de, true));
        decorateVillage(T, g, curve, st, put, canvasMat, low, loop);
        b.finish();
        continue;
      }
      for (let j of [-1, 1]) {
        strip(j < 0 ? -46 : 6, j < 0 ? -6 : 46, 0, 0, mat(twilight ? 0x9eaae5 : 0xc4e5ff, true));
        for (let k = 0; k < 6; k++) {
          let d = st + k * 8,
            x = curve(d) + j * 6.43;
          put('pole', ink, x, 0.59, -d, 0.058, 1.34, 0.058);
          put('pole', k % 2 ? 0xff4e18 : 0x1676ff, x, 0.93, -d, 0.095, 0.65, 0.095);
          put('ball', twilight ? 0xffc133 : snow, x, 1.32, -d, 0.112, 0.112, 0.112, 0, 0, 0, true);
          let nx = curve(d + 8) + j * 6.43;
          if (k % 3 !== 0) {
            for (let h of [0.26, 0.61])
              put(
                'box',
                twilight ? 0xff8b50 : 0x347cc7,
                (x + nx) / 2,
                h,
                -d - 4,
                0.052,
                0.068,
                Math.hypot(x - nx, 8),
                0,
                Math.atan2(x - nx, 8),
                0,
                true,
              );
          } else {
            put('pole', ink, x, 1.85, -d, 0.05, 3.7, 0.05);
            put(
              'box',
              j < 0 ? red : 0x1583f7,
              x + j * 0.386,
              2.84,
              -d,
              0.78,
              1.55,
              0.048,
              0,
              0,
              0,
              true,
            );
            for (let n = 0; n < 2; n++)
              put(
                'box',
                snow,
                x + j * 0.386,
                2.3 + n * 0.19,
                -d + 0.03,
                0.78,
                0.085,
                0.045,
                0.21 * j,
                0,
                0,
                true,
              );
          }
          put(
            'low',
            twilight ? 0xbdcbff : 0xf0faff,
            x + j * (1.9 + r()),
            0.12,
            -d,
            0.9 + r() * 1.6,
            0.35 + r() * 0.72,
            2.8 + r() * 2,
            0,
            r(),
            0,
          );
        }
        for (let k = 0; k < 28; k++) {
          let d = st + r() * 48,
            x = curve(d) + (9.15 + r() * 17) * j,
            scale = 0.58 + r() * 1.23;
          if (r() < 0.19) {
            let color = id === 2 ? 0x148893 : 0x435f91;
            put('low', color, x, 0.35, -d, 2.4 * scale, 2 * scale, 2.3 * scale, 0.12, r());
            put('low', snow, x, 1.38 * scale, -d, 2 * scale, 1.33 * scale, 2.2 * scale, 0.19, r());
            continue;
          }
          put('pole', 0x563633, x, 1 * scale, -d, 0.15 * scale, 2 * scale, 0.15 * scale);
          for (let n = 0; n < 4; n++) {
            let W = (1.57 - n * 0.225) * scale,
              H = (1.98 - n * 0.051) * scale,
              Y = (1.96 + n * 0.994) * scale;
            put(
              'pine',
              twilight ? 0x282b68 : id === 2 ? 0x047f84 : 0x0d5570,
              x,
              Y,
              -d,
              W,
              H,
              W,
              0.035 * j,
              d,
            );
            put(
              'pine',
              n % 2 ? 0xcedffc : 0xecfdff,
              x,
              Y + 0.25 * scale,
              -d,
              W * 0.963,
              H * 0.93,
              W * 0.963,
              0.035 * j,
              d,
            );
          }
          put(
            'low',
            twilight ? 0x808ac0 : 0x97bef5,
            x + 1,
            0.04,
            -d,
            2.25 * scale,
            0.06,
            1.2 * scale,
            0,
            0.3,
            0,
            true,
          );
        }
        if (st % 144 === 0 || twilight) {
          let d = st + 29 + j * 8,
            x = curve(d) + j * (10 + r() * 4);
          put('box', 0x933f28, x, 1.91, -d, 5.6, 3.82, 5);
          put('box', 0x632c28, x, 3.92, -d, 2.4, 2.4, 5, pi / 4);
          put('box', 0x542539, x + 0.97, 5.34, -d - 0.86, 0.62, 2.43, 0.63);
          put('box', snow, x + 0.97, 6.59, -d - 0.86, 0.75, 0.16, 0.75);
          for (let ix = 0; ix < 12; ix++)
            put('box', 0x632b32, x, 0.2 + ix * 0.309, -d, 5.67, 0.04, 5.04);
          for (let ix of [-1, 1])
            put('box', 0x531f28, x + ix * 2.66, 1.77, -d + 2.52, 0.23, 3.47, 0.26);
          for (let side of [-1, 1]) {
            put('box', 0x512b36, x + side * 1.65, 4.15, -d, 4.26, 0.24, 6, 0.59 * -side);
            put('box', snow, x + side * 1.65, 4.41, -d, 4.24, 0.34, 6, 0.59 * -side);
            for (let w of [-1, 1])
              put('box', 0xffc458, x + side * 2.82, 2.32, -d + w * 1.29, 0.09, 1, 1.1, 0, 0, 0, true);
            put('box', 0x411d34, x + side * 1.4, 2, -d + 2.55, 1.57, 1.4, 0.06);
            for (let dx of [-1, 1])
              for (let dy of [-1, 1])
                put(
                  'box',
                  0xffdc85,
                  x + side * 1.4 + dx * 0.341,
                  2 + dy * 0.309,
                  -d + 2.61,
                  0.61,
                  0.548,
                  0.06,
                  0,
                  0,
                  0,
                  true,
                );
            put('box', snow, x + side * 1.4, 1.31, -d + 2.62, 1.8, 0.16, 0.25);
          }
          put('box', 0x5e3641, x, 1.17, -d + 2.55, 1, 2.34, 0.1);
        }
      }
      b.finish();
    }
    if (id !== 3)
      for (let z = offset + 44; z < offset + c.len; z += 193) {
        let g = node(scene, curve(z), 0, -z,true);
        chunks.push([z, g]);
        for (let y of [10.8, 11.35])
          part(g, 'box', ink, 0, y, 0, 70, 0.067, 0.058).rotation.z = 0.079;
        for (let i = -1; i <= 1; i++) {
          let gondola = node(g, i * 13 + 4, 0, 0);
          gondola.rotation.y = 0.38;
          part(gondola, 'box', ink, 0, 10.08, 0, 0.12, 1.85, 0.12);
          part(gondola, 'box', red, 0, 8.33, 0, 2.36, 2, 1.98);
          part(gondola, 'box', 0x132955, 0, 8.55, 0, 2.39, 1, 2.04);
          for (let j of [-1, 1])
            part(gondola, 'box', 0x3277b2, j * 0.56, 8.56, 1.04, 1.01, 0.83, 0.05);
          part(gondola, 'box', snow, 0, 9.46, 0, 2.54, 0.23, 2.24);
          gondola.userData.offset = i * 13 + 4;
          clouds.push(gondola);
        }
      }
    for (let [d, str] of loop
      ? [
          [offset + 32, c.name.toUpperCase()],
          [offset + c.len / 2, 'ENDLESS'],
        ]
      : [
          [85, id === 3 ? 'SNOWBELL VILLAGE' : 'FLURRY RUSH'],
          ...(c.circuit?[[c.len/2,'LAP 2  /  2']]:[]),
          [c.len * 0.33, 'LOFI  /  CLAY'],
          [c.len * 0.67, 'GO FLURRY!'],
          [c.len, practiceGate?'LAP 2':'FINISH'],
        ]) {
      let g = node(scene, curve(d), 0, -d,true);
      chunks.push([d, g]);
      for (let j of [-1, 1]) {
        part(g, 'box', ink, j * 6.12, 3, 0, 0.44, 6, 0.61);
        for (let k = 0; k < 3; k++)
          part(g, 'box', red, j * 6.12, 0.55 + k * 0.8, 0, 0.47, 0.36, 0.66, true);
      }
      part(g, 'box', ink, 0, 6.1, 0, 12.78, 1.92, 0.65);
      part(
        g,
        'plane',
        sign(str, id === 3 ? '#bd153d' : d === c.len ? '#fa4612' : '#0757c9'),
        0,
        6.1,
        0.34,
        12.4,
        1.65,
        1,
      );
      if(d===c.len&&!practiceGate)
        part(g,'plane',sign('FINISH',id===3?'#bd153d':'#fa4612'),0,6.1,-.34,12.4,1.65,1).rotation.y=pi;
      part(g, 'box', snow, 0, 7.16, 0, 13, 0.25, 0.93);
      if (d === c.len&&!practiceGate)
        for (let i = 0; i < 20; i++)
          for (let j = 0; j < 3; j++)
            part(g, 'box', (i + j) % 2 ? ink : snow, i * 0.6 - 5.7, 0.02, j * 0.6, 0.6, 0.03, 0.6);
    }
  }
  function makeItems(s) {
    for (let a of s.list) {
      let ob = node(scene, curve(a.d) + a.x, 0, -a.d,true);
      ob.visible = false;
      items.push([a, ob]);
      let type = a.type;
      if(type==='jewel'){
        const gem=node(ob,0,1.22);
        const face=canvasMat('raceCrystal',128,128,(c)=>{
          // Match the store facet, including the off-center origin of the eight cuts.
          const grad=c.createConicGradient(-Math.PI/4,64,51.2);
          let a=0;
          for(const [col,b] of [['#f8e6ff',.12],['#ec9aff',.28],['#9431ff',.37],['#c575ff',.48],['#fff',.61],['#ad60fd',.76],['#f4a8ff',.88],['#fff',1]]){
            grad.addColorStop(a,col);grad.addColorStop(b,col);a=b;
          }
          c.fillStyle=grad;c.beginPath();
          for(const [x,y] of [[.21,.04],[.79,.04],[1,.38],[.5,.98],[0,.38]])c.lineTo(x*128,y*128);
          c.closePath();c.fill();
        });
        part(gem,'plane',face,0,0,0,1.8,1.8,1);
        shadow(ob,0,.035,0,1.45,.8);
      }else if (type === 'mystery') {
        let bubble = node(ob, 0, 1.17);
        let orb = canvasMat('orb', 512, 512, (a) => {
          a.scale(2,2);
          // One cached texture for the entire course. No extra meshes per bubble.
          const rim=a.createLinearGradient(0,12,0,242);
          for(const [pos,col] of [[0,'#fffaca'],[.38,'#ffd050'],[.58,'#ff9525'],[.85,'#ffed71'],[1,'#fffde0']])rim.addColorStop(pos,col);
          const g=a.createRadialGradient(85,50,2,132,151,143);
          for(const [pos,col] of [[0,'#ffdcff'],[.32,'#d365ff'],[.69,'#8c2bea'],[.91,'#540fbf'],[1,'#271268']])g.addColorStop(pos,col);
          const disk=(r,paint)=>{a.fillStyle=paint;a.beginPath();a.arc(128,128,r,0,2*pi);a.fill()};
          disk(124,'#341b67');disk(120,rim);disk(108,'#fffef2');disk(103,g);
          // Diamond-cut bezel and two thin vitreous reflections.
          for(let k=0;k<24;k++){
            const u=k*pi/12;
            a.fillStyle=k%2?'#fffbe2a3':'#a73a254a';a.beginPath();
            for(const [r,angle] of [[119,u],[109,u+pi/24],[119,u+pi/12]])a.lineTo(128+r*Math.cos(angle),128+r*Math.sin(angle));
            a.fill();
          }
          a.strokeStyle='#95f5ffaf';a.lineWidth=4;a.beginPath();a.arc(128,128,96,.75,2.62);a.stroke();
          a.fillStyle='#fff2';a.beginPath();a.ellipse(109,74,66,30,-.31,0,pi*2);a.fill();
          a.lineCap='round';
          const glint=(x,y,sz)=>{
            a.beginPath();
            for(let k=0;k<8;k++){const len=k%2?sz*.28:sz;a.lineTo(x+Math.cos(k*pi/4)*len,y+Math.sin(k*pi/4)*len)}
            a.fillStyle='#fff';a.fill();
          };
          a.beginPath();a.arc(128,128,91,3.56,4.52);a.strokeStyle='#ffffffaa';a.lineWidth=10;a.stroke();
          glint(54,71,21);glint(201,161,15);glint(181,192,8);
          const question=(color,width,offset)=>{
            a.beginPath();a.moveTo(88,97+offset);a.bezierCurveTo(88,54+offset,169,47+offset,169,95+offset);
            a.bezierCurveTo(169,124+offset,128,124+offset,128,149+offset);
            a.lineWidth=width;a.strokeStyle=color;a.stroke();
            a.fillStyle=color;a.beginPath();a.arc(128,189+offset,width*.53,0,2*pi);a.fill();
          };
          question('#341477',40,4);question('#510d9d',39,0);question('#fff',26,0);
        });
        if(!orb.userData.polished){
          orb.userData.polished=true;
          orb.onBeforeCompile=shader=>{
            shader.uniforms.orbClock=wearClock;
            shader.fragmentShader='uniform float orbClock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
              vec2 st=(vMapUv-.5)*2.;
              vec2 axis=vec2(cos(orbClock*2.2),sin(orbClock*2.2));
              float edge=smoothstep(.69,.93,length(st));
              float beam=dot(st,axis);
              float glint=pow(clamp(abs(beam)*1.07,0.,1.),22.);
              float sweep=1.-smoothstep(0.,.135,abs(st.x-.42*st.y-1.68*sin(orbClock*1.6)));
              outgoingLight+=vec3(.7,.92,1.)*(edge*glint*.82+sweep*.23);
              #include <opaque_fragment>
            `);
          };
        }
        part(bubble, 'plane', orb, 0, 0, 0, 1.66, 1.66, 1);
        shadow(ob, 0, 0.034, 0, 1.6, 0.8);
      } else if (type === 'air' || type === 'drop' || type === 'magnet') {
        let gem = node(ob, 0, type === 'air' ? 2.77 : 1.05);
        if (type === 'magnet') {
          part(gem, 'ring', 0xff367a, 0, 0, 0, 0.68, 0.68, 0.69, true);
          part(
            gem,
            'plane',
            canvasMat('mag', 128, 128, (a) => {
              a.font = '108px Rush';
              a.textAlign = 'center';
              a.strokeStyle = '#251053';
              a.fillStyle = '#ffcc24';
              a.lineWidth = 11;
              a.strokeText('M', 64, 118);
              a.fillText('M', 64, 118);
            }),
            0,
            0,
            0.1,
            1.18,
            1.18,
            1,
          );
        } else {
          part(gem, 'ball', 0x0271f0, 0, -0.081, 0, 0.38, 0.367, 0.345, true);
          part(gem, 'fir', 0x0271f0, 0, 0.229, 0, 0.369, 0.72, 0.344, true);
          part(gem, 'ball', 0x35dfff, -0.026, -0.048, 0.091, 0.311, 0.313, 0.3, true);
          part(gem, 'fir', 0x35dfff, -0.027, 0.2, 0.073, 0.31, 0.596, 0.28, true);
          part(gem, 'ball', 0xffffff, -0.135, 0.049, 0.347, 0.082, 0.106, 0.057, true);
          part(
            gem,
            'ring',
            type === 'air' ? 0xffa60d : 0xffffff,
            0,
            0.04,
            -0.035,
            0.58,
            0.58,
            0.4,
            true,
          );
        }
        shadow(ob, 0, 0.03, 0, 1.35, 0.82);
      } else if (type === 'bar') {
        for (let k of [-1, 1]) part(ob, 'box', ink, k * 0.81, 0.49, 0, 0.17, 0.96, 0.31);
        part(ob, 'box', red, 0, 0.659, 0, 2.24, 0.61, 0.36, true);
        for (let j = -2; j <= 2; j++)
          part(ob, 'box', snow, j * 0.407, 0.663, 0.193, 0.177, 0.602, 0.03, true).rotation.z = -0.43;
        shadow(ob, 0.15, 0.021, 0, 3.5, 1.3);
      } else if (type === 'rock') {
        part(ob, 'low', 0x453e69, 0, 0.49, 0, 1.23, 1.15, 0.98).rotation.y = a.d;
        part(ob, 'low', snow, -0.1, 1.08, 0, 0.982, 0.668, 0.89).rotation.y = a.d;
        part(ob, 'box', red, 0, 0.8, 0.885, 1.04, 0.48, 0.12, true);
        for (let k of [-1, 1])
          part(ob, 'box', snow, 0, 0.8, 0.96, 0.096, 0.56, 0.035, true).rotation.z = 0.8 * k;
        shadow(ob, 0.2, 0.02, 0, 3.6, 2.62);
      } else {
        let ramp = type === 'ramp',
          deck = node(ob, 0, ramp ? 0.37 : 0.034, 1.56);
        deck.rotation.x = ramp ? 0.199 : 0;
        part(deck, 'box', ink, 0, 0, 0, 2.33, 0.09, 3.35);
        part(deck, 'box', ramp ? 0xff7b0e : 0x00ba94, 0, 0.05, 0, 2.14, 0.04, 3.28, true);
        for (let j = -1; j < 2; j++)
          for (let k of [-1, 1])
            part(
              deck,
              'box',
              0xffffff,
              k * 0.4,
              0.086,
              j * 0.93,
              0.97,
              0.035,
              0.29,
              true,
            ).rotation.y = -k * 0.55;
      }
    }
  }
  let built,
    zone,
    fired = [];
  let studio;
  const cardScenes=new Map();
  function releaseStage(all=false){
    if(all){if(cardScenes.has(studio?.key))studio=null;for(const entry of cardScenes.values())disposeView(entry);cardScenes.clear()}
    if(studio&&!cardScenes.has(studio.key))disposeView(studio);
    studio=null;
  }
  function disposeView(studio) {
    if (!studio) return;
    studio.sc.traverse((o) => {
      if (o.geometry && !Object.values(geo).includes(o.geometry)) o.geometry.dispose();
      if (o.userData.yeti||o.userData.castEffect) o.material.dispose();
      if (o.userData.paper) {
        o.material.map.dispose();
        o.material.dispose();
      }
      if (o.isSkinnedMesh) o.skeleton?.dispose();
    });
  }
  function preview(canvas, kit, angle = 0.36, focus = 'full', time = 0, hide = false, move = null) {
    const only = focus === 'board' || focus === 'scarf' ? focus : '',
      key = kit.join('/') + only + hide+(move?.carousel?'/card':'/studio');
    if (studio?.key !== key) {
      releaseStage();
      if(cardScenes.has(key)){
        studio=cardScenes.get(key);cardScenes.delete(key);cardScenes.set(key,studio);
      }
      else{
      const sc = new T.Scene(),
        cam = new T.OrthographicCamera(-2, 2, 3, -3, 0.01, 40);
      sc.add(new T.HemisphereLight(0xfffaff, 0xabbcdd, 1.92));
      function light(x, y, z, c, p) {
        let l = new T.DirectionalLight(c, p);
        l.position.set(x, y, z);
        sc.add(l);
      }
      light(-4, 7, 4, 0xfff3df, 2.03);
      light(3, 4, -4, 0xbcecff, 2.71);
      light(4, 1, 4, 0xd0e9ff, 0.58);
      studio = { key, sc, cam, a: dressed(sc, kit, !!move?.carousel, true, only, hide,move?.moves) };
      if(move?.carousel){
        if(cardScenes.size>=6){const first=cardScenes.keys().next().value;disposeView(cardScenes.get(first));cardScenes.delete(first)}
        cardScenes.set(key,studio);
      }
      }
    }
    const { sc, cam, a } = studio,
      ar = canvas.width / canvas.height;
    const tall = true;
    let height = Math.max(tall ? 7.51 : 6.64, 4.86 / ar),
      cy = tall ? 3.13 : 2.94,
      up = 0.115,
      cx = 0,
      cz = 0;
    if (focus === 'head') {
      height = 2.69;
      cy = 5.16;
      up = 0.11;
    }
    if (focus === 'portrait') {
      height = tall ? 4.23 : 3.86;
      cy = tall ? 4.47 : 4.27;
      up = 0.13;
    }
    if (focus === 'board') {
      height = Math.max(2.23, 4.93 / ar);
      cy = 0.04;
      up = 1.19;
    }
    if (focus === 'scarf') {
      height = Math.max(2.9, 3.63 / ar);
      cy = 4.35;
      up = 0.47;
      cx = -0.75 * Math.cos(angle);
      cz = 0.75 * Math.sin(angle);
    }
    if (move) {
      height = Math.max(move.home ? 7.58 : 8.7, 5.4 / ar);
      cy = move.home ? 2.98 : 3.55;
      up = 0.102;
      if(move.showcase){
        height=Math.max(8.6,7.62/ar);
        cx=1.03;
        cy=2.39;
        up=.40;
      } else if(move.out){
        const land=clamp((move.finish-.36)/.47,0,1);
        const settle=land*land*(3-2*land);
        cy-=2.08*settle;
        up+=.31*settle;
      }
    }
    cam.left = (-height * ar) / 2;
    cam.right = -cam.left;
    cam.top = height / 2;
    cam.bottom = -cam.top;
    cam.updateProjectionMatrix();
    cam.position.set(cx, cy + Math.sin(up) * 13, cz + Math.cos(up) * 13);
    cam.lookAt(cx, cy, cz);
    a.pivot.position.set(0, 0, 0);
    a.pivot.rotation.set(0, angle, 0);
    a.root.position.set(0, 0, 0);
    if (a.moveFx) a.moveFx.visible = false;
    a.shade.rotation.z = angle;
    a.shade.scale.set(6.2,2.21,1);
    if (move && !only)
      playMove(a, {
        ang: angle,
        t: time,
        lean: 0,
        air: 0,
        stun: false,
        spin: 0,
        finish: 0,
        out: false,
        studio: true,
        intro: 0,
        reduce: false,
        rush: false,
        ...move,
      });
    else if (!only) a.drawn.draw(time, angle, 0, 0, 0, 'ride', a.pivot);
    a.tail.rotation.y = -1.91;
    a.tail.visible = true;
    wind(a, time, 2.19);
    const collapsed=move?.out&&move.finish>.67;
    if(collapsed) {
      a.shade.rotation.z=a.pivot.rotation.y+pi/2;
      a.shade.scale.set(8.41,4.31,1);
    }
    if (!studioRenderer) {
      studioCanvas = document.createElement('canvas');
      studioRenderer = new T.WebGLRenderer({ canvas: studioCanvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      studioRenderer.setPixelRatio(1);
      studioWidth = studioHeight = 0;
    }
    // Pace previews on the game clock. Scale only the offscreen target
    // when a device repeatedly misses its frame budget, never the HUD.
    const step=time-(a.previewTime??time);
    a.previewTime=time;
    if (step>0 && step<.13 && !move?.carousel){
      a.avg=(a.avg||.017)*.92+.08*step;
      if(time>=(a.tuneAt||0)){
        a.factor=a.avg>.023?Math.max(.68,(a.factor||1)-.1):a.avg<.018?Math.min(1,(a.factor||1)+.06):a.factor||1;
        a.tuneAt=time+1.25;
      }
    } else if(step<0) a.tuneAt=time+1;
    const factor=move?.carousel?1:a.factor||1;
    const targetWidth=Math.round(canvas.width*factor),targetHeight=Math.round(canvas.height*factor);
    if (studioWidth !== targetWidth || studioHeight !== targetHeight) {
      studioRenderer.setSize(targetWidth, targetHeight, false);
      studioWidth=targetWidth;studioHeight=targetHeight;
    }
    studioRenderer.render(sc, cam);
    // Keep controls, the drag handlers and the original canvas in each screen.
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(studioCanvas,0,0,canvas.width,canvas.height);
    return canvas;
  }
  function start(s, kit, quality, hide = false, moves) {
    releaseStage(true);
    practiceGate=!!s.practice;
    low = quality;
    tim = 0;
    camY = camX = yaw = 0;
    if (scene) {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.userData.yeti||o.userData.castEffect) o.material.dispose();
        if (o.userData.paper) {
          o.material.map.dispose();
          o.material.dispose();
        }
        if (o.isSkinnedMesh) o.skeleton?.dispose();
        if (o.geometry && !Object.values(geo).includes(o.geometry)) o.geometry.dispose();
      });
      renderer.renderLists.dispose();
    }
    focusSlot=s.slot;
    focusName=document.createElement('span');
    focusName.className='riderCam';focusName.hidden=true;
    focusName.innerHTML='<small>Rider cam <i>/</i> <b></b></small><strong></strong>';
    $('tags').replaceChildren(focusName);
    items = [];
    chunks = [];
    for(const o of other)for(const {ghost} of o?.a.passMats||[])ghost.dispose();
    other = [];
    trail = [];
    bits = [];
    resolutionScale=1;frameCost=16;adaptAt=performance.now()+2300;
    scene = new T.Scene();
    scene.fog = new T.Fog([0xa9ddff, 0xb39ccb, 0xb7edff, 0x889ccc][s.id], 42, 148);
    scene.add(
      new T.HemisphereLight(s.id === 1 ? 0xdadfff : 0xfffaff, 0x7c9fcf, s.id === 1 ? 1.64 : 1.86),
    );
    let sun = new T.DirectionalLight(s.id === 3 ? 0xffd8b4 : s.id === 1 ? 0xffad8d : 0xfff4db, 2.16);
    sun.position.set(-7, 10, 4);
    scene.add(sun);
    let bounce = new T.DirectionalLight(0xc0edff, 1.21);
    bounce.position.set(3, 4, -7);
    scene.add(bounce);
    clouds = [];
    r = random(s.c.seed || s.seed.split('|').slice(0, 2).join('|'));
    turn = r() * 2;
    $('vista').style.filter = [
      'none',
      'brightness(.7) hue-rotate(39deg) saturate(1.35)',
      'hue-rotate(-18deg)',
      'brightness(.54) hue-rotate(17deg) saturate(1.3)',
    ][s.id];
    fired = [];
    built = zone = 0;
    terrain(s.endless ? { ...s.c, len: Core.SEG } : s.c, s.id, 0, s.endless);
    makeItems(s);
    actor = dressed(scene, kit, false, false, '', hide,moves);
    actor.moves = moves;
    other[s.slot]=riderEntry(actor);
    for (let i = 0; i < 65; i++) {
      let a = part(scene, 'low', snow, 0, 0, 0, 0.05, 0.05, 0.05, true);
      a.visible = false;
      bits.push(a);
      let q = part(scene, 'box', 0x97c1ea, 0, 0, 0, 0.081, 0.012, 0.63, true);
      q.visible = false;
      trail.push(q);
    }
    // One draw call for all the snow, including on the four-rival course.
    particles=new T.InstancedMesh(geo.low,mat(snow,true),260);
    particles.instanceMatrix.setUsage(T.DynamicDrawUsage);
    particles.frustumCulled=false;
    scene.add(particles);
    cursor = 0;
    resize();
  }
  function compactGPU(){
    return rushViewport.mobile && !matchMedia('(any-pointer: fine)').matches;
  }
  function resize() {
    const field = document.getElementById('world');
    const w = field.clientWidth || innerWidth, h = field.clientHeight || innerHeight;
    viewWidth=w;viewHeight=h;
    // Budget the backing buffer in real screen pixels, including phone landscape
    // scaling. Desktop starts at native density with mild supersampling at 1x.
    const phone=compactGPU(),dpr=devicePixelRatio||1;
    const pixels=phone?(low?960000:2304000):(low?2073600:5308416);
    const density=low?1:phone?Math.min(2,dpr):Math.min(2,Math.max(1.15,dpr));
    const ratio=Math.min(density*rushViewport.scale,Math.sqrt(pixels/(w*h)))*resolutionScale;
    renderer.setDrawingBufferSize(w,h,ratio);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function pop(s, type) {
    let n = type === 'drop' ? 6 : 19;
    for (let i = 0; i < n; i++) {
      let q = bits[cursor++ % bits.length];
      q.visible = true;
      q.life = type === 'drop' ? 0.35 : 0.5;
      q.position.set(curve(s.d) + s.x, 0.35 + s.y + Math.random() * 0.9, -s.d);
      q.vx = (Math.random() - 0.5) * 9;
      q.vy = Math.random() * 6;
      q.vz = -s.v * (0.5 + Math.random() * 0.45);
      q.material = mat(
        type === 'drop' ? 0x07c7ff : type === 'crash' ? red : i % 2 ? 0xffc613 : snow,
        true,
      );
    }
  }
  function riderEntry(a){
    const tag=document.createElement('span'),badge=document.createElement('span');
    tag.className='nameplate';badge.className='peerPlace';
    tag.hidden=badge.hidden=true;
    $('tags').append(tag,badge);
    return {a,tag,badge};
  }
  function modelFor(p){
    const j=p.slot;
    if(!other[j]){
      const a=dressed(scene,p.kit,true,false,'',p.hideScarf,p.moves);
      a.moves=p.moves;
      other[j]=riderEntry(a);
    }
    return other[j];
  }
  // Preserve the course, shaders and rider models on camera switches.
  function follow(s,p){
    if(focusSlot===s.slot)return;
    const entry=modelFor({...p,slot:s.slot});
    focusSlot=s.slot;actor=entry.a;
    entry.tag.hidden=entry.badge.hidden=true;
    actor.root.visible=actor.shade.visible=true;
    for(const {m,normal} of actor.passMats||[])m.material=normal;
    actor.fade=0;
    camX=s.x*.7;camY=s.y*.45;yaw=(curve(s.d+13)-curve(s.d))/13;
  }
  // Camera cuts can put several riders on the same sight line. Keep their
  // labels above their heads without a layout read in the render loop.
  const placedNames=[];
  function projectLabel(tag,pt,watching){
    // Keep the five rider labels on their own compositor layers during the race.
    let px=Math.round((pt.x+1)*viewWidth*.5),py=Math.round((1-pt.y)*viewHeight*.5);
    if(watching){
      const half=Math.min(viewWidth*.15,Math.max(30,12+tag.textContent.length*4));
      px=Math.round(clamp(px,half+4,viewWidth-half-4));
      py=Math.max(26,py);
      for(let i=0;i<placedNames.length;i++){
        const other=placedNames[i];
        if(Math.abs(px-other._x)<half+other._half+4&&Math.abs(py-other._y)<25&&other._y>=51){
          py=other._y-25;
          i=-1;
        }
      }
      tag._half=half;
      placedNames.push(tag);
    }
    if(tag._x===px&&tag._y===py)return;
    tag._x=px;tag._y=py;
    tag.style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-100%)';
  }
  function projectPlace(badge,rider,rank,hide,local=false){
    // Use the animated head (including ramps, crouches and flips). Offset in
    // screen space so a camera turn never puts the number over the track.
    if(!hide){
      rider.drawn.head.getWorldPosition(L).applyMatrix4(camera.matrixWorldInverse);
      const depth=-L.z;
      L.applyMatrix4(camera.projectionMatrix);
      hide=depth<=0||L.z>1||L.z<0||Math.abs(L.x)>1||Math.abs(L.y)>1;
      if(!hide){
        const x=(1+L.x)*viewWidth*.5,y=(1-L.y)*viewHeight*.5;
        const gap=Math.max(6,.48*viewHeight*.5*camera.projectionMatrix.elements[5]/depth)+5;
        const left=Math.round(local?Math.min(x+gap,viewWidth-40):x+gap),top=Math.round(y);
        // Do not push a rival's label back across the road at the screen edge.
        if(local&&!$('dropCounter').hidden)$('dropCounter').style.transform='translate3d('+Math.min(left,viewWidth-72)+'px,'+(top+18)+'px,0)';
        if(!local&&left+30>viewWidth)hide=true;
        else{
          if(badge._rank!==rank){badge.textContent='#'+rank;badge._rank=rank}
          if(badge._x!==left||badge._y!==top){
            badge._x=left;badge._y=top;
            badge.style.transform='translate3d('+left+'px,'+top+'px,0) translateY(-50%)';
          }
        }
      }
    }
    if(badge.hidden!==hide)badge.hidden=hide;
  }
  function draw(s, dt, ready, peers, reduce) {
    if(s.done||peers.some(p=>p.done)){
      const field=[s,...peers];
      const clock=Math.max(s.coastTick||0,...field.map(p=>p.t||0));
      s=finishGlide(s,field,clock,reduce);
      peers=peers.map(p=>finishGlide(p,field,clock,reduce));
    }
    // Budget pixels separately from the authoritative simulation.
    if(!low&&dt>0&&dt<.15){
      frameCost+=(dt*1000-frameCost)*.056;
      const now=performance.now();
      if(now>adaptAt){
        // Maintain detail on large displays. Do not thrash the buffer on
        // occasional slow frames or displays with a stable 50 Hz refresh.
        const floor=compactGPU()?.72:.84;
        const next=frameCost>22?Math.max(floor,resolutionScale-.08):frameCost<18?Math.min(1,resolutionScale+.04):resolutionScale;
        if(next!==resolutionScale){resolutionScale=next;resize()}
        adaptAt=now+(frameCost>22?2500:4500);
      }
    }
    tim += dt;
    let t = tim,
      lean = clamp((s.lane * 2.4 - s.x) * 0.67, -1, 1),
      d = s.d,
      fx = curve(d),
      intro = ready > 0 && !reduce ? clamp((ready - 1.05) / 7.65, 0, 1) : 0;
    if (s.endless) {
      if (built === s.sector && s.list.at(-1).d > (built + 1) * Core.SEG) {
        let id = (s.id + 1) % Core.courses.length,
          offset = ++built * Core.SEG;
        terrain({ ...Core.courses[id], len: Core.SEG }, id, offset, true);
        makeItems({ list: s.list.filter((a) => a.d >= offset) });
      }
      if (s.sector !== zone) {
        zone = s.sector;
        $('vista').style.filter = [
          'none',
          'brightness(.7) hue-rotate(39deg) saturate(1.35)',
          'hue-rotate(-18deg)',
          'brightness(.54) hue-rotate(17deg) saturate(1.3)',
        ][s.id];
        scene.fog.color.setHex([0xa9ddff, 0xb39ccb, 0xb7edff, 0x889ccc][s.id]);
        scene.children
          .find((o) => o.isDirectionalLight)
          .color.setHex(s.id === 3 ? 0xffd8b4 : s.id === 1 ? 0xffad8d : 0xfff4db);
        chunks = chunks.filter(([n, g]) => {
          if (n >= d - 90) return true;
          scene.remove(g);
          g.traverse((o) => {
            if (o.isInstancedMesh) o.dispose();
            if (o.userData.yeti||o.userData.castEffect) o.material.dispose();
            if (o.userData.paper) {
              o.material.map.dispose();
              o.material.dispose();
            }
            if (o.isSkinnedMesh) o.skeleton?.dispose();
            if (o.geometry && !Object.values(geo).includes(o.geometry)) o.geometry.dispose();
          });
          return false;
        });
        clouds = clouds.filter((g) => g.parent.parent);
        items = items.filter(([a, g]) => {
          if (a.d >= d - 12) return true;
          scene.remove(g);
          return false;
        });
      }
    }
    for (let fx of fired) {
      fx.age += dt;
      let u = clamp(fx.age / fx.dur, 0, 1),
        target = peers.find((p) => p.slot === fx.slot);
      let end = target || { d: d + (fx.kind === 2 ? -7 : 22), x: s.x, y: s.y },
        ratio = fx.incoming ? 1 - u : u;
      let dist = d + (end.d - d) * ratio,
        ix = s.x + (end.x - s.x) * ratio;
      fx.root.position.set(
        curve(dist) + ix,
        1 + s.y + (end.y - s.y) * ratio + Math.sin(pi * u) * 1.75,
        -dist,
      );
      fx.root.rotation.y += dt * 7;
      fx.root.rotation.x += dt * 6;
      if (u === 1) scene.remove(fx.root);
    }
    fired = fired.filter((q) => q.age < q.dur);
    let spin = s.spin ? 1 - s.air / s.spin : 0;
    const lift = boardLift(s);
    place(
      actor,
      s.x,
      s.y + lift,
      d,
      lean,
      spin,
      t,
      !!s.stun,
      intro,
      { ...s, moves: actor.moves,...((s.down||s.out)&&s.fell
        ?{out:true,finishFx:reduce?1:fallProgress(s,s.coastTick)}:{}) },
      reduce,
    );
    let finish = s.finishFx || 0,
      slow = 1 - (1 - finish) ** 3;
    if (finish && !s.out && finish < 0.65 && !reduce && Math.random() < (s.liveFinish!=null ? .058 : .4))
      pop({ ...s, d, y: 1.1 }, 'land');
    let tight = clamp((1.15 - camera.aspect) * 1.37, 0, 1);
    let lag = 1 - Math.exp(-dt * 9);
    camX += (s.x * (0.68 + tight * 0.15) - camX) * lag;
    camY += (s.y * 0.46 - camY) * lag;
    yaw += ((curve(d + 13) - fx) / 13 - yaw) * lag;
    let back = 8.32 + 2.32 * tight - intro * 2.56;
    camera.position.set(fx + camX - yaw * back, 4.03 + camY + 1.08 * tight - intro * 1.57, -d + back);
    camera.lookAt(fx + camX * 0.69 + yaw * 12, 0.83 + camY * 0.62 - intro * 0.68, -d - 11.5);
    if (finish) {
      const fall=s.out?clamp((finish-.39)/.43,0,1):0;
      const prone=fall*fall*(3-2*fall);
      let dest = new T.Vector3(fx + s.x + (s.out ? .57 : -2.3), s.out ? 2.12+.45*prone : 2.03, -d + 4.4);
      camera.position.lerp(dest, slow);
      camera.lookAt(
        (fx + camX * 0.69 + yaw * 12) * (1 - slow) + (fx + s.x) * slow,
        0.83 + camY * 0.62 + slow * 0.36 - prone*.71,
        -d - 11.5 * (1 - slow),
      );
    }
    if (!reduce) camera.rotateZ(-lean * 0.034 + (s.stun > 34 ? 0.041 * Math.cos(t * 40) : 0));
    fov += (56 + 8 * tight + (reduce ? 0 : s.rush ? 9 : s.boost ? 4 : 0) - fov) * lag;
    camera.fov = fov;
    // Three live finish shots. All offsets are in the visual run-out,
    // and never feed back into elapsed time, rank, or the race tape.
    if(s.liveFinish!=null&&!reduce){
      const u=s.liveFinish,side=s.x>0?-1:1;
      const ramp=(x)=>x*x*(3-2*x);
      if(u<.25){
        const w=ramp(u*4),z=6.4+2*tight-1.6*w;
        camera.position.set(curve(d-z)+s.x*.67+side*(.75+2.15*w),3.4-1.93*w+.75*tight,-d+z);
        camera.lookAt(fx+s.x,1.25,-d-2.5*(1-w));
        camera.rotateZ(.036*side*w);
        camera.fov=54+8*tight;
      }else if(u<.57){
        const w=ramp((u-.25)/.32),z=4.45+1.7*tight+.8*w;
        camera.position.set(curve(d-z)+s.x*.61-2.6+4.1*w,1.23+1.07*w+.43*tight,-d+z);
        camera.lookAt(fx+s.x,1.35,-d);
        camera.fov=43+9*tight+4*w;
      }else{
        const w=ramp((u-.57)/.43),z=6+4*w+1.9*tight;
        camera.position.set(curve(d+z)+s.x*.5-1.7-3.6*w,4.2+13.4*w+1.2*tight,-d-z);
        camera.lookAt(curve(d-7*w)+s.x*(1-.8*w),1.15,-d+7*w);
        camera.fov=49+9*tight+9*w;
      }
    }
    // Only the recorded highlight uses this path. Bank through the descent,
    // track at board height under the finish banner, then pull alongside.
    if(s.replayU!=null&&!reduce){
      const u=s.replayU, ease=(a,b)=>{let x=clamp((u-a)/(b-a),0,1);return x*x*(3-2*x)};
      const dive=ease(.04,.69),hero=ease(.72,1),wide=1-dive;
      const side=Math.sin(u*6.15-.72)*(3.4-.95*tight);
      const dist=7+4.8*wide+2.4*tight-3*hero;
      const follow=s.x*(.52+.32*dive)+side*(1-hero);
      const aim=5.6*wide+2.2*(1-hero);
      const behind=curve(d-dist);
      camera.position.set(behind+clamp(follow*(1-hero)+(.48*s.x+2.75)*hero,-4.85,4.85),
        2.18+6.1*wide+1.05*tight+.45*camY+.28*hero,-d+dist);
      camera.lookAt(curve(d+aim)+s.x*(.8+.2*dive),1.04+camY+.35*wide-(s.out ? .61*hero : 0),-d-aim);
      camera.rotateZ(-.048*Math.sin(u*6.15)*wide);
      camera.fov=49+6*wide+9*tight-3*hero;
    }
    if(s.angle){
      const h=(s.y||0)+1.1,w=reduce?0:Math.sin(t*.86);
      if(s.angle===1){
        camera.position.set(curve(d-7)+w*3,14+tight*4,-d+7);
        camera.lookAt(curve(d+4)+s.x*.65,h*.45,-d-4);camera.fov=53+7*tight;
      }else if(s.angle===2){
        const z=4+1.6*tight;
        camera.position.set(curve(d-z)+4.68,2.7+w*.6+camY,-d+z);
        camera.lookAt(fx+s.x,h,-d-.22);camera.fov=54+7*tight;
      }else if(s.angle===3){
        camera.position.set(curve(d+7)+s.x*.52+w*1.4,h+1.2,-d-7);
        camera.lookAt(fx+s.x,h,-d);camera.fov=44+7*tight;
      }else{
        camera.position.set(curve(d-5)+s.x*.85,h+1.1,-d+5);
        camera.lookAt(curve(d+1.2)+s.x*.9,h,-d-1.2);camera.fov=60+5*tight;
      }
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    $('vista').style.backgroundPosition = 50 + clamp(yaw * 53, -28, 28) + '% center';
    $('shade').style.boxShadow = s.frost
      ? 'inset 0 0 130px 18px #6fdaff'
      : s.stun > 34
        ? 'inset 0 0 80px #ff43168c'
        : s.rush
          ? 'inset 0 0 100px #00dbffce'
          : 'inset 0 0 60px #0d3d7c28';
    for (const [st, g] of chunks) g.visible = st > d - 66 && st < d + 145;
    for (const g of clouds) {
      if(!g.parent.visible)continue;
      g.position.x = ((g.userData.offset + 26 + tim * 1.79) % 50) - 25;
      g.position.y = 0.079 * g.position.x;
    }
    for (const [a, g] of items) {
      g.visible = !a.hit && a.d > d - 5 && a.d < d + 108 && !Core.collected(s.taken,a) && !Core.collected(s.predictedTaken,a);
      if(!g.visible)continue;
      if(a.type==='jewel'&&(((s.gemMask|s.predictedGems)&a.bit)||a.d<d-.6))g.visible=false;
      if(g.visible&&s.rules>=2&&(a.type==='drop'||a.type==='mystery'||a.type==='air'||a.type==='magnet')){
        const caught=a.type==='mystery' ? a.d===s.bubbleD&&a.x===s.bubbleX : a.d===s.pickD&&a.x===s.pickX;
        if(caught||a.d<d-1.45)g.visible=false;
      }
      if (g.visible && finish && s.out && (a.type==='bar'||a.type==='rock') && Math.abs(a.d-d)<1.1 && Math.abs(a.x-s.x)<1.39) {
        // The local obstacle collapses on impact. Everyone else keeps their original course.
        g.scale.y=Math.max(.01,(1-clamp(finish*6,0,1))**2);
        g.visible=finish<.16;
      }
      if (g.visible && ['drop', 'magnet', 'air', 'mystery', 'jewel'].includes(a.type)) {
        g.children[0].position.y = (a.type === 'air' ? 2.9 : 1.08) + 0.102 * Math.sin(t * 4 + a.d);
        g.children[0].rotation.y = 0.43 * Math.sin(t * 4 + a.d);
        if(a.type==='mystery'){
          const orb=g.children[0];
          orb.rotation.z=reduce||low?0:0.1*Math.sin(t*2.6+a.d);
          if(reduce){orb.rotation.y=0;orb.position.y=1.08}
        }
      }
    }
    if (!finish && s.t && s.t % 2 === 0 && !s.air && !lift) {
      for (let j of [0, 1]) {
        let q = trail[(s.t + j) % trail.length];
        q.position.set(fx + s.x + (j - 0.5) * 0.94, 0.025, -d + 0.38);
        q.visible = true;
        q.rotation.y = -yaw - lean * 0.28;
        q.material = mat(s.rush ? 0x08caff : 0x96c5ea, true);
      }
    }
    if (!finish && !reduce && !s.air && s.t) {
      let p = bits[cursor++ % bits.length];
      p.visible = true;
      p.life = 0.32;
      p.material = mat(s.rush ? 0xffc532 : 0xffffff, true);
      p.position.set(fx + s.x + (Math.random() - 0.5) * 1.63, 0.08, -d + 0.17);
      p.vx = (Math.random() - 0.5) * 3.8;
      p.vy = Math.random() * 3.71;
      p.vz = -s.v * 0.57;
    }
    for (let q of bits)
      if (q.visible) {
        q.life -= dt;
        q.position.x += q.vx * dt;
        q.position.y += q.vy * dt;
        q.position.z += q.vz * dt;
        q.vy -= dt * 10;
        q.scale.setScalar(Math.max(0,q.life)*(s.liveFinish!=null ? .105 : .22));
        if (q.life < 0) q.visible = false;
      }
    particles.visible=!reduce;
    if(!reduce){
      particles.count=low?72:resolutionScale<.9?120:230;
      for(let i=0;i<particles.count;i++){
        obj.matrix.makeScale(.032,.032,.032);
        obj.matrix.setPosition(fx+13*Math.sin(i*1.64)+Math.sin(t*.42+i),13-((i*.621+t*1.4)%13),-d-((i*13.87+6000-(d%56))%56)+3);
        particles.setMatrixAt(i,obj.matrix);
      }
      particles.instanceMatrix.needsUpdate=true;
    }
    placedNames.length=0;
    const standings=[s,...peers];let showingPeers=1<<s.slot;
    if(s.watching){
      const rider=s.watchRider;
      if(focusName.slotNumber!==s.slot || focusName.rider!==s.watching || focusName.loadout!==rider){
        focusName.slotNumber=s.slot;focusName.rider=s.watching;focusName.loadout=rider;
        const tier=!rider||rider.bot?null:Club.division(rider.rp||0);
        const caption=focusName.querySelector('small');
        caption.querySelector('b').textContent=String(s.slot+1).padStart(2,'0');
        caption.querySelector('.crest')?.remove();
        if(tier===null){
          delete focusName.dataset.tier;
          focusName.querySelector('strong').textContent=s.watching;
        }else{
          focusName.dataset.tier=tier;
          caption.insertAdjacentHTML('afterbegin',crest(tier));
          focusName.querySelector('strong').innerHTML=riderName(rider);
        }
        focusName.classList.toggle('long',s.watching.length>12);
      }
      if(focusName.hidden)focusName.hidden=false;
    }else if(!focusName.hidden)focusName.hidden=true;
    const behind=s.liveFinish!=null||(s.watching&&s.angle===3)?62:back+3.5;
    for (let p of peers) {
      let j = p.slot;
      if (j === s.slot || j >= 5 || p.d - d > 142 || p.d - d < -behind) continue;
      let { a, tag } = modelFor(p);
      showingPeers|=1<<j;a.root.visible = a.shade.visible = true;
      // Always use the simulation's five lanes. A camera offset can push a moving
      // rider through the fence when two people cross paths on the outer lane.
      const gap=p.d-d;
      // The race clock freezes on elimination. Replay the final few frames when nearby,
      // or show the settled rider if they crashed before coming into view.
      if(!p.out&&!p.down)a.crashedAt=null;
      if((p.out||p.down) && a.crashedAt==null){
        // A new spectator camera can encounter a rider whose fall already ended.
        a.crashedAt=t-(p.out&&p.fell ? .78 :0);
        // Lay a fallen rider beside the hazard while preserving the exact distance marker.
        const barriers=items.filter(([item])=>(item.type==='bar'||item.type==='rock')&&Math.abs(item.d-p.d)<1.1);
        const contact=barriers.find(([item])=>Math.abs(item.x-p.x)<1.39);
        a.restX=p.x;
        if(contact){
          const center=contact[0].x,dir=center===0?(j%2?-1:1):Math.sign(center);
          for(const step of [dir,-dir,dir*2,-dir*2]){
            const target=center+step*2.37;
            if(Math.abs(target)<=4.8&&barriers.every(([ob])=>Math.abs(ob.x-target)>2.17)){
              a.restX=target;
              break;
            }
          }
        }
      }
      const resting=p.out||p.down,age=resting?Math.max(t-a.crashedAt,((s.t||0)-(p.t??s.t))/60):0;
      const fall=resting?(reduce?1:p.fell
        ? Math.max(fallProgress(p,s.t),clamp(age/.78,.001,1))
        : clamp(age/.78,.001,1)):0;
      const px=clamp(resting?p.x*(1-fall)+a.restX*fall:p.x,-4.8,4.8);
      const py=((p.y||0)+boardLift(p))*(1-fall);
      const lean=clamp(((p.lane??0)*2.4-p.x)*.67,-1,1)*(1-fall);
      place(a,px,py,p.d,lean,p.spin&&!p.out?1-p.air/p.spin:0,t,!!p.stun,0,resting?{...p,out:true,finishFx:fall}:p,reduce);
      if(s.watching){
        a.drawn.head.getWorldPosition(L);
        L.y+=.72;
      }else L.set(curve(p.d) + px, py + 2.72-1.5*fall, -p.d);
      L.project(camera);
      const hidden=!!finish || L.z > 1 || L.z < 0 || intro>0 ||
        (s.watching ? Math.abs(L.x)>1||L.y>1.08||L.y < -1 : gap < (p.out ? -.5 : -2)||Math.abs(L.x)>.94);
      if(tag.hidden!==hidden)tag.hidden=hidden;
      // A trailing rider can overlap our camera on a pass. Fade the mesh
      // in place without changing the lane, depth or the shadow anchor.
      const close = s.liveFinish==null && !p.out && gap < 1.05 && gap > -back && Math.abs(px-s.x)<1.46 && Math.abs(py-s.y)<2.2;
      if (close && !a.passMats) {
        a.passMats=[];
        a.root.traverse(m=>{
          if(!m.isMesh || !m.material || Array.isArray(m.material) || m.material.transparent)return;
          const normal=m.material,ghost=normal.clone();
          ghost.transparent=true;ghost.depthWrite=false;
          a.passMats.push({m,normal,ghost});
        });
      }
      if(a.passMats && (close||a.fade>.001)){
        const overlap=close ? clamp((1.46-Math.abs(px-s.x))/.87,0,1)*clamp((1.05-gap)/1.5,0,1)*clamp((2.2-Math.abs(py-s.y))/1.45,0,1) : 0;
        a.fade=(a.fade||0)+(overlap-(a.fade||0))*(1-Math.exp(-dt*23));
        for(const {m,normal,ghost} of a.passMats){ghost.opacity=1-.82*a.fade;m.material=a.fade>.015?ghost:normal}
      }
      const prefix=(p.out?'OUT · ':p.frost?'❄ ':'')+(p.bot?'CPU · ':''),suffix=p.out?' · '+Math.floor(p.d)+' m':'';
      const displayName=prefix+p.name+suffix;
      if(tag._name!==displayName||tag._squad!==p.squad){
        tag._name=displayName;tag._squad=p.squad;
        tag.innerHTML=prefix+riderName(p)+suffix;
      }
      tag.classList.toggle('fallen',!!p.out);
      tag.classList.toggle('watchName',!!s.watching);
      if(!hidden)projectLabel(tag,L,s.watching);
      projectPlace(other[j].badge,a,Core.place(p,standings),!!(s.watching||hidden||p.out||p.down||p.done||s.endless||ready>0));
    }
    for(let j=0;j<other.length;j++)if(other[j]&&!(showingPeers&(1<<j))){
      const {a,tag,badge}=other[j];a.root.visible=a.shade.visible=false;if(!tag.hidden)tag.hidden=true;if(!badge.hidden)badge.hidden=true;
    }
    const placeMarker=document.getElementById('riderPlace');
    if(placeMarker)projectPlace(placeMarker,actor,Core.place(s,standings),!!(s.watching||s.endless||s.out||s.done||s.down||ready>0),true);
    renderer.render(scene, camera);
  }
  addEventListener(rushViewport.mobile?'rushresize':'resize', () => {
    resize();
    // Changing canvas size clears the last frame even while the simulation is paused.
    if(mode==='run'&&paused)renderer.render(scene,camera);
  });
  function fire(id, slots, incoming = false) {
    for (let slot of slots) {
      let root = node(scene);
      part(root, 'ball', id === 1 ? 0xeefdff : 0x5aefff, 0, 0, 0, 0.34, 0.34, 0.34, true);
      for (let i = 0; i < 3; i++)
        part(
          root,
          'ring',
          powerColors[id]||0x0078de,
          0,
          0,
          0,
          0.36,
          0.36,
          0.36,
          true,
        ).rotation.y = (i * pi) / 3;
      fired.push({ root, slot, kind: id, incoming, age: 0, dur: 0.4 });
    }
  }
  return { start, follow, draw, pop, resize, preview, fire };
}
