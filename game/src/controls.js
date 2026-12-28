// The controller preference is local, so switching devices never changes another screen.
const handSymbol='<svg aria-hidden="true" class="palm" viewBox="0 0 54 58"><path d="M12 35 5 27a5 5 0 0 1 7-7l7 6V7a5 5 0 0 1 10 0v11a5 5 0 0 1 9 2 5 5 0 0 1 8 3 4 4 0 0 1 6 5v8c0 7-4 9-6 14H23c-1-5-7-10-11-15Z" fill="white" stroke="#092954" stroke-linejoin="round" stroke-width="3"/><path d="M29 16v10m9-8v9m8-5v6" stroke="#183d67" stroke-width="2.4" stroke-linecap="round"/><path fill="#54d5ff" stroke="#102c5b" stroke-width="3" d="M22 46h26v9H22Z"/></svg>';
function touchRider(){
 return !!navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches;
}
function driveSelector(){
 const option=(value,title,caption,art)=>
   '<button class="driveCard" data-a="driveMode-'+value+'" aria-pressed="'+((prefs.controller||'both')===value)+'">'+
   '<span class="driveScene" aria-hidden="true">'+art+'</span><span class="pickDot">'+icon('check')+'</span>'+
   '<strong>'+title+'</strong><small>'+caption+'</small></button>';
 return '<div class="driveOptions" role="group" aria-label="Choose race controls" style="--driveSky:url('+scenePhotos[0]+')">'+
   option('both','Buttons + Swipe','Show arrows and jump','<span class="driveKeys">'+icon('back')+icon('up')+icon('chev')+'</span>')+
   option('swipe','Swipe Only','Hide arrows and jump','<span class="demoSlide">'+icon('back')+icon('chev')+handSymbol+'</span>')+'</div>';
}
function applyDriveMode(){
 const hidden=prefs.controller==='swipe';
 $('hud').classList.toggle('swipeLayout',hidden);
 $('padL').hidden=hidden;
 $('padR').hidden=hidden;
 finger=null;
}
function renderDriveSelection(){
 for(const card of document.querySelectorAll('.driveCard'))card.setAttribute('aria-pressed',String(card.dataset.a==='driveMode-'+(prefs.controller||'both')));
}
function selectDriveMode(choice){
 if(!['both','swipe'].includes(choice))return;
 if(prefs.controller!==choice)prefs.swipeGuideSeen=false;
 prefs.controller=choice;
 write('settings',prefs);
 applyDriveMode();
 renderDriveSelection();
}
function firstDriveChoice(next){
 if(mode!=='home'||modal||prefs.controller||!touchRider())return false;
 box('driveIntro','Choose controls','<div class="driveIntro"><p>Swipe in either mode. Keep the buttons if you want extra help.</p>'+
   driveSelector()+'<div class="driveLesson"><div class="demoSlide">'+icon('back')+icon('chev')+handSymbol+'</div>'+
   '<span><strong>Swipe to steer</strong><small>Tap or swipe up to jump. Swipe down for Rush.</small></span></div>'+
   btn('driveNext-'+next,'Continue','main')+'<small>Change anytime in Settings or Pause.</small></div>');
 return true;
}
let swipeTimer=0;
function hideSwipeGuide(){
 if(!swipeTimer)return;
 clearTimeout(swipeTimer);swipeTimer=0;
 $('driveCoach')?.remove();
}
function scheduleSwipeGuide(){
 hideSwipeGuide();
 if(prefs.swipeGuideSeen||!touchRider())return;
 const token=session;
 swipeTimer=setTimeout(()=>{
   swipeTimer=0;
   if(token!==session||!loaded||mode!=='run'||paused||modal||game?.done||game?.down||document.hidden)return;
   const tip=document.createElement('div');
   tip.id='driveCoach';tip.setAttribute('role','status');
   tip.innerHTML='<div class="demoSlide">'+icon('back')+icon('chev')+handSymbol+'</div>'+
     '<div><strong>Swipe to steer</strong><small>Tap or swipe up to jump</small></div>';
   $('hud').appendChild(tip);
   prefs.swipeGuideSeen=true;write('settings',prefs);
   swipeTimer=setTimeout(hideSwipeGuide,3900);
 },550);
}
function settingsPanel(){
 const toggle=(key,label)=>'<button class="prefSwitch" role="switch" aria-label="'+label+'" aria-checked="'+!!prefs[key]+'" data-a="set-'+key+'"><span></span></button>';
 const volume=(key,label)=>'<div class="prefVolume"><div><label for="v'+key+'">'+label+' <output id="vol'+key+'">'+prefs[key+'Volume']+'%</output></label>'+
   '<input id="v'+key+'" type="range" min="0" max="100" step="1" value="'+prefs[key+'Volume']+'"></div>'+toggle(key,label)+'</div>';
 const nav=(act,image,label,extra='')=>btn(act,icon(image)+'<span>'+label+'</span>','settingLink '+extra);
 const owners=reviewOwner?'<div class="ownerTools">'+nav('ownersView','riders','Game owners','ownerManage')+
  (hosted?'<div class="prefPair"><a class="settingLink" href="/owner" target="_top">'+icon('ranks')+'<span>Open race desk</span></a>'+
  '<a class="settingLink" href="/owner?panel=credits" target="_top">'+icon('daily')+'<span>Send currency or items</span></a></div><a class="settingLink ownerManage" href="/owner?panel=codes" target="_top">'+icon('daily')+'<span>Redeem codes</span></a>':'')+'</div>':'';
 return '<div class="preferencePanel"><div class="soundBox">'+volume('sound','Sounds')+volume('music','Music')+
   '<div class="prefToggles"><div>Reduce motion'+toggle('reduce','Reduce motion')+'</div><div><span>Battery saver<small>30 FPS when on</small></span>'+toggle('low','Battery saver')+'</div></div></div>'+
   '<div class="driveBox"><h3>Race controls</h3>'+driveSelector()+'<small>Tap or swipe up to jump. Swipe down for Rush.</small></div>'+
   '<div class="prefPair">'+nav('help','help','How to play')+nav('support','headset','Live Support')+'</div>'+
   (!rushAndroid&&!appView()?'<button type="button" class="settingLink reportLink" data-getapp>Install the app</button>':'')+
   (!reviewOwner?nav('bugReport','bugReport','Report a bug or glitch','reportLink'):'')+
   (onSite?'<div class="prefPair"><a class="settingLink" href="/privacy/" target="_blank" rel="noopener">Privacy policy</a>'+
   '<a class="settingLink" href="/delete-account/" target="_blank" rel="noopener">Delete account</a></div>':'')+owners+
   '<div class="creator"><img alt="" src="@@creator@@"><div><b>Created by RoamFilm</b><small>Collabs · <a href="https://roamfilm.xyz" target="_blank" rel="noopener noreferrer">roamfilm.xyz</a></small></div></div></div>';
}
icons.bugReport='<path d="M7 11a5 5 0 0 1 10 0v5a5 5 0 0 1-10 0Z" fill="#ffae3d"/><path d="M7 12h10m-5 0v8M9 6 7 3m8 3 2-3M7 10 3 7m14 3 4-3M7 14H2m15 0h5M7 17l-4 4m14-4 4 4"/>';
function bugForm(){
 box('newCase','Bug report','<div class="bugForm"><div class="bugLead">'+icon('bugReport')+'<div><strong>Private support chat</strong><small>Only you and the support team can see your report.</small></div></div>'+
  '<label>Where did it happen?<select id="caseSubject" data-bug="true">'+['Gameplay','Race lobby','Shop and rewards','Account and profile','Squads and chat','Other'].map(v=>'<option>'+v+'</option>').join('')+'</select></label>'+
  '<label>What went wrong?<textarea id="caseBody" rows="5" maxlength="1300" placeholder="What did you tap? What happened next? Include a race ID if you have one."></textarea></label>'+
  '<small>You can add a screenshot in chat. Check Live Support for replies, usually within 1–24 hours.</small>'+
  btn('ticketSubmit','Send report & open chat','main')+'</div>');
}
