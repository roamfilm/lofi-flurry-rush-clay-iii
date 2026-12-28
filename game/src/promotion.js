// Rank promotion. One visible-time clock drives the emblem, effects and fanfare.
// The only trigger is a settled Rank Race reward, never a profile or history read.
const RankMovie=(()=>{
  let active=null;
  const shown=new Set();
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>1-(1-clamp(x))**3;
  const span=(t,a,b)=>clamp((t-a)/(b-a));
  const TAU=Math.PI*2;
  const themes=[
    ['#d6ffff','#58cfff','#1651a9','#173c75'],
    ['#ffe8a9','#ff9953','#9f3c24','#783954'],
    ['#ffffff','#b6eaff','#6675b8','#4170ae'],
    ['#fffad2','#ffcf25','#d25a0e','#a55526'],
    ['#acffff','#25b6ff','#1f46db','#173ba8'],
    ['#ffe3ff','#d67aff','#6922dc','#5324b7'],
    ['#ebffbf','#34ffd7','#007fc2','#126081'],
    ['#fff1a5','#ff5069','#ac104f','#9b1a53']
  ];
  function promotion(q,r){
    if(!r?.id||r.endless||r.practice||r.custom||!q?.finished||q.custom||q.practice||
       !Number.isFinite(q.rankAfter)||!Number.isFinite(q.rp)||q.rp<=0||q.rankAfter<q.rp)return null;
    const before=q.rankAfter-q.rp,from=Club.division(before),to=Club.division(q.rankAfter);
    if(to<=from)return null;
    return {from,to,old:Club.ladder(before).title,title:Club.ladder(q.rankAfter).title,gain:q.rp,after:q.rankAfter};
  }
  // Paint a layered alpine skyline once per viewport. Distant ridges are lighter.
  function sky(w,h,tier){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d'),[light,mid,,haze]=themes[tier];
    const rand=Core.random('sky-'+tier);
    let grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#030e31');grad.addColorStop(.46,haze);grad.addColorStop(.7,mid);grad.addColorStop(1,'#031232');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){
      const x=rand()*w,y=rand()*h*.71;
      g.fillStyle='rgba(249,252,255,'+(.2+.6*rand())+')';
      g.beginPath();g.arc(x,y,.6+rand()*h*.0016,0,TAU);g.fill();
    }
    function tri(x,y,a,b,c,d,ink){
      g.fillStyle=ink;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineTo(c,d);g.fill();
    }
    for(let layer=0;layer<3;layer++){
      const near=layer===2,foot=h*(.82+.08*layer);
      for(let u=-.19;u<1.25;u+=.14+rand()*.1){
        const x=u*w,y=h*(.64+.109*layer-.42*Math.abs(u-.5)-.12*rand());
        const width=Math.max(w*.27,h*.22)*(.88+.35*rand()),split=x+width*.08;
        const side=x>w*.5?-1:1;
        tri(x-width,foot,x,y,x+width,foot,['#305994','#142e60','#071b40'][layer]);
        tri(x+side*width,foot,x,y,split,foot,['#1d3b79','#0c2050','#051432'][layer]);
        // Break the snow line into facets that follow each face.
        const f=near?.19:.34;
        for(const sign of [-1,1]){
          const k=sign*width*f,v=(foot-y)*f;
          g.beginPath();g.moveTo(x,y);g.lineTo(x+k,y+v);
          g.lineTo(x+.48*k,y+.68*v);g.lineTo(x+.57*k,y+.97*v);
          g.lineTo(x+.28*k,y+.72*v);g.lineTo(x,y+.85*v);g.closePath();
          g.fillStyle=sign===side?(near?'#0a2149':'#6484c6'):(near?'#15396b':light);
          g.fill();
        }
      }
      g.fillStyle=['#305994','#142e60','#071b40'][layer];g.fillRect(0,foot,w,h);
    }
    for(let i=0;i<115;i++){
      const u=rand(),x=u*w,b=h*(1.02-rand()*.08),s=h*(.02+Math.abs(.5-u)*.5)*(.4+rand());
      for(let j=0;j<3;j++)tri(x,b-s*(1-.24*j),x-s*(.12+.044*j),b-s*(.51-.255*j),x+s*(.12+.044*j),b-s*(.51-.255*j),'#020e27');
    }
    grad=g.createLinearGradient(0,h*.50,0,h);
    grad.addColorStop(0,'#02113300');grad.addColorStop(.45,'#041031c6');grad.addColorStop(1,'#020a23');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    grad=g.createRadialGradient(w*.5,h*.43,0,w*.5,h*.43,Math.hypot(w*.5,h*.5));
    grad.addColorStop(0,'#06123800');grad.addColorStop(.58,'#040e361a');grad.addColorStop(1,'#010522cd');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    return c;
  }
  function shine(g,x,y,r,ink){
    g.fillStyle=ink;g.beginPath();g.moveTo(x,y-r);
    for(const [dx,dy] of [[.19,-.17],[.92,0],[.19,.17],[0,1],[-.19,.17],[-.92,0],[-.19,-.17]])g.lineTo(x+dx*r,y+dy*r);
    g.fill();
  }
  function halo(g,r,c){
    const glow=g.createRadialGradient(0,0,0,0,0,r);
    glow.addColorStop(0,c);glow.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=glow;g.fillRect(-r,-r,2*r,2*r);
  }
  // The two original ladder paths supply the shield and insignia. Feather
  // plates pivot individually, with one extra pair at each higher tier.
  const badges=[];
  function emblem(g,tier,open,glint){
    const [light,mid,dark]=themes[tier],gold=tier===7?'#ffca43':mid;
    const [shield,symbol]=badges[tier]??=medals[tier].map(d=>new Path2D(d));
    g.save();g.scale(3.75,3.75);g.translate(-50,-46);
    g.lineJoin='round';g.lineCap='round';
    function metal(x,y,w,h,stops){
      const m=g.createLinearGradient(x,y,x+w,y+h);
      stops.forEach((c,i)=>m.addColorStop(i/(stops.length-1),c));return m;
    }
    function plate(path,paint,line,width){
      g.fillStyle=paint;g.fill(path,'evenodd');
      if(line){g.lineWidth=width;g.strokeStyle=line;g.stroke(path)}
    }
    const wing=metal(0,-50,15,70,['#fff',light,gold,dark,mid]);
    const feathers=1+Math.floor(tier/2);
    for(const side of [-1,1])for(let i=feathers-1;i>=0;i--){
      const a=ease(open*1.4-i*.115);
      if(!a)continue;
      g.save();g.translate(50,49);g.scale(side,1);g.rotate((1-a)*1.05+i*.085);g.scale(.36+.64*a,.76+.24*a);
      const reach=63+4.1*tier-8*i,up=-29-3.6*tier+i*14;
      g.translate(0,1.5*i);
      const edge=new Path2D('M17 -7 L'+reach+' '+up+' L'+(reach-8)+' '+(up+16)+' L'+(reach-23)+' '+(up+22)+' L14 16 L10 14 Z');
      plate(edge,wing,'#061539',2);
      plate(new Path2D('M24 1 L'+(reach-2)+' '+(up+1)+' L'+(reach-13)+' '+(up+13)+' Z'),light);
      plate(new Path2D('M27 17 L'+(reach-9)+' '+(up+15)+' L'+(reach-22)+' '+(up+21)+' Z'),dark);
      g.restore();
    }
    const bevel=metal(12,8,65,80,['#fff',light,gold,'#fff',mid,dark,light]);
    g.save();g.translate(0,4);plate(shield,'#030e2c','#030e2c',4);g.restore();
    plate(shield,bevel,'#051431',2.4);
    g.save();g.translate(50,46);g.scale(.82,.82);g.translate(-50,-46);
    plate(shield,metal(20,15,60,68,[dark,'#172655','#041335',dark]),light,1.25);
    g.clip(shield);
    for(let i=0;i<12;i++){
      g.save();g.translate(50,46);g.rotate(TAU*i/12);
      plate(new Path2D('M0 0 L0 -55 L29 -53 Z'),mid+(i%2?'34':'0b'));g.restore();
    }
    g.restore();
    g.save();g.translate(0,2);plate(symbol,dark,'#020929',2);g.restore();
    plate(symbol,metal(30,19,20,43,['#fff',light,gold,light]),light,.75);
    g.save();g.clip(shield);
    if(glint>0&&glint<1){
      g.translate(-20+glint*155,0);g.transform(1,0,-.4,1,0,0);g.fillStyle='#ffffff6a';
      g.fillRect(0,0,13,100);g.fillRect(16,0,3,100);
    }
    g.restore();
    shine(g,28,18,3+6*Math.sin(Math.PI*glint),'white');
    if(tier>2)shine(g,77,55,2+5*Math.sin(Math.PI*glint),'#fff8c8');
    g.restore();
  }
  function flourish(g,k,t,bloom,sparks){
    const [light,mid,dark]=themes[k],rise=ease(bloom),r=188+32*rise;
    g.save();
    g.globalCompositeOperation='lighter';
    g.globalAlpha=.72*rise;
    // Copper sparks, silver snow, gold sunburst, floating sapphire crystals,
    // amethyst lightning, aurora ribbons and the summit fireworks.
    if(k===6){
      for(let band=0;band<3;band++){
        const grad=g.createLinearGradient(0,-425,0,150);
        grad.addColorStop(0,'#3de6ff00');grad.addColorStop(.6,['#12bf7266','#1da6ef70','#9161ff55'][band]);grad.addColorStop(1,'#86fff000');
        g.fillStyle=grad;g.beginPath();g.moveTo(-1300,-500);
        for(let x=-1300;x<=1300;x+=12){
          const y=Math.sin(x*.006+band+t*2.7)*65+Math.cos(x*.013+t)*22;
          g.lineTo(x,y-45+band*22);
        }
        g.lineTo(1300,-500);g.fill();
      }
    }
    if(k===5 && bloom<2){
      g.strokeStyle='#b671f7';g.lineWidth=2;
      for(let side of [-1,1]){
        g.beginPath();g.moveTo(0,0);
        for(let i=1;i<=26;i++){
          const v=Math.sin(i*7.2+Math.floor(t*9))*16;
          g.lineTo(side*(i*31+v),-i*10+Math.sin(i*1.13)*30+v);
        }
        g.stroke();
      }
    }
    if(k===3||k===7){
      g.save();g.rotate(t*.11);
      const paint=g.createLinearGradient(0,0,0,-610);
      paint.addColorStop(0,'#ffd34575');paint.addColorStop(1,'#ff9a2700');g.fillStyle=paint;
      for(let i=0;i<36;i++){
        g.rotate(TAU/36);g.beginPath();g.moveTo(0,0);g.lineTo(-16,-600);g.lineTo(i%2?3:27,-600);g.fill();
      }
      g.restore();
    }
    if(k===7){
      for(let i=0;i<6;i++){
        const age=span(bloom,.15+i*.19,1.25+i*.19);
        if(age<=0||age>=1)continue;
        g.save();g.globalAlpha=(1-age)*.95;
        g.translate((i%2?1:-1)*(330+i*60),-180+95*(i%3));
        g.lineWidth=4;g.strokeStyle=i%3?'#ffc660':'#ff4889';
        for(let n=0;n<22;n++){
          const a=TAU*n/22,l=(150+Math.sin(n*7)*31)*ease(age);
          g.beginPath();g.moveTo(Math.cos(a)*l*.78,Math.sin(a)*l*.78+age**2*125);
          g.lineTo(Math.cos(a)*l,Math.sin(a)*l+age**2*158);g.stroke();
        }
        g.restore();
      }
    }
    // Split circular traces give the emblem a separate orbit from the burst.
    g.save();g.rotate(t*.36);
    for(let i=0;i<3;i++){
      g.rotate(TAU/3);g.lineWidth=2;g.strokeStyle=light+'83';
      g.beginPath();g.arc(0,0,r-17,.16,1.98);g.stroke();
      g.strokeStyle=mid+'40';g.lineWidth=5;g.beginPath();g.arc(0,0,r-10,.66,1.145);g.stroke();
      shine(g,r-17,0,9,light);
    }
    g.restore();
    g.globalCompositeOperation='source-over';
    for(let i=0;i<sparks.length;i++){
      const [a,speed,seed,size]=sparks[i],age=span(bloom,.04*seed,1.65+speed);
      if(i%3 && age>=1)continue;
      const l=(130+speed*580)*ease(age),x=l*Math.cos(a),y=l*Math.sin(a)+age*age*173;
      g.globalAlpha=rise*(1-age)*.97;
      if(i%3===0){
        g.globalAlpha=.45+.42*Math.sin(t*2+seed*50);
        const dist=215+speed*655;
        shine(g,dist*Math.cos(a),dist*Math.sin(a)+22*Math.sin(t*2+seed*9),size*.45,light);
        continue;
      }
      g.save();g.translate(x,y);g.rotate(a+t*3+seed*21);
      if(k===1){
        g.rotate(-t*3-seed*21);g.fillStyle=i%2?'#ffd893':'#ff8433';
        g.fillRect(-size*2.1,-2,size*2.1,3.5);
      }else if(k===2||k===6){
        g.strokeStyle=light;g.lineWidth=2.3;
        for(let n=0;n<6;n++){
          g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(size,0);
          g.moveTo(size*.8,0);g.lineTo(size*.57,-size*.22);g.stroke();
        }
      }else if(k===4||k===5){
        const a=size*1.65;
        g.fillStyle=mid;g.beginPath();g.moveTo(-a,0);g.lineTo(a*.4,-a*.42);g.lineTo(a,0);g.lineTo(0,a*.44);g.fill();
        g.fillStyle=i%2?light:dark;g.beginPath();g.moveTo(-a,0);g.lineTo(a*.4,-a*.42);g.lineTo(a,0);g.fill();
      }else if(i%2===1) shine(g,0,0,size,light);
      else{g.fillStyle=i%4?'#fff5a9':'#ffb714';g.fillRect(-size/2,-3,size,6)}
      g.restore();
    }
    g.restore();
  }

  function stage(data,dialog,still){
    const {from,to,old,title,gain}=data;
    const [light,mid]=themes[to];
    dialog.innerHTML='<canvas aria-hidden="true"></canvas><div class="rankFrame">'+
      '<div class="rankKick" aria-hidden="true"><i></i><b>Rank up!</b><i></i></div>'+
      '<h2 id="rankNew"></h2><div class="rankSummary"><span></span><b></b></div>'+
      '<button type="button" class="main" hidden>Continue</button></div>';
    const canvas=dialog.querySelector('canvas'),pane=dialog.querySelector('.rankFrame');
    const [kick,label,line,button]=pane.children;
    label.textContent=old;
    line.firstChild.textContent='From '+old;
    line.lastChild.textContent=data.after>=Club.summit?rankScoreLabel(data.after):'+'+gain+' RP';
    pane.style.setProperty('--light',light);pane.style.setProperty('--accent',mid);
    dialog.classList.toggle('quiet',still);
    const g=canvas.getContext('2d',{alpha:false}),low=prefs.low,rand=Core.random('promotion'+to);
    const particles=Array.from({length:low?58:110},()=>[rand()*TAU,rand(),rand(),rand()*13+5]);
    const finish=still?0:3.1+to*.155;
    let w,h,skyline,x,y,u,unit,time=0,step=-1;
    function resize(){
      const safe=getComputedStyle($('fitBounds')),box=dialog.getBoundingClientRect();
      const [top,right,bottom,left]=['Top','Right','Bottom','Left'].map(s=>parseFloat(safe['padding'+s])||0);
      w=box.width;h=box.height;
      if(!w||!h)return;
      const scale=Math.min(devicePixelRatio||1,low?1.25:2,Math.sqrt((low?1100000:2700000)/(w*h)));
      canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
      g.setTransform(scale,0,0,scale,0,0);
      const W=Math.max(1,w-left-right),H=Math.max(1,h-top-bottom);
      unit=Math.min(1.2,H/1000,W/608);
      u=Math.min(unit,W/(540+to*31));
      x=left+W/2;y=top+H/2;
      pane.style.setProperty('--size',unit+'px');
      pane.style.left=x+'px';pane.style.top=y+'px';
      skyline=sky(canvas.width,canvas.height,to);
      draw();
    }
    function sound(t){
      if(still)return;
      const beat=t<.8?0:t<1.16?1:t<1.64?2:t<2.15?3:4;
      if(step===beat)return;
      step=beat;
      const root=[0,220,247,262,294,330,370,392][to];
      if(beat===0)tone(root/2,.64,'triangle',.085,0,root);
      if(beat===1)tone(root,.38,'sine',.055,0,root*4);
      if(beat===2){
        tone(146,.44,'sine',.14,0,42);
        [1,1.25,1.5,2].forEach((v,i)=>tone(root*v,.81,'triangle',.074,i*.075));
      }
      if(beat===3)tone(root*3,.75,'sine',.034);
      if(beat===4&&to>=4)[2,2.5,3,4].forEach((v,i)=>tone(root*v,.86,'sine',.032,i*.095));
    }
    function draw(){
      if(!skyline||!w||!h)return;
      const t=still?5:time,burst=t-1.16,charge=span(t,.6,1.16);
      g.drawImage(skyline,0,0,w,h);
      g.save();g.translate(x,y-100*unit);g.scale(u,u);
      const open=ease(span(t,1.16,2.05)),arrive=ease(span(t,1.16,1.72));
      g.globalCompositeOperation='lighter';
      halo(g,490,(burst<0?themes[from][1]:mid)+'83');
      if(burst<0){
        for(let i=0;i<32;i++){
          g.rotate(TAU/32);g.fillStyle=light+'af';
          g.fillRect(0,-161-((i*.173+t*1.43)%1)*356,2+charge*2,12+charge*58);
        }
        g.strokeStyle=light+'a6';g.lineWidth=2+charge*3;g.beginPath();
        g.arc(0,0,255-167*charge,0,TAU);g.stroke();
      }else{
        for(const delay of [0,.16]){
          const factor=span(burst,delay,.87+delay);
          if(factor>=1)continue;
          g.globalAlpha=1-factor;g.strokeStyle=light;g.lineWidth=13-11*factor;g.beginPath();
          g.arc(0,0,68+490*ease(factor),0,TAU);g.stroke();
        }
      }
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
      if(burst>=0)flourish(g,to,t,burst,particles);
      g.save();
      if(burst<0){
        const size=.88-.57*charge;
        g.scale(size*(1-.88*charge),size);g.rotate(charge*-.22);
        emblem(g,from,1,charge);
      }else{
        // Once revealed, let the crest breathe until Continue. The timeline never
        // rewinds, so the reveal, fireworks and fanfare only happen once.
        const idle=still?0:Math.max(0,t-finish),phase=idle*TAU/4.8;
        const size=.35+.65*arrive+.23*Math.sin(Math.PI*span(burst,0,.57))+.024*(1-Math.cos(phase));
        g.translate(0,5*(Math.cos(phase)-1));
        g.scale(size*(.24+.76*arrive),size);
        emblem(g,to,open,idle>0?span(idle%4.8,1.7,2.74):span(t,1.96,2.8));
      }
      g.restore();
      const flash=Math.max(0,1-Math.abs(burst)*4.8);
      if(flash>0){
        g.globalAlpha=flash;halo(g,340,'#fff6d7');
        g.scale(4,.085);halo(g,245,'#ffffeb');
      }
      g.restore();
      const reveal=ease(span(t,1.5,2.01)),text=burst<0?old:title;
      if(label.textContent!==text)label.textContent=text;
      kick.style.opacity=open;kick.style.transform='translateY('+((1-open)*90*unit)+'px) rotate(-4deg)';
      label.style.color=burst<0?themes[from][0]:light;
      label.style.opacity=burst<0?1-charge:reveal;
      label.style.transform='translateY('+((burst<0?charge:-1+reveal)*52*unit)+'px)';
      line.style.opacity=ease(span(t,2.05,2.44));
      sound(t);
    }
    const observer=new ResizeObserver(resize);
    observer.observe(dialog);
    resize();
    return {button,finish,paint(t){time=t;draw()},clear(){observer.disconnect();skyline=null;canvas.width=canvas.height=1}};
  }

  function schedule(q,roomInfo,token){
    const data=promotion(q,roomInfo);
    if(!data||active||!profile?.code)return;
    const key='rankMovie:'+profile.code,id=roomInfo.id;
    const prior=read(key,[]);
    if(shown.has(key+':'+id)||(Array.isArray(prior)&&prior.includes(id)))return;
    const still=prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dialog=document.createElement('dialog');
    dialog.id='rankPromotion';
    dialog.setAttribute('aria-label','Promoted from '+data.old+' to '+data.title+'. '+data.gain+' rank points earned.');
    dialog.addEventListener('cancel',ev=>ev.preventDefault());
    const oldFocus=document.activeElement;
    let movie,raf=0,elapsed=0,previous=0,lastPaint=-1;
    const lead=still?1.05:1.85;
    function close(){
      if(active?.dialog!==dialog)return;
      active=null;
      cancelAnimationFrame(raf);
      movie?.clear();
      if(dialog.open)dialog.close();
      dialog.remove();
      document.removeEventListener('visibilitychange',resetClock);
      if(oldFocus?.isConnected&&oldFocus!==document.body)oldFocus.focus({preventScroll:true});
      paintInvitations();
    }
    function resetClock(){previous=0}
    function step(now){
      if(active?.dialog!==dialog)return;
      if(token!==session||mode!=='finish'||modal!=='finish'||room?.id!==id){close();return}
      if(!dialog.open&&movie){close();return}
      if(document.hidden||raceLock.open||gameUpdate.open){
        resetClock();raf=requestAnimationFrame(step);return;
      }
      if(previous)elapsed+=Math.min(.1,(now-previous)/1000);
      previous=now;
      try{
        if(elapsed>=lead){
          if(!movie){
            document.body.append(dialog);dialog.showModal();
            movie=stage(data,dialog,still);
            if(shown.size>=64)shown.clear();
            shown.add(key+':'+id);
            write(key,[id,...(Array.isArray(prior)?prior.slice(0,31):[])]);
          }
          const t=elapsed-lead;
          if(t>=movie.finish&&movie.button.hidden){
            movie.paint(movie.finish);lastPaint=t;
            movie.button.hidden=false;
            movie.button.onclick=()=>{tone(740,.18,'sine',.038);close()};
            movie.button.focus({preventScroll:true});
            if(still)return;
          }
          if(t-lastPaint>=(prefs.low?.032:.013)){
            movie.paint(t);lastPaint=t;
          }
        }
        raf=requestAnimationFrame(step);
      }catch(error){
        // The completed race and its controls must remain usable on any device.
        console.warn('Rank presentation unavailable',error);close();
      }
    }
    active={dialog,close,start(){if(!movie)elapsed=lead}};
    document.addEventListener('visibilitychange',resetClock);
    paintInvitations();
    raf=requestAnimationFrame(step);
  }
  return {schedule,get busy(){return !!active},close(){active?.close()},start(){active?.start()}};
})();
