// This lives outside the scaled game surface so browser controls, the notch
// and orientation changes never push its actions below the visible area.
const raceInstall=(()=>{
 const mobile=rushViewport.mobile&&(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches);
 const apple=/iPad|iPod|iPhone/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 const portrait=matchMedia('(orientation: portrait)');
 const installed=()=>rushAndroid||appView();
 const session='flurryLandscape2';
 let ask=null,guide=null,manual=false;
 function dismiss(){
   try{sessionStorage.setItem(session,'seen')}catch{}
   if(guide?.open)guide.close();
 }
 function sync(){
   document.documentElement.classList.toggle('rushNative',installed());
   if(!guide?.open)return;
   if(installed()&&!portrait.matches){dismiss();return}
   guide.querySelector('.goWideTitle').textContent=portrait.matches?'Turn your phone':'Ready to race';
   guide.querySelector('.goWideDescription').textContent=portrait.matches?'Rotate to landscape for a wider view of every lane.':'Landscape gives you the full track view.';
   guide.querySelector('.goWideGet').hidden=installed();
   guide.querySelector('.goWideContinue').textContent=installed()?'Continue':manual?'Back to game':'Skip and play in browser';
   guide.querySelector('.goWideInstall').textContent=ask?'Install the app':mobile?'Add to Home Screen':'Install the app';
   guide.querySelector('.goWideAPK').hidden=true;guide.querySelector('.goWideAPK').setAttribute('aria-label','Download Android APK, version 1.0.0');
 }
 function open(fromMenu){
   if(guide?.open)return;
   manual=fromMenu;
   if(!guide){
     guide=document.createElement('dialog');guide.id='goWide';guide.setAttribute('aria-labelledby','wideHeading');
     guide.innerHTML='<div class="wideGrid"><div class="goWideStage"><div class="miniDevice" aria-hidden="true"><i></i><img src="/rush-192.png?v=3d1" alt=""><b></b></div>'+
     '<svg viewBox="0 0 240 158" class="turnArrow" fill="none" aria-hidden="true"><path d="M25 88a92 92 0 0 1 62-75M72 6l16 7-7 17M215 70a92 92 0 0 1-62 75m15 7-16-7 7-17" stroke="#ffdc56" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'+
     '<div class="wideDetail"><strong>FLURRY RUSH &nbsp; / &nbsp; '+(mobile?'MOBILE':'INSTALL')+'</strong><h2 id="wideHeading" class="goWideTitle"></h2><p class="goWideDescription"></p>'+
     '<div class="goWideGet"><button type="button" class="goWideInstall"></button><a class="goWideAPK" href="/FlurryRush-1.0.0.apk" download>Download APK <small>Android · 1.0.0</small></a><div class="goWideSteps" role="status" hidden></div></div>'+
     '<button type="button" class="goWideContinue"></button></div></div>';
     document.body.append(guide);
     guide.querySelector('.goWideInstall').onclick=async()=>{
       const request=ask,info=guide.querySelector('.goWideSteps');
       if(request){
         ask=null;sync();
         try{await request.prompt();await request.userChoice;return}catch{}
       }
       info.hidden=!info.hidden;
       info.textContent=apple?'In Safari, tap Share, choose Add to Home Screen, then tap Add. If needed, tap More first.':mobile?'Open the browser menu (⋮), select Add to Home screen or Install app, then confirm. If unavailable, open this page in Chrome.':'Open this site on your phone to add it to your Home Screen, or use Install in your browser menu if available.';
       if(!info.hidden)info.scrollIntoView({block:'nearest'});
     };
     guide.querySelector('.goWideContinue').onclick=async()=>{
       dismiss();
       if(!manual&&mobile&&installed()&&portrait.matches&&screen.orientation?.lock){
         try{await screen.orientation.lock('landscape')}catch{} // Safari and windowed tabs use manual rotation.
       }
     };
     guide.addEventListener('cancel',dismiss);
     guide.addEventListener('keydown',e=>e.stopPropagation());
   }
   guide.querySelector('.goWideSteps').hidden=true;
   guide.showModal();sync();guide.scrollTop=0;
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();ask=event;sync()});
 window.addEventListener('appinstalled',()=>{ask=null;dismiss();sync()});
 portrait.addEventListener?.('change',sync);
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-getapp]')){e.preventDefault();e.stopPropagation();open(true)}
 },true);
 document.addEventListener('DOMContentLoaded',()=>{
   sync();
   if(!mobile||!/^\/(?:android\/?)?$/.test(location.pathname)||window.top!==window)return;
   write('turnHint',true);
   if(installed()&&!portrait.matches)return;
   try{if(sessionStorage.getItem(session))return}catch{}
   open(false);
 });
 return {open};
})();
