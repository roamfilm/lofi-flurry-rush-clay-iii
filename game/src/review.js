// A heat keeps input edges and the seeded course, never player credentials or video.
let reviewOwner=false;
function gameIdLabel(id){
 if(!/^[0-9a-z]{6,32}$/.test(id||''))return '';
 return '<button type="button" class="copyRace" title="Copy game ID" aria-label="Copy game ID '+id+'" data-a="copyrace-'+id+'">Game ID · '+id+'</button>';
}
async function copyRaceID(id){
 if(!/^[a-z0-9]{6,32}$/.test(id))return;
 try{await navigator.clipboard.writeText(id);notify('Game ID copied')}
 catch{
  const e=document.createElement('textarea');e.value=id;e.readOnly=true;
  e.style.cssText='position:fixed;left:0;top:0;opacity:0';
  document.body.appendChild(e);e.select();let ok=false;
  try{ok=document.execCommand('copy')}finally{e.remove()}
  if(ok)notify('Game ID copied');else window.prompt('Copy game ID',id)
 }
}
function filmButtons(id,mine=false){
  if(!/^[0-9a-z]{6,32}$/.test(id))return '';
  return '<div class="raceClips">'+btn((mine?'myclip-':'savemp-')+id,'Save','minor light')+btn('watchrace-'+id,'Full race','minor light')+'</div>';
}
async function raceArchive(){
  const {list}=await api(hosted?'myRaces':'races');
  box('archive','Replay','<p class="sub">'+(hosted?'Your latest 80 races. Look up earlier races by game ID.':'Last 80 saved races on this device.')+'</p><input id="findGame" autocomplete="off" maxlength="32" placeholder="Enter game ID">'+btn('lookupgame','Watch game')+list.map(a=>'<p><strong>'+safeText(C[a.i].name)+'</strong> · '+dateOf(a.at)+'<br>'+gameIdLabel(a.id)+'</p>'+filmButtons(a.id,true)).join(''));
}
let watchAngle=0;
function reviewBar(id){
  watchAngle=0;
  const bar=document.createElement('aside');bar.id='reviewBar';
  bar.innerHTML='<strong></strong><button type="button">Change rider</button><button type="button">Skip</button><progress max="1"></progress>';
  $('playSurface').append(bar);
  const [label,change,stop,progress]=bar.children;
  const camera=document.createElement('button'),angles=['Auto','Drone','Trackside','Front','Chase'];
  camera.className='angleControl';camera.textContent='Camera · Auto';
  camera.onclick=()=>{watchAngle=(watchAngle+1)%angles.length;camera.textContent='Camera · '+angles[watchAngle]};
  change.before(camera);
  const state={element:bar,label,change,stop,progress,camera,exit:false,remove:()=>{watchAngle=0;bar.remove()}};
  stop.onclick=()=>state.exit=true;
  return state;
}
const filmFrame=()=>new Promise(f=>requestAnimationFrame(f));
// Render on one continuous race clock, a fraction of a second behind the
// server. A slow packet can coast briefly, but cannot invent a finish.
function standsFeed(riders){
  const initial=riders.map(s=>Core.compact(s));
  let cursor=Math.max(...initial.map(s=>s.t)),frames=[{tick:cursor,rows:initial}],gap=12;
  const cues=[];
  return (packet,dt,focus)=>{
    if(packet){
      const rows=packet.motion?packet.motion.map(row=>({...Core.unpack(row),taken:packet.taken})):packet.tail||packet.states;
      const tick=packet.frame??Math.max(...rows.map(s=>s.t)),last=frames.at(-1);
      if(tick>last.tick){
        gap+=.18*(Core.clamp(tick-last.tick,7,30)-gap);
        // Adjacent packets contain overlapping windows. Queue each committed
        // tick once, then select the camera rider at playback, not receipt.
        for(const cue of packet.cues||[]){
          if(cue[0]>last.tick&&cue[0]<=tick)cues.push(cue);
        }
        frames.push({tick,rows});
        if(frames.length>10)frames.shift();
      }
    }
    const newest=frames.at(-1).tick,lag=newest-cursor;
    if(!newest)return !!packet?.over||!!packet?.rows; // wait for the start gun, including the course draw
    const rate=Core.clamp(1+(lag-gap)*.016,.78,1.2);
    const next=cursor+dt*60*rate;
    cursor=Core.clamp(next,Math.max(frames[0].tick,newest-45),newest+15);
    const skipped=cursor>next;
    while(cues.length&&cues[0][0]<=cursor){
      const [tick,slot,event,combo]=cues.shift();
      // Drop stale sounds after reconnect, tab suspension or a jump in the clock.
      if(slot===focus&&cursor-tick<(skipped?1:12)&&event!=='finish')watchCue(event,combo);
    }
    while(frames.length>1&&frames[1].tick<=cursor)frames.shift();
    const [a,b]=frames,frac=b?(cursor-a.tick)/(b.tick-a.tick):0;
    for(let j=0;j<riders.length;j++){
      const s=riders[j],row=a.rows[j];
      const prev=s.d;
      if(s.sourceTick!==a.tick){
        Object.assign(s,row);s.sourceTick=a.tick;
      }
      if(row.done)continue;
      s.t=Math.floor(cursor);
      if(b){
        const target=b.rows[j];
        s.x=row.x+(target.x-row.x)*frac;
        s.y=row.y+(target.y-row.y)*frac;
        s.d=Math.max(prev,row.d+(target.d-row.d)*frac);
      }else if(!row.down&&(!row.bump||s.rules>=5)&&a.tick>0){
        s.d=Math.max(prev,Math.min(s.c.len-.01,row.d+row.v*(cursor-a.tick)/60));
      }
    }
    return cursor>=newest;
  };
}
function liveLap(bar,roster){
  bar.element.classList.add('stands');
  bar.progress.hidden=true;
  const panel=document.createElement('div');
  panel.className='lapView';
  panel.innerHTML='<div><b></b><span></span></div><div class="lapRail"><i></i>'+roster.map(p=>
    '<span class="watchPin">'+face(p.avatar,p.picRef?pictureURL(p.picRef):p.photo)+'</span>').join('')+'</div>';
  bar.element.append(panel);
  const [top,track]=panel.children,[lap,meters]=top.children,[fill,...pins]=track.children;
  let at=-1,last=-1;
  return (states,slot,live)=>{
    const t=performance.now();
    if(t<at&&slot===last)return;
    at=t+50;
    const s=states[slot],len=s.c.len;
    if(slot!==last){
      last=slot;
      bar.label.innerHTML=riderName(roster[slot]);
      for(const [j,pin] of pins.entries())pin.classList.toggle('focus',j===slot);
    }
    bar.change.hidden=live.length<2;
    const text='LAP '+(s.d>=len/2?2:1)+' / 2';
    if(lap.textContent!==text)lap.textContent=text;
    meters.textContent=fmt(Math.min(len,Math.floor(s.d)))+' / '+fmt(len)+' m';
    fill.style.transform='scaleX('+Core.clamp(s.d/len,0,1)+')';
    for(let i=0;i<states.length;i++){
      const pin=pins[i];
      pin.hidden=!!states[i].out;
      if(!pin.hidden)pin.style.left=(100*Core.clamp(states[i].d/len,0,1)).toFixed(2)+'%';
    }
  };
}
function watchCue(event,combo){
  if(!ac||!prefs.sound||document.hidden||raceLock.open||gameUpdate.open||ac.state!=='running')return;
  if(event==='finish')victorySound();
  else raceSound(event,combo);
}
function trailCamera(roster){
  let last='',practice;
  return function(states,slot,dt,fx=0,shot=null){
    const rider=states[slot],loadout=roster[slot],stage=slot+':'+Number(rider.practice);
    if(last!==stage){
      if(!last||practice!==!!rider.practice)
        world.start(rider,loadout.kit,prefs.low,loadout.hideScarf,loadout.moves);
      else world.follow(rider,loadout);
      last=stage;practice=!!rider.practice;
    }
    let focus=rider;
    if(fx)focus={...rider,coastTick:Math.max(...states.map(q=>q.t))+fx*60,finishFx:fx,spin:0,air:0,y:rider.y*(1-fx)};
    if(shot!==null&&!prefs.reduce)focus={...focus,replayU:shot};
    if(watchAngle)focus={...focus,angle:watchAngle};
    focus={...focus,watching:(loadout.bot?'CPU · ':'')+loadout.name,watchRider:loadout};
    world.draw(focus,dt,0,states.filter(s=>s.slot!==slot).map(s=>({...s,...roster[s.slot]})),prefs.reduce);
  };
}
// Stay with the live field. Once all real players finish, the server simulates the
// remaining bots immediately. Reconstruct that exact tail in real time locally.
async function watchHeat(result,token){
  const {roster,id}=room,view=trailCamera(roster);
  const group=all.map(s=>Object.assign(Core.startState(room,s.slot),result.tail?.[s.slot]||Core.compact(s)));
  const isHuman=s=>!roster[s.slot].bot&&!s.done;
  let live=netRun&&group.some(isHuman),last=performance.now(),next=0,acc=0,target=-1,error=0,fetching=false;
  const finish=game.done&&!game.out&&game.d>=game.c.len;
  const start=last,span=prefs.reduce?900:4650,startTick=Math.max(...group.map(p=>p.t));
  let celebrating=finish;
  if(!finish&&!group.some(s=>!s.done)){result.rows??=Core.standings(group,roster);return}
  const bar=reviewBar(id);bar.stop.hidden=true;
  const feed=standsFeed(group),updateLap=liveLap(bar,roster);
  if(finish){
    bar.element.style.display='none';
    $('outro').className='win finishFly';$('outro').innerHTML='<strong>Finish!</strong>';
    show('outro',true);show('overlay',false);show('hud',false);
    world.pop(game,'land');
  }
  const active=()=>group.filter(s=>!s.done).sort((a,b)=>b.d-a.d);
  bar.change.onclick=()=>{const a=active();target=a[(a.findIndex(v=>v.slot===target)+1)%a.length]?.slot??-1};
  let remote=null;
  const hear=(s,event)=>{
    if(s.slot===target&&event!=='finish')watchCue(event,s.combo);
  };
  try{
    while(token===session&&(celebrating||group.some(s=>!s.done))){
      const now=await filmFrame(),dt=Math.min(.25,(now-last)/1000);last=now;
      if(live){
        if(!fetching&&!remote?.rows&&now>=next){
          fetching=true;next=now+175;
          api('results',{id,view:1}).then(r=>{remote=r;error=0}).catch(()=>error++).finally(()=>fetching=false);
        }
        if(error>8)throw Error('Connection lost');
        const caughtUp=feed(remote,dt,target);
        if(remote?.rows&&caughtUp){
          result.rows=remote.rows;
          group.forEach((s,j)=>Object.assign(s,remote.tail?.[j]||remote.states[j]));
          live=false;
        }
        if(!remote?.rows||!live)remote=null;
      }else{
        acc+=dt*60;while(acc>=1){Core.advance(group,roster,[],hear);acc--}
      }
      // Keep the same field moving while the local camera celebrates.
      // Late finishers and bots remain on their own race clocks.
      if(celebrating){
        const progress=Math.max(0,Math.min(1,(now-start)/span));
        const focus={...game,liveFinish:prefs.reduce?null:progress,coastTick:startTick+Math.max(0,now-start)*.06,finishFx:prefs.reduce?0:progress};
        world.draw(focus,dt,0,group.filter(p=>p.slot!==game.slot).map(p=>({...p,...roster[p.slot]})),prefs.reduce);
        if(progress<1)continue;
        celebrating=false;show('outro',false);
        // Finishers get the standings straight after the flyover. Live rows
        // continue to update there. Eliminated riders still get spectator mode.
        break;
      }
      if(target>=0&&group[target].done&&!group[target].out)watchCue('finish');
      const a=active();
      if(!a.length){
        // Let the last rider clear the arch before leaving spectator mode.
        if(target>=0&&group[target].done&&!group[target].out){
          updateLap(group,target,[]);
          bar.change.hidden=true;bar.progress.value=1;
          bar.label.innerHTML='Finished · '+riderName(roster[target]);
          let tick=now;
          while(token===session&&tick-now<(prefs.reduce?450:1250)){
            const nextFrame=await filmFrame();
            view(group,target,Math.min(.1,(nextFrame-tick)/1000),(nextFrame-now)/1300);
            tick=nextFrame;
          }
        }
        break;
      }
      if(!a.some(v=>v.slot===target))target=a[0].slot;
      updateLap(group,target,a);
      view(group,target,dt);
    }
    if(netRun&&!result.rows&&!finish)result.rows=(await api('results',{id})).rows;
  }finally{if(finish)show('outro',false);bar.remove()}
}
function filmSimulation(a){
  const states=a.roster.map((_,j)=>Core.startState(a,j));
  let frame=0,idx=0;
  function step(to,emit){
    while(frame<=to){
      const ops=[];
      // At the display boundary only departures take effect. Other inputs drive the next physics tick.
      while(idx<a.tape.length&&a.tape[idx][0]===frame&&(frame<to||a.tape[idx][2]===-1)){
        const [,j,key]=a.tape[idx++];
        if(key===-1)Object.assign(states[j],{out:true,done:true,lives:0});
        else ops[j]=key;
      }
      if(frame===to)break;
      Core.advance(states,a.roster,ops,emit);frame++;
    }
  }
  return {step,states};
}
async function raceReview(id,kind){
  if(!/^[a-z0-9]{6,32}$/.test(id))throw Error('Check the game ID.');
  const old=mode;mode='review';show('invitations',false);
  let bar,rec;
  const screens=['overlay','home','hud','world'].map(k=>[$(k),$(k).hidden]);
  try{
    const {race:a}=await api('replay',{id});
    world??=mountain();
    if(a.version!==1||!a.frames)throw Error('Recording unavailable.');
    const personal=kind==='mine',full=kind==='full',save=personal||kind==='save';
    const champ=personal?a.rows.find(q=>q.id===profile.code&&!q.bot):a.rows.find(q=>q.place===1)||a.rows.reduce((x,y)=>x.t>y.t?x:y);
    if(!champ)throw Error('Rider not found in this race.');
    let slot=champ.slot,final=full?a.frames:Math.min(a.frames,a.finalStart+champ.t),from=full?0:Math.max(a.finalStart,final-360);
    const duration=final-from+60;
    let view=trailCamera(a.roster),sim=filmSimulation(a);
    show('overlay',false);show('home',false);show('hud',false);show('world',true);
    bar=reviewBar(id);bar.change.hidden=!full;bar.stop.textContent=save?'Cancel':full?'Close':'Skip';
    bar.change.onclick=()=>slot=(slot+1)%a.roster.length;
    if(save)rec=await mp4Recorder();
    let start=0,last=0,tick=0,n=0,elapsed=0,rate=1,halt=false,seek=null,slider,stamp,dirty=true;
    if(full){
      const panel=document.createElement('div');panel.id='replayTools';
      panel.innerHTML='<button>Pause</button><button>1×</button><input type="range" min="0" step="1" value="0" aria-label="Seek game"><span></span>';
      const [freeze,speed,range,counter]=panel.children;slider=range;stamp=counter;slider.max=duration-1;
      freeze.onclick=()=>{halt=!halt;freeze.textContent=halt?'Resume':'Pause'};
      speed.onclick=()=>{rate=rate===1?2:rate===2 ? .5 : 1;speed.textContent=rate+'×'};
      slider.oninput=()=>slider.dataset.drag='1';
      slider.onchange=()=>{seek=Number(slider.value);delete slider.dataset.drag};
      bar.change.addEventListener('click',()=>dirty=true);
      bar.camera.addEventListener('click',()=>dirty=true);
      $('playSurface').append(panel);
    }
    const hear=(s,event)=>{if(s.slot===slot)watchCue(event,s.combo)};
    // Skip directly to the highlight or scrub point without replaying its lead-in.
    if(from)sim.step(from);
    while(!bar.exit){
      const now=await filmFrame();
      if(!start)last=start=now;
      const delta=save?1/20:Math.min(.125,(now-last)/1000);last=now;
      if(full){
        if(seek!==null){
          elapsed=seek;seek=null;dirty=true;
          sim=filmSimulation(a);sim.step(Math.min(final,elapsed));view=trailCamera(a.roster);
        }else if(halt&&!dirty)continue;
        else if(!halt)elapsed+=delta*60*rate;
        dirty=false;
        tick=Math.min(duration,Math.floor(elapsed));
        if(!slider.dataset.drag)slider.value=tick;
        stamp.textContent=clock(tick)+' / '+clock(duration);
      }else tick=Math.min(duration,save?n*3:Math.floor((now-start)*.06));
      sim.step(Math.min(final,from+tick),hear);
      const states=sim.states;
      if(full&&states[slot].done&&states.some(s=>!s.done))slot=states.filter(s=>!s.done).sort((p,q)=>q.d-p.d)[0].slot;
      const badge=full?(a.circuit?(states[slot].lastLap?'Lap 2':'Lap 1'):states[slot].practice?'Practice':'Final lap'):'Race highlight';
      bar.label.textContent=(save?'Saving MP4 · '+Math.floor(tick/duration*100)+'%':badge)+' · '+id;
      bar.progress.value=tick/duration;
      view(states,slot,delta,Math.max(0,(tick+from-final)/60),full?null:tick/duration);
      if(rec)await rec.add(n++,a.roster[slot].name,id,tick/duration);
      if(tick>=duration)break;
    }
    if(save&&!bar.exit){
      const blob=await rec.finish(),link=document.createElement('a');
      link.href=URL.createObjectURL(blob);link.download='FlurryRush-'+id+(personal?'-POV':'')+'.mp4';document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }
  }finally{
    rec?.close();bar?.remove();$('replayTools')?.remove();for(const [el,hidden] of screens)el.hidden=hidden;
    mode=old;paintInvitations();
  }
}
// ISO BMFF, single video track. AVC via WebCodecs. Browsers without an AVC
// encoder get independent JPEG samples in a real MP4 container.
function filmMP4(frames,keys,decoder,w,h){
  const txt=s=>new TextEncoder().encode(s),z=n=>new Uint8Array(n),word=x=>Uint8Array.of(x>>8,x),
    u=x=>Uint8Array.of(x>>>24,x>>>16,x>>>8,x),
    cat=(...parts)=>{let buf=z(parts.reduce((v,x)=>v+x.length,0)),i=0;for(let p of parts){buf.set(p,i);i+=p.length}return buf},
    box=(type,...p)=>cat(u(8+p.reduce((v,x)=>v+x.length,0)),txt(type),...p),
    full=(type,...p)=>box(type,u(0),...p);
  const count=frames.length,ftyp=box('ftyp',txt('isom'),u(512),txt('isomiso2mp41'+(decoder?'avc1':'')));
  const matrix=cat(u(65536),z(12),u(65536),z(12),u(1073741824));
  const times=cat(z(8),u(1000),u(count*50));
  const mvhd=full('mvhd',times,u(65536),word(256),z(10),matrix,z(24),u(2));
  const tkhd=box('tkhd',u(7),z(8),u(1),u(0),u(count*50),z(16),matrix,u(w*65536),u(h*65536));
  const mdhd=full('mdhd',times,word(0x55c4),word(0));
  const handler=full('hdlr',u(0),txt('vide'),z(12),txt('Flurry Rush'),z(1));
  const entry=box(decoder?'avc1':'mp4v',z(6),word(1),z(16),word(w),word(h),u(72<<16),u(72<<16),z(4),word(1),z(32),word(24),word(65535),decoder?box('avcC',decoder):full('esds',Uint8Array.of(3,25,0,1,0,4,17,108,17,0,0,0,0,0,0,0,0,0,0,0,5,2,0,0,6,1,2)));
  const stbl=box('stbl',full('stsd',u(1),entry),full('stts',u(1),u(count),u(50)),
    full('stss',u(keys.length),...keys.map(u)),full('stsc',u(1),u(1),u(count),u(1)),
    full('stsz',z(4),u(count),...frames.map(f=>u(f.length))),full('stco',u(1),u(ftyp.length+8)));
  const minf=box('minf',box('vmhd',u(1),z(8)),box('dinf',full('dref',u(1),box('url ',u(1)))),stbl);
  const moov=box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,handler,minf)));
  return new Blob([ftyp,u(8+frames.reduce((v,f)=>v+f.length,0)),txt('mdat'),...frames,moov],{type:'video/mp4'});
}
async function mp4Recorder(){
  const gl=$('gl'),cv=document.createElement('canvas'),x=cv.getContext('2d',{alpha:false});
  const w=cv.width=gl.width>=gl.height?960:540,h=cv.height=w===960?540:960;
  const sky=new Image(),src=getComputedStyle($('vista')).backgroundImage.match(/url\(["']?([^"')]+)/);
  if(src){sky.src=src[1];await sky.decode().catch(()=>{})}
  const frames=[],keys=[];
  let decoder,encoder,failure;
  const cfg={codec:'avc1.42001f',width:w,height:h,bitrate:3600000,framerate:20,latencyMode:'realtime',avc:{format:'avc'}};
  if(window.VideoEncoder&&window.VideoFrame)try{
    if((await VideoEncoder.isConfigSupported(cfg)).supported){
      encoder=new VideoEncoder({error:e=>failure=e,output:(chunk,meta)=>{
        if(meta.decoderConfig?.description)decoder=new Uint8Array(meta.decoderConfig.description);
        const packet=new Uint8Array(chunk.byteLength);chunk.copyTo(packet);
        if(chunk.type==='key')keys.push(frames.length+1);frames.push(packet);
      }});
      encoder.configure(cfg);
    }
  }catch{encoder=null}
  return {
    async add(i,name,id,progress){
      x.fillStyle='#268cf2';x.fillRect(0,0,w,h);
      if(sky.naturalWidth){let m=Math.max(w/sky.width,h/sky.height);x.drawImage(sky,(w-sky.width*m)/2,(h-sky.height*m)/2,sky.width*m,sky.height*m)}
      let m=Math.max(w/gl.width,h/gl.height);x.drawImage(gl,(w-gl.width*m)/2,(h-gl.height*m)/2,gl.width*m,gl.height*m);
      x.fillStyle='#061b44e8';x.beginPath();x.roundRect(17,17,Math.min(w-34,450),68,17);x.fill();
      x.fillStyle='white';x.font='900 23px Nun,Arial';x.fillText('FLURRY RUSH   /   '+name,32,46,407);
      x.fillStyle='#91edff';x.font='bold 15px Nun,Arial';x.fillText('MATCH HIGHLIGHT    •    '+id,33,69);
      x.fillRect(0,h-7,w*progress,7);
      if(failure)throw failure;
      if(encoder){
        const frame=new VideoFrame(cv,{timestamp:50000*i,duration:50000});
        encoder.encode(frame,{keyFrame:i%40===0});frame.close();
        if(encoder.encodeQueueSize>5)await encoder.flush();
      }else{
        const b=await new Promise(f=>cv.toBlob(f,'image/jpeg',.82));frames.push(new Uint8Array(await b.arrayBuffer()));keys.push(frames.length);
      }
    },
    async finish(){
      if(encoder){await encoder.flush();if(!decoder)throw Error('Video encoder not available.')}
      return filmMP4(frames,keys,decoder,w,h);
    },
    close(){if(encoder&&encoder.state!=='closed')encoder.close()}
  };
}
