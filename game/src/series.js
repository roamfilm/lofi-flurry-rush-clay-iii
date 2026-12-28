// Match presentation uses the same start clock as simulation. No extra network barrier.
let lineupDelay=0,pendingOwner=0,ownerNotified=0,seenRecap='',ownerRows=[],targetGrant=null;
const seriesActions=new Set('seasonRead ownersView ownerFind ownerRevoke ownerConfirm ownerReply privateRoom privateCreate privateJoin hostStart addCpu removeCpu copyRoom squadFind squadPick squadSend squadRole squadName squadReview squadChange yesTeam noTeam'.split(' '));
function seasonRemaining(day){
 const end=Date.parse(Club.nextReset(day||currentDay(),60));
 return '<span data-season-end="'+end+'">'+daysLeft(end)+'</span>';
}
function daysLeft(end){
 const hours=Math.max(0,Math.floor((end-nowTime())/3600000));
 return Math.floor(hours/24)+'d '+hours%24+'h'+(!hours?' '+Math.max(0,Math.ceil((end-nowTime())/60000))+'m':'')+' left';
}
setInterval(()=>{
 for(const label of document.querySelectorAll('[data-season-end]'))label.textContent=daysLeft(+label.dataset.seasonEnd);
},30000);
function showRecap(){
 if(!loaded||!profile?.member||mode!=='home'||modal||busy||!$('reveal').hidden)return;
 const m=profile.seasonNotice;
 if(m&&seenRecap!==profile.code+m.cycle){
   seenRecap=profile.code+m.cycle;
   box('recap',seasonName(m.cycle)+' highlights',
    '<div class="recapArt" style="--map:url('+scenePhotos[1]+')">'+(m.character==null?crest(Club.division(m.rp)):cardArt(m.character))+
    '<div><small>'+(m.character==null?'Final rank':gear[m.character][0]+' · Most used')+'</small><h2>'+Club.ladder(m.rp).title+summitLabel(m.rp)+'</h2><b>'+fmt(m.points)+' pts · Peak '+Club.ladder(m.peak).title+summitLabel(m.peak)+'</b></div></div>'+
    '<div class="trio">'+metric('Races',m.runs)+metric('Win rate',winPercent(m.wins,m.runs))+metric('MVP',m.mvp)+'</div>'+
    rankLine(m.restart,seasonName(profile.cycle)+' · Starting rank')+
    buttons(btn('seasonRead-all','All seasons','minor light'),btn('seasonRead','Continue','main')));
 }else if(pendingOwner&&!reviewOwner&&ownerNotified!==pendingOwner){
   ownerNotified=pendingOwner;
   box('ownerInvite','Owner invitation','<p>You have been invited to manage Flurry Rush. Owners can view private support and payment tickets, send items and currency, publish announcements and invite other owners.</p><p>All access changes are recorded under your player ID.</p>'+buttons(btn('ownerReply-decline','Reject','minor light'),btn('ownerReply-accept','Accept','main')));
 }
}
const ownerLabel=o=>safeText(o.name)+(o.num?' #'+o.num:'');
async function ownersView(before){
 const v=await api('ownerAccess',{op:'list',before});
 ownerRows=v.grants;
 const line=e=>'<div class="accessRow"><div><b>'+ownerLabel(e.target)+'</b><small>'+(e.event==='accept'?'Owner':'Pending')+' · Invited by '+ownerLabel(e.sponsor)+'</small></div>'+
 (e.canRemove?btn('ownerRevoke-'+e.seq,e.event==='accept'?'Revoke':'Cancel invite','minor light'):'')+'</div>';
 box('owners','Game owners','<div class="vaLead">'+icon('riders')+'<div><strong>'+ (v.root?'Site owner':'Delegated owner')+'</strong><small>Only game access is shared.</small></div></div>'+
 '<div class="caseSearch"><input id="ownerNum" inputmode="numeric" placeholder="Player ID · #100001" maxlength="14" aria-label="Player ID">'+btn('ownerFind','Find rider')+'</div>'+
 '<h3>Delegated access</h3>'+(v.grants.map(line).join('')||'<small>No delegated owners or pending invitations.</small>')+
 '<h3>Access history</h3>'+v.history.map(e=>'<div class="accessRow"><div><b>'+ownerLabel(e.actor)+' · '+({invite:'Invited',accept:'Accepted',revoke:'Revoked',decline:'Declined'}[e.event])+'</b><small>'+ownerLabel(e.target)+' · '+new Date(e.at).toLocaleString()+' · #'+e.seq+'</small></div></div>').join('')+
 buttons(v.history.length===40?btn('ownersView-'+v.history.at(-1).seq,'Older changes'):'',btn('ownersView','Latest','minor light')));
}
function privateLobby(r){
 return '<div class="roomBar"><span><small>ROOM ID</small><b>'+safeText(r.lobbyId||r.id)+'</b></span>'+btn('copyRoom','Copy ID','minor light')+
 '</div>'+(r.host?'<small class="sub">'+(autoPasscode?.id===r.id?'Passcode <b>'+autoPasscode.pin+'</b> · ':'')+'Share privately. Invited riders skip the code.</small>':'');
}
function setupLineup(r){
 $('lineup')?.remove();
 if(ready<1)return;
 lineupDelay=ready;
 const n=document.createElement('section');n.id='lineup';
 n.style.setProperty('--course','url('+scenePhotos[r.i]+')');
 n.innerHTML='<header><small>'+(r.endless?'ENDLESS':r.custom?'CUSTOM RACE':r.practice?'YOU VS CPU':r.rematch?'REMATCH':'RANK RACE')+'</small><b>'+safeText(C[r.i].name)+'</b></header><div class="lineCards">'+r.roster.map((p,j)=>{
   const id=p.kit[2],skin=rarity(id),label=gear[id][0];
   const cut=skin==='Christmas'?'❄':skin==='Spin'?'✦':'◆';
   return '<div class="lineCard '+(j===r.slot?'isMe':'')+itemSurface(id)+'" style="--tint:'+gear[id][3]+';--n:'+j+'">'+
   '<div class="lineLabel">'+(p.bot?'<span>CPU</span>':'')+(skin&&skin!=='Starter'?'<b data-rarity="'+skin+'"><i aria-hidden="true">'+cut+'</i>'+skin+'</b>':'')+'</div>'+
   (r.endless?'':cardArt(id))+movingRider(p.kit,p.moves,p.hideScarf)+'<footer><strong style="--size:'+Math.min(10.2,132/label.length)+'cqw">'+label+'</strong><span>'+riderName(p)+'</span><small>0%</small></footer></div>';
 }).join('')+'</div><div class="loadRail"><i></i></div><b id="lineState"></b>';
 // Stagger the card animation reproducibly for all clients in the room.
 // The server's start time stays independent of the visual progress.
 const rand=Core.random(r.seed+'|lineup');
 const cards=Array.from(n.querySelectorAll('footer small'));
 n.cardLoads=cards.map((_,i)=>{
   const index=i+Math.floor(rand()*(cards.length-i));
   [cards[i],cards[index]]=[cards[index],cards[i]];
   const lane=i/Math.max(1,cards.length-1);
   return {label:cards[i],start:lane*.09,finish:cards.length===1?1:.78+lane*.22,percent:0};
 });
 $('playSurface').append(n);
}
function displayLineup(left){
 const n=$('lineup');if(!n)return;
 // Paint the illustrated cards first, before uploading models to the GPU.
 if(left>.4&&(game.endless||lineupDelay-left>.15))carouselFrame(performance.now(),n);
 const elapsed=(lineupDelay-left)/Math.max(.5,lineupDelay-.52);
 let total=0;
 for(const card of n.cardLoads){
   const t=Core.clamp((elapsed-card.start)/(card.finish-card.start),0,1);
   const percent=elapsed>=1?100:Math.floor(100*t);
   if(percent>card.percent){
     card.percent=percent;
     card.label.textContent=percent+'%';
   }
   total+=card.percent;
 }
 const amount=Math.floor(total/n.cardLoads.length);
 if(+n.dataset.progress!==amount){
  n.dataset.progress=amount;
  n.querySelector('.loadRail i').style.transform='scaleX('+amount/100+')';
 }
 txt('lineState',amount===100?'Ready!':game.endless?'Starting in '+Math.ceil(left):'Preparing the race…');
 n.classList.toggle('soon',game.endless&&left<=5);
 if(left<=0){n.remove();return}
 if(left<.45)n.classList.add('leaving');
}
async function seriesAction(k,i){
 switch(k){
  case 'seasonRead':{
   const cycle=profile.seasonNotice?.cycle;
   if(cycle!=null)accept(await api('seasonSeen',{cycle}));
   dismiss();if(i==='all')return seasonBook();return;
  }
  case 'ownerReply':{
    if(modal!=='ownerInvite'||!pendingOwner||pendingOwner!==ownerNotified)return;
    busy=true;await api('ownerAccess',{op:i,seq:ownerNotified});pendingOwner=null;busy=false;dismiss();await pulse();
    return notify(i==='accept'?'Owner access granted · Settings → Game owners':'Invitation declined');
  }
  case 'ownersView':if(!reviewOwner)throw Error('Owner only.');return ownersView(+i||0);
  case 'ownerFind':case 'ownerRevoke':{
   const grant=k==='ownerFind'?await api('ownerAccess',{op:'lookup',num:Number($('ownerNum').value.trim().replace(/^#/,''))}):ownerRows.find(e=>e.seq===+i);
   if(!grant)return;
   const inviting=k==='ownerFind',rider=grant.rider||grant.target;
   targetGrant={num:rider.num,seq:grant.seq,op:inviting?'invite':'revoke'};
   return box('ownerConfirm',inviting?'Invite game owner?':'Remove access?','<h3>'+ownerLabel(rider)+'</h3><p>'+
    (inviting?'Once accepted, this rider can send currency, view private tickets, manage staff, post announcements and invite owners. Only invite a trusted person.':'This will also revoke access and invitations delegated through this account. The player keeps their game account and inventory.')+
    '</p>'+buttons(btn('backHome','Cancel','minor light'),btn('ownerConfirm',inviting?'Send invitation':'Confirm removal','main')));
  }
  case 'ownerConfirm':
    if(!targetGrant||modal!=='ownerConfirm')return;
    busy=true;await api('ownerAccess',targetGrant);targetGrant=null;modalHistory=[];modal='';return ownersView();
  case 'privateRoom':
   if(mode==='finish')home();
   return box('privateRoom','Custom Race','<div class="privateBanner"><b>Private lobby</b><small>1–5 players · No bots, XP or ranked rewards</small></div>'+
    '<label>Passcode for creating or joining<input type="password" inputmode="numeric" maxlength="4" id="roomPin" autocomplete="off" placeholder="4 digits"></label>'+
    btn('privateCreate','Create room','main')+'<h3>Join an existing room</h3><label>Room ID<input id="roomCode" maxlength="32" placeholder="Paste the host’s room ID"></label>'+
    '<small>Use the host’s four-digit passcode above. If you received an invitation, simply accept it.</small>'+btn('privateJoin','Join room'));
  case 'privateCreate':case 'privateJoin':{
    const pin=$('roomPin').value,createCustom=k==='privateCreate',id=$('roomCode').value.trim().toLowerCase();
    if(!/^\d{4}$/.test(pin))throw Error('Enter exactly four digits.');
    if(!createCustom&&!id)throw Error('Enter a room ID.');
    return play(false,createCustom?null:id,null,false,null,{pin,createCustom,privateJoin:!createCustom});
  }
  case 'hostStart':case 'addCpu':case 'removeCpu':return lobbyAction(k,i);
  case 'copyRoom':await navigator.clipboard.writeText(room.lobbyId||room.id);return notify('Room ID copied');
  case 'yesTeam':case 'noTeam':return accept(await api(k==='yesTeam'?'joinTeam':'teamReject',{tag:i}));
  case 'squadRole':accept(await api('teamRole',{to:i,admin:!teamData.group.admins.includes(i)}));return squads();
  case 'squadFind':return box('squadFind','Invite a rider','<div class="caseSearch"><input id="mateName" maxlength="16" placeholder="Rider name">'+btn('squadPick','Search')+'</div><div id="mateRows"></div>');
  case 'squadPick':{
   const {rows}=await api('search',{q:$('mateName').value});
   html('mateRows',rows.filter(p=>!p.squad).map(p=>'<div class="rider">'+framed(p)+'<div>'+riderName(p)+'</div>'+btn('squadSend-'+p.id,'Invite')+'</div>').join('')||'<small>No available riders. Search for another name.</small>');
   return refreshInviteButtons();
  }
  case 'squadSend':accept(await api('teamInvite',{to:i}));return notify('Squad invitation sent');
  case 'squadName':return box('squadName','Rename squad','<label>New squad tag<input id="newTag" maxlength="4" placeholder="2–4 letters"></label><small>'+fmt(profile.squadCards||0)+' Squad Rename Cards</small>'+changeTimer('squad')+(profile.squadCards?btn('squadReview','Review'):btn('special','Shop · '+gems(569))));
  case 'squadReview':{
   const tag=$('newTag').value.toUpperCase().trim();
   if(!/^[A-Z]{2,4}$/.test(tag))throw Error('Use 2–4 letters.');
   return box('squadReview',profile.squad+' → '+tag,'<p>This uses one Squad Rename Card and changes the tag for every member. The next rename will be available in 48 hours.</p>'+buttons(btn('backHome','Cancel'),btn('squadChange-'+tag,'Confirm rename','main')));
  }
  case 'squadChange':busy=true;accept(await api('renameTeam',{old:profile.squad,tag:i,confirm:true}));modal='';modalHistory=[];return squads();
 }
}
