// Only paint the squad supplied by the roster. A user can also type dashes in a name.
function riderName(p){
  const tag=p.squad, name=p.name??Club.displayName(p);
  if(!tag||!name.endsWith(' - '+tag))return safeText(name);
  return safeText(name.slice(0,-tag.length))+'<mark class="clubTag">'+safeText(tag)+'</mark>';
}
function viewClub(p){
  return p.squad ? btn('viewSquad-'+p.squad,'View squad','minor viewClub') : '';
}
async function openProfileSquad(tag){
  const from=viewer;
  if(from?.person?.squad!==tag)return;
  const list=await api('squadTable');
  if(from!==viewer||!['profile','person'].includes(modal)||from.tab!=='main')return;
  if(!list.rows.some(s=>s.tag===tag&&s.riders.some(p=>p.id===from.person.id))){
    notify('Squad changed. Reopen the profile.');
    return;
  }
  standingsView=list;
  teamDetail(tag);
}

// A tip only. Never lock the orientation or block the controls.
let turnTimeout;
function closeTurnTip(){
  clearTimeout(turnTimeout);
  document.getElementById('turnTip')?.remove();
  window.removeEventListener('resize',checkOrientation);
  document.removeEventListener('pointerdown',closeTurnTip,true);
}
function checkOrientation(){if(innerWidth>=innerHeight)closeTurnTip()}
function rotationTip(explicit){
  if(innerWidth>=innerHeight||innerWidth>700||!matchMedia('(pointer:coarse)').matches&&!navigator.maxTouchPoints)return;
  if(!explicit&&(modal||!loaded||mode!=='home'||!$('reveal').hidden||!$('invitations').hidden||!$('overlay').hidden||document.hidden))return;
  closeTurnTip();
  const tip=document.createElement('aside');
  tip.id='turnTip';
  tip.setAttribute('role','status');
  tip.innerHTML='<svg aria-hidden="true" viewBox="0 0 84 76">'+
    '<g fill="none" stroke="#ffdc4d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 37Q9 17 28 9m-11-1 11 1-5 10M70 39Q75 59 56 67m11 1-11-1 5-10"/></g>'+
    '<g class="turnScreen"><rect x="27" y="11" width="30" height="54" rx="6" stroke="#e5fbff" stroke-width="3" fill="#0865c5"/>'+
    '<path d="M30 45 40 29 47 39 54 33V60H30Z" fill="#79daff"/><path d="M36 35 40 29 45 36 40 34Z" fill="white"/>'+
    '<path d="M38 15H46M37 60H47" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></svg>'+
    '<span><strong>Turn your phone</strong><small>Play in landscape for a wider view.</small></span>';
  document.body.appendChild(tip);
  window.addEventListener('resize',checkOrientation);
  document.addEventListener('pointerdown',closeTurnTip,true);
  turnTimeout=setTimeout(closeTurnTip,4600);
  if(!read('turnHint',false))write('turnHint',true);
}

// Use an explicit lock in addition to color. Keep rarity and purchase controls unobscured.
function collectionLock(locked,detail='Not owned'){
  return locked?'<span class="collectionLock" role="img" aria-label="'+safeText(detail)+'" title="'+safeText(detail)+'">'+icon('lock')+'</span>':'';
}
function unlockSource(id){
  const [,kind,price,,lv]=gear[id];
  if(price==null)return id>=97?'Christmas boxes':id>=70?'Christmas Trail':'Free spin';
  return Club.level(profile)<lv?'Level '+lv:Core.diamond(id)?'Diamond shop':'Drops shop';
}
function borderSource(id,lv,match){
  if(Club.borders[id]?.[3])return 'Shop · Special';
  if(id===Club.festiveFrame)return 'Christmas boxes';
  if(id===10)return 'Christmas Trail';
  if(id===9)return 'Free spin';
  return match!=null?'Get portrait':'Level '+lv;
}
function shelfName(title,source){
  return '<small>'+safeText(title)+'</small>'+(source?'<span class="unlockFrom">'+safeText(source)+'</span>':'');
}
function eventOwnership(owned){
  return owned?'<strong aria-label="Owned">✓</strong>':collectionLock(true,'Locked · Christmas boxes');
}

function setPanelTitle(title){
  const tag=/^Squad · ([A-Z]{2,4})$/.exec(title)?.[1]||/^([A-Z]{2,4}) · Leader settings$/.exec(title)?.[1];
  if(tag){
    const split=title.startsWith('Squad')?['Squad · ','']:['',' · Leader settings'];
    html('heading',split[0]+'<mark class="clubTag">'+tag+'</mark>'+split[1]);
  }else txt('heading',title);
}

// Indices follow Core.loot. The slot reel is cosmetic and never changes the pickup.
const bubbleStyles=[
  null,
  ['#9ff9ff','#0085ed','#15358c',
   '<path fill="none" stroke="white" stroke-width="3.5" d="M4 14h13M1 23h12M6 33h12"/><circle cx="28" cy="24" r="15" fill="#9cdbff"/><path d="M15 25Q15 8 29 9Q43 10 43 23L36 31 30 29 26 34Z" stroke="none"/><path d="m22 18 5-4m8 10 2-1" stroke="#5fbef2" stroke-width="3.8"/>'],
  ['#d6e1ff','#676fff','#2b1969',
   '<path d="M4 37 3 17 16 26 23 4 32 25 45 14 42 37 25 43Z"/><path stroke="none" fill="#78cbff" d="M23 7 26 39 15 37Zm8 29 12-18-3 17-11 5ZM6 34l-1-13 9 16Z"/><path d="M4 37 24 32 42 37 25 44Z" fill="#409ceb"/>'],
  ['#e5cbff','#a259fc','#3f167e',
   '<g stroke="white" stroke-width="3.8"><path d="M24 4V44M7 14l34 20M7 34l34-20M17 8l7 7 7-7M17 40l7-7 7 7M7 21l8-2-2-8M35 37l-2-8 8-2M7 27l8 2-2 8M35 11l-2 8 8 2" fill="none"/></g><path d="M24 16 31 20V28L24 32 17 28V20Z" fill="#8ee9ff"/>'],
  ['#80ffcd','#09b6a1','#074578',
   '<path d="M24 3 42 10V23Q40 37 24 45 8 37 6 23V10Z"/><path d="M24 9 37 14V22Q36 32 24 39 12 32 11 22V14Z" fill="#0dcc9a"/><path d="M24 10v27Q13 31 12 22v-7Z" fill="#64f7cf" stroke="none"/><path d="m16 23 6 6 10-11" fill="none" stroke="white" stroke-width="4"/>'],
  ['#ffe47c','#ff8834','#9c2150',
   '<g transform="rotate(35 24 24)"><path d="M18 19 8 26v10l12-5m10-12 10 7v10l-12-5" fill="#ff725a"/><path d="M24 2Q10 14 17 32H31Q38 14 24 2Z"/><circle cx="24" cy="18" r="4.5" fill="#43c6ff"/><path d="M19 35Q18 40 24 47 30 40 29 35Z" fill="#ffd64d"/></g>'],
  ['#fff09b','#ef4f5b','#8a155d',
   '<path d="M22 3h15L26 19h14L14 46l5-18H7Z" fill="#ffdc3b"/><path d="M23 6h9L16 24h-5Z" stroke="none"/><path d="m8 9 4 4m25 20 4 4m-10 1 1 6" fill="none" stroke="#fff8bf" stroke-width="3"/>'],
  ['#8bdefe','#426fe1','#22206e',
   '<path d="M21 14h6v5h7v5h-7v13q7-1 9-7l-5-1 13-7-1 14-3-3Q35 41 24 45 13 41 8 33l-3 3-1-14 13 7-5 1q2 6 9 7V24h-7v-5h7Z"/><circle cx="24" cy="10" r="7" fill="#ffda65"/><circle cx="24" cy="10" r="2.5" fill="#174cb5"/>'],
  ['#ffb4f9','#e239ac','#621371',
   '<g stroke-width="3.5" fill="none" stroke="white"><path d="M9 11Q-1 24 9 37M39 11Q49 24 39 37M15 16Q8 24 15 32M33 16Q40 24 33 32"/></g><circle cx="24" cy="24" r="6"/><path d="M8 6 40 42" stroke-width="7"/><path d="M8 6 40 42" stroke="#ffe854" stroke-width="4"/>']
];
function powerPaint(id){
 const [rim,tone,deep]=bubbleStyles[id];
 return '--rimLight:'+rim+';--tone:'+tone+';--deep:'+deep;
}
function spell(id){
 return '<svg aria-hidden="true" style="'+powerPaint(id)+'" viewBox="0 0 60 60">'+
   '<circle cx="30" cy="30" r="29" fill="var(--deep)" stroke="var(--rimLight)" stroke-width="2"/>'+
   '<circle cx="30" cy="27" r="25" fill="var(--tone)"/><path d="M7 28A23 23 0 0 1 52 21L7 37Z" fill="white" opacity=".18"/>'+
   '<g stroke="#0a2455" stroke-width="2.4" fill="white" stroke-linejoin="round" stroke-linecap="round" transform="translate(7 6) scale(.95)">'+bubbleStyles[id][3]+'</g>'+
   '<path d="M13 13q5-6 14-7m19 44 4-4" fill="none" stroke="white" opacity=".88" stroke-width="3.2" stroke-linecap="round"/></svg>';
}
function drawBubbleButton(el,id,jammed,roll){
 const reel=roll?Array.from({length:6},()=>spell(1+Math.floor(Math.random()*(bubbleStyles.length-1)))).join(''):'';
 const note=jammed?'Item blocked':matchMedia('(pointer: coarse)').matches?'Tap to use':'Tap or press E';
 el.classList.add('loaded');
 el.classList.toggle('jammed',jammed);
 el.setAttribute('aria-label',Core.loot[id]+'. '+(jammed?note:Core.desc[id]+'. '+note));
 el.setAttribute('aria-disabled',String(jammed));
 el.style.cssText=powerPaint(id);
 el.innerHTML='<i><span class="spinStrip '+(roll?'spinRoll':'')+'">'+reel+spell(id)+'</span></i>'+
   '<span class="bubbleLabel '+(roll?'freshPower':'')+'"><b>'+(jammed?'Jammed':Core.loot[id])+'</b><small>'+note+'</small></span>';
}
function bubbleGuide(){
 return '<section class="bubbleGuide">'+Core.loot.slice(1).map((name,i)=>
   '<div class="powerEntry" style="'+powerPaint(i+1)+'">'+spell(i+1)+'<span><strong>'+name+'</strong><small>'+Core.desc[i+1]+'</small></span></div>').join('')+'</section>';
}
