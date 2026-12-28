let onSite=false,legacyHost=false,doorPending=false;
const gameEntry=rushAndroid?'/android/':'/';
const publicGame='https://flurryrush.roam-7843.chatgpt.site/';
function enterGame(result){
 if(!result.save?.member)throw Error('Sign in to continue.');
 cancelAnimationFrame(entryFrame);
 $('rushStart')?.remove();
 accept(result);loaded=true;paintLatency(true);if(onSite)initDesk().catch(()=>{});
 last=performance.now();requestAnimationFrame(frame);
 document.body.classList.remove('locked');$('home').inert=false;show('gate',false);show('overlay',false);modal='';
 if($('entryBrand').firstChild)document.querySelector('.brand').appendChild($('entryBrand').firstChild);
 if(invitation)history.replaceState(null,'',location.pathname);
 const review=new URLSearchParams(location.search).get('review');
 if(!raceLock.open&&hosted&&reviewOwner&&review&&/^[a-z0-9]{6,32}$/.test(review)){
   history.replaceState(null,'',location.pathname);
   raceReview(review,'full').catch(e=>notify(e.message));
 }else if(!raceLock.open&&onSite&&result.loginGiftId&&!result.signupBonus&&!new URLSearchParams(location.search).has('inbox')){
   previewLoginGift(result.loginGiftId).catch(()=>{}); // The Inbox still holds the gift if offline.
 }
 if(result.signupBonus)setTimeout(()=>takeGift('+350 Drops · +2 Diamonds',lootArt('cash'),'Invite signup gift',false,'Welcome reward'),450);
 if(!raceLock.open&&!result.signupBonus&&!result.loginGiftId&&!review&&!read('turnHint',false))setTimeout(()=>rotationTip(false),650);
 setInterval(updateSpinClock,1000);setInterval(pulse,2400);
}
function doorScreen(stage){
 if(loaded)return;
 if(stage==='summit'){showSummit();return}
 $('gate').classList.toggle('still',prefs.reduce);
 previewEntry();
 $('door').dataset.stage=stage;
 if(!$('entryBrand').firstChild)$('entryBrand').appendChild($('logo'));
 const creating=stage==='signup',field=(id,title,hint,max,kind='text',autofill='off')=>'<label>'+title+'<input type="'+kind+'" id="'+id+'" maxlength="'+max+'" placeholder="'+hint+'" autocomplete="'+autofill+'" '+(id!=='ref'?'required':'')+'></label>';
 const cta=(id,title,primary=false)=>'<button type="button" data-door="'+id+'" class="'+(primary?'main':'minor light')+'">'+title+'</button>';
 const send=label=>'<button class="main" type="submit">'+label+'</button>';
 let title='',body='',kicker=onSite?'FLURRY RUSH':hosted?'PRIVATE SERVER':'OFFLINE EDITION';
 if(stage==='welcome'){
   title='Ready to ride?';
   body='<p>'+(onSite?'Create a rider to start racing, or log in to pick up where you left off.':hosted?'Log in to this server to access your rider.':'Your local rider stays in this browser. Play online to use your profile on other devices.')+'</p>'+cta('signup','Create account',true)+cta('signin','Log in')+($('rushStart')?'<button type="button" class="accessLink backToSummit" data-door="summit">Back to start</button>':'')+(!hosted?'<a class="accessLink" href="'+publicGame+'">Play online</a>':'')
 }else if(stage==='retry'){title='Connection lost';body='<p>We couldn’t reach your account. Your saved progress stays on the server.</p>'+cta('retry','Try again',true)}
 else if(stage==='rider'){
   title='Create your rider';body='<p>Other riders will see this name. You’ll need a Name Card to change it.</p>'+field('username','Rider name','1–16 characters',16)+field('ref','Invite code · optional','Friend’s username',32)+send('Create rider')+'<a class="accessLink" target="_top" href="/signout-with-chatgpt?return_to='+gameEntry+'">Switch account</a>'
 }else if(onSite){
   title=creating?'Create account':'Welcome back';
   const watch=new URLSearchParams(location.search).get('review');
   const next=gameEntry+(watch&&/^[a-z0-9]{6,32}$/.test(watch)?'?review='+watch:(invitation&&invitation.length<=32?'?invite='+encodeURIComponent(invitation):''));
   body='<p>'+(creating?'Sign in with ChatGPT to save your progress. You’ll choose a rider name next.':'Use the ChatGPT account linked to your rider to load your gear, rank and race history.')+'</p><a class="continueAuth" href="/signin-with-chatgpt?return_to='+encodeURIComponent(next)+'" target="_top">Continue with ChatGPT</a>'+cta('welcome','Back');
 }else if(stage==='verify'){title='Verify email';body=field('otp','Six-digit code','From your email',6,'text','one-time-code')+send('Verify account')+cta('signup','Back')}
 else if(stage==='legacy'){title='Previous rider';body=field('oldKey','Private rider code','32 characters',32,'password')+send('Log in')+cta('welcome','Back')}
 else{
   title=creating?'Create account':'Log in';
   body=field('username',hosted&&!creating?'Username or email':'Rider name','Username',creating?16:160,'text','username')+
    (creating&&hosted?field('email','Email','Email for verification',160,'email','email'):'')+
    field('passcode','Password','At least 10 characters',128,'password',creating?'new-password':'current-password')+
    (creating&&hosted?field('ref','Invite code · optional','Friend’s username',32):'')+
    (creating&&hosted&&!mailReady?'<p>This server has no email sender. Use the <a href="'+publicGame+'">online edition</a> to create a rider.</p>':send(creating?(hosted?'Send code':'Create rider'):'Log in'))+
    cta('welcome','Back')+(!creating?'<button type="button" class="accessLink" data-door="legacy">Use a previous rider code</button>':'')
 }

 if(onSite && (stage==='signup'||stage==='signin'||stage==='rider'))body+='<a class="accessLink" target="_blank" rel="noopener" href="/privacy/">Privacy policy</a>';
 const step=onSite?(creating?1:stage==='rider'?2:0):0;
 const heading=step?'<div class="passStep"><span>Step '+step+' of 2</span><i aria-hidden="true"></i><i aria-hidden="true"></i></div>':'<div class="eyeline">'+kicker+'</div>';
 html('door','<form aria-labelledby="doorTitle">'+heading+'<h2 id="doorTitle" tabindex="-1">'+title+'</h2>'+body+'<span id="doorError" role="alert"></span></form>');
 $('door').scrollTop=0;
 if($('ref')&&invitation.length<=32)$('ref').value=invitation;
 const f=$('door').querySelector('form');
 f.onclick=e=>{if(doorPending)return;const p=e.target.closest('[data-door]')?.dataset.door;if(p==='retry')location.reload();else if(p){doorScreen(p);if(p!=='summit')$('doorTitle')?.focus({preventScroll:true})}};
 f.onsubmit=async e=>{
   e.preventDefault();if(doorPending)return;doorPending=true;
   const name=$('username')?.value.trim(),password=$('passcode')?.value,ref=$('ref')?.value.trim(),submit=f.querySelector('button[type=submit]');
   submit.disabled=true;
   try{
    if(onSite&&stage==='rider'){const r=await remote('enroll',{name,ref});key='site-'+r.save.code;enterGame(r)}
    else if(stage==='legacy'){const old=$('oldKey').value.trim().toLowerCase();if(!/^[a-f0-9]{32}$/.test(old))throw Error('Check your rider code.'); const r=await api('login',{},old);key=old;write('active',key);enterGame(r)}
    else if(legacyHost){
      if(creating){await remote('requestcode',{name,password,email:$('email').value,ref});doorScreen('verify')}
      else{const r=stage==='verify'?await remote('confirm',{code:$('otp').value.trim()}):await remote('signin',{user:name,password});key=r.pass;write('active',key);enterGame(await remote('login'))}
    }else{
      if(password.length<10)throw Error('Use at least 10 characters.');
      const id='account9.'+name.normalize('NFC').toLowerCase();let rec=read(id,null);
      if(creating&&rec)throw Error('This local name already exists.');
      if(!creating&&!rec)throw Error('Check the local name and password.');
      const salt=rec?.salt||randKey(), bytes=s=>new TextEncoder().encode(s);
      const base=await crypto.subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveBits']);
      const secret=Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes(salt),iterations:600000,hash:'SHA-256'},base,128)),v=>v.toString(16).padStart(2,'0')).join('');
      let local=read('arena2',{});
      if(creating){
       const old=local?.users?.[guest];if(old&&!old.save.member){
         local.users[secret]=old;delete local.users[guest]
       }
       Club.request(local,secret,'hello',{},Date.now(),cp,true,true);
       Club.request(local,secret,'register',{name},Date.now(),cp,true,true);
       write('arena2',local);write(id,{salt});
      }
      if(!local.users?.[secret]?.save.member)throw Error('Check the local name and password.');
      key=secret;enterGame(await api('login'));
    }
   }catch(err){txt('doorError',err.message)}finally{doorPending=false;submit.disabled=false}
 };
}
async function leaveGame(){
 await api('leave').catch(()=>{});if(legacyHost)await api('signout').catch(()=>{});
 write('active',guest);if(onSite)window.open('/signout-with-chatgpt?return_to='+gameEntry,'_top');else location.reload()
}
function outfitRing(p,n){
 const id=Club.borders[n][2],color=Core.gear[id][3],accent=['#ffe485','#66ffed','#bcb2ff','#ffa5df','#fff','#6ceaff'][id%6];
 return '<i class="rim outfitRing '+(radiantGear(id)?'flowRing flow'+(id%3):'')+'" style="--match:'+color+';--accent:'+accent+';--angle:'+(id*47%360)+'deg">'+face(p.avatar,p.photo)+'</i>';
}
