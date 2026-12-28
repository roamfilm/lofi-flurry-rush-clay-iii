// The page always stays at device scale. A fixed, clipped parent keeps the
// logical desktop-sized surface out of Safari's document scroll area.
const rushViewport=(()=>{
  const root=document.documentElement, surface=document.getElementById('playSurface');
  const area=document.getElementById('fitBounds');
  const state={scale:1,mobile:false};
  const installed=matchMedia('(display-mode: standalone)');
  if(!navigator.maxTouchPoints && !navigator.standalone && !installed.matches &&
     !matchMedia('(pointer: coarse)').matches)return state;

  state.mobile=true;
  const vv=window.visualViewport;
  const supportsLayout=CSS.supports('container-type:size') && CSS.supports('height:1cqh');
  // Use the surface's dimensions for the existing responsive rules, including
  // dialogs and the race HUD. Keep input, motion and display queries native.
  if(supportsLayout){
    const css=document.getElementById('gameStyles');
    css.textContent=css.textContent.replace(/url\([^)]*\)|@media\s*([^{}]+)\{|(\d)[sdl]?v([wh])\b|env\(safe-area-inset-\w+\)/g,
      (source,condition,num,axis)=>{
        if(num)return num+'cq'+axis;
        if(condition && !/pointer|hover|display-mode|prefers-|screen/.test(condition)){
          const parts=condition.trim().split(/\s*,\s*/);
          return '@container rush '+(parts.length===1?parts[0]:parts.map(q=>'('+q+')').join(' or '))+'{';
        }
        return source.startsWith('env(')?'0px':source;
      });
  }
  root.classList.add('deviceFit');
  let scheduled=0,settle=0,late=0,previous='';
  const editing=()=>document.activeElement?.matches('input,textarea,[contenteditable=true]');
  function measure(){
    scheduled=0;
    const width=Math.min(area.clientWidth,innerWidth,vv?.width||Infinity);
    let height=Math.min(area.clientHeight,innerHeight,vv?.height||Infinity);
    if(!(width>0&&height>0))return;
    // Never switch to landscape or zoom the UI when only the keyboard opens.
    if(editing() && previous && height<area.clientHeight*.78)return;
    const standalone=navigator.standalone||installed.matches;
    if(standalone){
      // iOS can keep portrait screen dimensions after a Home Screen rotation.
      const short=Math.min(screen.width,screen.height),long=Math.max(screen.width,screen.height);
      if(short>0&&long>short&&Math.abs(width-long)<4)height=Math.min(height,short);
    }
    const style=getComputedStyle(area);
    const left=parseFloat(style.paddingLeft),right=parseFloat(style.paddingRight);
    const top=parseFloat(style.paddingTop),bottom=parseFloat(style.paddingBottom);
    const w=Math.floor(width-left-right),h=Math.floor(height-top-bottom);
    if(w<1||h<1)return;
    const landscape=supportsLayout && w>h && h<=565 && w<=1150;
    const scale=landscape?Math.min(1,w/1104,h/600):1;
    // Avoid edge panels colliding with the dock on extra-wide screens.
    const designW=Math.floor(Math.min(w/scale,landscape?2.38*h/scale:Infinity));
    const designH=Math.floor(h/scale);
    const x=left+(w-designW*scale)/2;
    const signature=[width,height,x,top,designW,designH,scale].join(':');
    if((window.scrollY||window.scrollX)&&!editing())window.scrollTo(0,0);
    if(previous===signature)return;
    previous=signature;
    state.scale=scale;
    root.classList.toggle('widePhone',landscape);
    surface.style.width=designW+'px';
    surface.style.height=designH+'px';
    surface.style.left=x+'px';
    surface.style.top=top+'px';
    surface.style.transform='scale('+scale+')';
    // Only extend scenery through the notch and home-indicator strips.
    // The actual controls and menus stay within the safe rectangle.
    surface.style.setProperty('--bleed-x',-x/scale+'px');
    surface.style.setProperty('--bleed-y',-top/scale+'px');
    surface.style.setProperty('--bleed-right',(designW-(width-x)/scale)+'px');
    surface.style.setProperty('--bleed-bottom',(designH-(height-top)/scale)+'px');
    window.dispatchEvent(new Event('rushresize'));
  }
  function update(){if(!scheduled)scheduled=requestAnimationFrame(measure)}
  // WebKit may deliver the new safe-area values later than orientationchange.
  function recheck(){
    update();
    clearTimeout(settle);clearTimeout(late);
    settle=setTimeout(update,160);
    late=setTimeout(update,650);
  }
  measure();
  for(const event of ['load','resize','orientationchange','pageshow','focusout'])addEventListener(event,recheck);
  for(const event of ['fullscreenchange','webkitfullscreenchange','visibilitychange'])document.addEventListener(event,recheck);
  vv?.addEventListener('resize',recheck);
  vv?.addEventListener('scroll',update);
  if(window.ResizeObserver)new ResizeObserver(update).observe(area);
  return state;
})();
