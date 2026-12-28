
function quantityView(q){
 const valid=Number.isInteger(q)&&q>=1&&q<=50;
 specialOrder.count=valid?q:0;
 const price=specialCatalog().find(v=>v[0]===specialOrder.sku)[2]*q;
 html('orderCost',valid?'Total · '+gems(price):'Choose a whole number from 1 to 50');
 html('confirmUnits',buttons(btn('backHome','Cancel','minor light'),!valid?'':price>profile.diamonds?btn('packs-1','Get Diamonds'):btn('buySpecial','Confirm × '+q,'main')));
 document.querySelector('[data-a="quantity-down"]').disabled=q<=1;
 document.querySelector('[data-a="quantity-up"]').disabled=q>=50;
}
let pinDraft=[];
function pinArt(m){
 const glyph=['M16 30v-3a8 8 0 0 1 16 0v3M24 21a6 6 0 1 1 0-12 6 6 0 1 1 0 12',
 'M13 25 26 12q6-5 9 1 2 3-2 7L20 33q-6 4-9-1-2-4 2-7ZM17 21l9 8m-5-12 9 8',
 'M13 13q11 6 22 0v9q-11 5-22 0ZM24 25v9l8-2V24M25 29l6-2',
 'M10 19Q23 5 34 18l-7 1m7-1-1-7M37 25Q23 40 13 26l7-1m-7 1 1 7',
 'M24 10 36 17V28L24 35 12 28V17ZM24 16l6 4v5l-6 4-6-4v-5Z',
 'M13 12h22v20H13ZM18 26l5-5 5 6 3-3M28 18h1',
 'M10 18l7-7h14l7 7-14 16ZM11 18h26M24 11l-6 7 6 16 6-16Z',
 'M10 31Q12 17 35 10L22 23l13-3-17 13 2-6Z',
 'M24 10v7m-13 4 13-4 13 4M24 17v8l-9 9m9-9 9 9M21 11a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
 'M15 16q16-12 20 4 1 14-17 12M18 26l-5 5 5 5M21 22l6-5',
 'M12 17l7 7 3-14 6 13 8-5-4 13H16zM21 30h6',
 'M14 34V10l10 3 10-3v14l-10 3-10-3M24 13v14',
 'M10 32l10-18 5 9 4-7 10 16ZM16 21h8',
 'M24 9l6 4 6 1-2 12-10 9-10-9-2-12 6-1ZM18 21l4 4 9-10',
 'M16 11h16v8q0 9-8 9t-8-9ZM16 15H10q0 9 7 9m15-9h6q0 9-7 9m-7 4v6m-6 0h12'][m.group];
 const color=['#65e2ff','#da9cff','#ffce4e','#67ffda','#ff91b0'][m.tier];
 const crown=m.tier>1?'<path class="pinWings" d="M4 15 0 9l1 12 7 8 1-6-5-3m40-5 4-6-1 12-7 8-1-6 5-3" fill="currentColor" stroke="#fff" stroke-width=".75"/>':'';
 return '<svg class="collectorPin medalLv'+m.tier+'" viewBox="-1 0 50 52" role="img" aria-label="'+m.title+'" style="color:'+color+'"><title>'+m.title+' · '+m.goal+' '+m.kind+'</title><path fill="#06214b" stroke="currentColor" stroke-width="2.5" d="M24 2 44 10v17Q44 40 24 50 4 40 4 27V10Z"/><path fill="currentColor" opacity=".27" d="M24 5 41 12v15L24 40 7 27V12Z"/><path d="'+glyph+'" stroke="white" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+Array.from({length:m.tier+1},(_,i)=>'<circle fill="currentColor" r="1.65" cx="'+(24+6*i-3*m.tier)+'" cy="39"/>').join('')+crown+'</svg>';
}
function pinRow(p,own){
 const pins=(p.badgePins||[]).map(id=>Club.collectibles.find(x=>x.id===id)).filter(Boolean).slice(0,3);
 if(!own&&!pins.length)return '';
 const row=Array.from({length:3},(_,i)=>pins[i]?pinArt(pins[i]):'<i>'+(own?'+':'')+'</i>').join('');
 return own?'<button class="pinBar" aria-label="Edit badges" data-a="edit">'+row+'</button>':'<div class="pinBar">'+row+'</div>';
}
function pinPicker(){
 const cards=Club.collectibles.filter(m=>profile.received.includes(m.id)).map(m=>btn('pinBadge-'+m.id.slice(3),pinArt(m)+'<small>'+m.title+'</small>','pinPick '+(pinDraft.includes(m.id)?'chosen':''))).join('');
 const body='<div class="pickTitle">Badges <b>'+pinDraft.length+' / 3</b></div><div class="sweep">'+(cards||'<small>Claim your first collection badge in Awards.</small>')+'</div>';
 return '<section id="pinSelect">'+body+'</section>';
}
function collectionAwards(){
 return '<div class="medalHeading"><h3>Collection badges</h3><b>'+Club.collectibles.filter(m=>profile.received.includes(m.id)).length+' / '+Club.collectibles.length+'</b></div><small>Claim a badge and pin it in Customize profile.</small><div class="sweep badgeDeck">'+
 Club.medalProgress(profile).sort((a,b)=>Number(!b.claimed&&b.count>=b.goal)-Number(!a.claimed&&a.count>=a.goal)).map(m=>
 '<div>'+collectionLock(!m.claimed&&m.count<m.goal,'Locked · Complete the collection')+pinArt(m)+'<b>'+m.title+'</b><small>'+Math.min(m.goal,m.count)+' / '+m.goal+' '+m.kind+'</small>'+
 (m.claimed?'<b>Claimed ✓</b>':m.count>=m.goal?btn('award-'+m.id,'Claim','minor dot'):'<progress max="'+m.goal+'" value="'+m.count+'"></progress>')+'</div>').join('')+'</div>';
}

let lastDropTotal=0,dropTally=0,dropAt=0,crowdSeen=0;
function showCrowd(c){
 if(!c||c.seq<=crowdSeen)return;
 crowdSeen=c.seq;
 html('viewNotice','<span>'+riderName(c)+'</span>'+(c.joined?' joined · Spectating':' left the stands'));
 show('viewNotice',true);
 setTimeout(()=>{if(crowdSeen===c.seq)show('viewNotice',false)},2900);
}
function updatePickupPanel(s){
 const now=performance.now(),loot=$('lootButton');
 const heldLoot=!!s.loot&&!s.endless&&!s.down&&!s.done;
 loot.hidden=!heldLoot;
 if(heldLoot&&loot.dataset.n!==''+s.loot+!!s.jam){
   const rolling=loot.dataset.n===undefined&&!s.jam&&!prefs.reduce&&!prefs.low&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   loot.dataset.n=''+s.loot+!!s.jam;
   drawBubbleButton(loot,s.loot,!!s.jam,rolling);
 }else if(!heldLoot)delete loot.dataset.n;
 txt('score',fmt(s.points));txt('area','Style');
 const speed=Math.round(s.v*3.6),key=[s.drops,s.wonGems||0,speed].join('/');
 if($('pickup').dataset.readout!==key){
   $('pickup').dataset.readout=key;
   html('pickup','<b>'+icon('drop')+fmt(s.drops)+'</b><b><i class="facet"></i>'+fmt(s.wonGems||0)+'</b><small>'+speed+' km/h</small>');
 }
 if(s.drops>lastDropTotal){
   dropTally=(now-dropAt<1500?dropTally:0)+s.drops-lastDropTotal;dropAt=now;
   const pop=$('dropCounter');
   if(s.endless)pop.style.transform='translate3d('+($('world').clientWidth*.62)+'px,'+($('world').clientHeight*.58)+'px,0)';
    pop.innerHTML=icon('drop')+' +'+dropTally;pop.hidden=false;pop.style.opacity=1;
   if(!prefs.reduce&&pop.animate){pop.getAnimations().forEach(v=>v.cancel());pop.animate([{scale:'.82'},{scale:'1.15'},{scale:'1'}],{duration:205})}
 }
 lastDropTotal=s.drops;
 if(!$('dropCounter').hidden){
   const age=now-dropAt;
   if(age>1500)show('dropCounter',false);
   else if(age>1000)$('dropCounter').style.opacity=(1500-age)/500;
 }
}

async function rankDirectory(auto,quiet=false){
 const source=modal,token=session;
 const list=await api('lobbies');
 if(mode!=='home'||token!==session||source!==modal)return;
 if(auto&&!list.rows.length)return play(false,null,null,false,null,{freshRank:true});
 const cards=list.rows.map(l=>{
   const n=l.riders.length+l.watching,full=n>=5;
   return '<div class="raceOffer '+(l.racing?'onTrack':'')+'" style="--hostTint:'+Club.divisions[Club.division(l.riders[0].rp||0)][2]+'">'+crest(Club.division(l.riders[0].rp||0))+'<div><small>'+
    (l.racing?'LIVE · '+safeText(C[l.i].name):l.ms?'Starting · '+Math.ceil(l.ms/1000)+'s':'Open lobby')+
    '  ·  '+n+'/5</small><strong>'+riderName(l.riders[0])+'</strong><div class="guestFaces">'+l.riders.map(p=>'<span title="'+safeText(p.name)+'">'+framed(p)+'</span>').join('')+
    (l.watching?'<small>'+l.watching+' watching</small>':'')+'</div><small>'+l.riders.slice(1).map(p=>riderName(p)).join(' · ')+'</small></div>'+
    (full?'<b>Full</b>':btn('joinRank-'+l.id,l.racing?'Watch & join':'Join',l.racing?'minor':'main'))+'</div>';
 }).join('')||'<p class="sub">No open rooms yet. Create a lobby to host the first race.</p>';
 if(quiet&&$('rankList')){html('rankList',cards);return}
 box('directoryRank','Rank Race',btn('newRank','+ Create a new lobby','main newRank')+
   '<div class="pickTitle">Race lobbies'+btn('refreshRank','Refresh','minor light')+'</div><small>Join until the countdown ends. Watch a race in progress to reserve a seat in the next round.</small><div id="rankList">'+cards+'</div>');
}
async function joinStands(r,token){
 const {id,roster}=r,bar=reviewBar(id),view=trailCamera(roster);
 const riders=r.states.map((v,j)=>Object.assign(Core.startState(r,j),v));
 const feed=standsFeed(riders),updateLap=liveLap(bar,roster);
 let slot=-1,waiting=false,reply=null,next=0,failures=0,previous=performance.now();
 mode='watch';modal='';modalHistory=[];musicStart(r.i);
 show('home',false);show('overlay',false);show('world',true);show('hud',false);
 bar.stop.textContent='Leave';
 const active=()=>riders.filter(s=>!s.done).sort((a,b)=>b.d-a.d);
 bar.change.onclick=()=>{const group=active();slot=group[(group.findIndex(s=>s.slot===slot)+1)%group.length]?.slot??-1};
 try{
   while(session===token&&!bar.exit){
     const now=await filmFrame(),dt=Math.min(.16,(now-previous)/1000);previous=now;
     const caughtUp=feed(reply,dt,slot);
     if(reply?.over&&caughtUp){
       const final=slot<0?null:reply.motion?Core.unpack(reply.motion[slot]):reply.states?.[slot];
       if(final?.done&&!final.out)watchCue('finish');
       break;
     }
     if(!reply?.over)reply=null;
     if(failures>=6)throw Error('Lost the spectator feed.');
     if(!waiting&&!reply?.over&&now>next){
       next=now+175;waiting=true;
       api('watchRace',{id,view:1}).then(v=>{reply=v;failures=0}).catch(()=>failures++).finally(()=>waiting=false);
     }
     if(slot>=0&&riders[slot].done&&!riders[slot].out)watchCue('finish');
     const live=active();
     if(!live.some(s=>s.slot===slot))slot=live[0]?.slot??-1;
     if(slot<0)continue;
     updateLap(riders,slot,live);
     view(riders,slot,dt);
   }
 }finally{bar.remove()}
 if(token!==session)return;
 if(bar.exit){home();return}
 show('world',false);show('home',true);mode='queue';musicStart();
 const nextRoom=await api('watchNext',{id});
 if(token!==session){await api('cancel',{id:nextRoom.id});return}
 return nextRoom;
}
function commsPanel(){
 return '<section class="roomComms"><div><b>Lobby chat</b>'+btn('micLobby','Mic off','minor light')+btn('audioLobby','Audio off','minor light')+'</div>'+
 '<small id="voiceInfo">Peer audio can share your IP with riders. Mic and listening are separate.</small><div id="roomLog" role="log"></div>'+
 '<div><input id="lobbyText" aria-label="Lobby message" maxlength="100" autocomplete="off" placeholder="Message the lobby"><button class="openStamps" type="button" data-a="lobbyStickers" aria-expanded="false" aria-label="Lofi stickers">'+sticker(8)+'</button>'+btn('sayLobby','Send')+'</div><section hidden id="lobbyTray"></section></section>';
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='lobbyText'&&!e.isComposing)action('sayLobby')});
let nextLobbyMessage=0;
async function lobbyPost(index){
 const el=$('lobbyText'),stamp=Number.isInteger(index),value=stamp?index:el?.value.trim();
 if(!room||!el||(!stamp&&!value))return;
 const id=room.id;
 busy=true;
 const wait=nextLobbyMessage-performance.now();
 if(stamp&&wait>0){
   await new Promise(done=>setTimeout(done,wait));
   if(id!==room?.id||el!==$('lobbyText')||room.phase!=='queue')return;
 }
 await api('lobbyChat',{id,type:stamp?'sticker':'text',value});
 nextLobbyMessage=performance.now()+810;
 if(el!==$('lobbyText'))return;
 if(!stamp&&el.value.trim()===value)el.value='';
 if(!$('lobbyTray').hidden)openStickers('lobbyStickers');
}
function syncComms(r){
 if(!$('roomLog'))return;
 const log=$('roomLog');
 const markup=r.messages.map(m=>'<div><b>'+riderName(m)+'</b> '+(m.type==='sticker'?sticker(m.value):safeText(m.value))+'</div>').join('');
 if(log._last!==markup){log.innerHTML=log._last=markup;log.scrollTop=log.scrollHeight}
 if(voiceRoom?.id===r.id)voicePoll(r);
}


// Voice is opt-in for each lobby. Only short-lived connection descriptions
// pass through the lobby. Microphone audio streams directly between peers.
let voiceRoom=null;
function endPair(peer){
 peer.pc.close();
 if(peer.out){peer.out.pause();peer.out.srcObject=null;peer.out.remove()}
}
function closeComms(){
 const old=voiceRoom;voiceRoom=null;
 if(!old)return;
 old.stream?.getTracks().forEach(t=>t.stop());
 for(const peer of old.peers.values())endPair(peer);
}
function voiceLabels(v){
 if(!v||!$('voiceInfo'))return;
 for(const [act,title,on] of [['micLobby','Mic',v.mic],['audioLobby','Audio',v.listen]]){
   const el=document.querySelector('[data-a="'+act+'"]');
   if(el){el.textContent=title+(on?' on':' off');el.setAttribute('aria-pressed',String(on))}
 }
 const pairs=[...v.peers.values()];
 const live=pairs.filter(o=>o.pc.connectionState==='connected').length;
 txt('voiceInfo',v.issue||(live?'Voice connected · '+live+' peer'+(live===1?'':'s'):pairs.length?'Connecting audio…':v.mic||v.listen?'Voice ready · Waiting for a peer':'Peer audio can share your IP with riders. Mic and listening are separate.'));
}
async function switchVoice(microphone){
 if(mode!=='queue'||!$('voiceInfo')||!room||room.phase!=='queue')return;
 if(!window.RTCPeerConnection)throw Error('Voice unavailable in this browser.');
 busy=true;
 const id=room.id,old=voiceRoom,token=session;
 const mic=microphone?!old?.mic:!!old?.mic,listen=microphone?!!old?.listen:!old?.listen;
 let stream=mic?old?.stream:null;
 if(mic&&!stream){
   try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})}
   catch{throw Error('Allow microphone access in your browser to talk.')}
 }
 if(token!==session||room?.id!==id||room.phase!=='queue'){stream?.getTracks().forEach(t=>t.stop());return}
 if(old&&stream===old.stream)old.stream=null;
 closeComms();
 const v=voiceRoom={id,mic,listen,key:crypto.getRandomValues(new Uint32Array(1))[0]||1,peers:new Map(),stream};
 voiceLabels(v);
 try{await api('voiceState',{id,mic,listen,key:v.key})}
 catch(e){if(v===voiceRoom){closeComms();voiceLabels({peers:new Map()})}throw e}
 if(v===voiceRoom&&stream)stream.getAudioTracks()[0].onended=()=>{if(voiceRoom===v)action('micLobby')};
}
async function sendPeer(v,peer,payload){
 const pc=peer.pc;
 await pc.setLocalDescription(payload);
 if(pc.iceGatheringState!=='complete')await new Promise(done=>{
   const timer=setTimeout(done,3000);
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);done()}};
 });
 if(voiceRoom!==v||v.peers.get(peer.code)!==peer)return;
 await api('signalPeer',{id:v.id,fromKey:v.key,to:peer.code,toKey:peer.key,type:payload.type,sdp:pc.localDescription.sdp});
}
async function negotiate(v,peer,msg){
 const pc=peer.pc;
 try{
   if(msg){
     await pc.setRemoteDescription({type:msg.type,sdp:msg.sdp});
     if(msg.type==='offer')await sendPeer(v,peer,await pc.createAnswer());
   }else await sendPeer(v,peer,await pc.createOffer());
 }catch{if(voiceRoom===v&&v.peers.get(peer.code)===peer)v.issue='Voice connection unavailable. Toggle audio to retry.'}
}
function voicePoll(r){
 const v=voiceRoom,me=profile.code;
 if(r.talk?.[me]?.key!==v.key)return;
 for(const [id,peer] of v.peers)if(r.talk[id]?.key!==peer.key){endPair(peer);v.peers.delete(id);v.issue=''}
 for(const [code,side] of Object.entries(r.talk)){
   const send=v.mic&&side.listen,recv=v.listen&&side.mic;
   if(code===me||(!send&&!recv))continue;
   let peer=v.peers.get(code);
   const caller=send&&(!recv||me<code);
   if(!peer){
     const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
     peer={pc,key:side.key,code};v.peers.set(code,peer);
     pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')v.issue='Peer unreachable. Try lobby text chat.'};
     if(recv)pc.ontrack=e=>{
       if(voiceRoom!==v||v.peers.get(code)!==peer||e.track.kind!=='audio')return;
       const out=peer.out=document.createElement('audio');out.autoplay=true;out.playsInline=true;
       out.srcObject=new MediaStream([e.track]);document.body.append(out);
       out.play().catch(()=>{v.issue='Tap Audio off and on to enable playback.'});
     };
     if(send)pc.addTrack(v.stream.getAudioTracks()[0],v.stream);
     if(caller)negotiate(v,peer);
   }
   const msg=r.signals.find(m=>m.from===code&&m.type===(caller?'answer':'offer'));
   if(msg&&!peer.processed){peer.processed=true;negotiate(v,peer,msg)}
 }
 voiceLabels(v);
}
addEventListener('pagehide',closeComms);
