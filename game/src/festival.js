// The open profile owns its tabs, history and any pending requests.
const festivalActions=new Set('events snowClaim tokenAsk tokenBuy festiveMove chestAsk chestBuy chestAgain chestArt seasonBook edit portraitEdit face savedFace framepick pickShowcase pinBadge save snow albumSlot deleteAsk deletePhoto reactPhoto commentPhoto removeNote socialPane statScope'.split(' '));
icons.events='<rect x="3" y="5" width="18" height="16" rx="3" fill="#ed4054"/><path d="M3 10h18M8 3v4m8-4v4"/><path fill="#ffdf58" d="M12 10l2 3 4 1-3 3v4l-3-2-4 2 1-4-3-3 4-1Z"/>';
const winterPortraits=festivalArt.heads;
Object.assign(renders,festivalArt.result);
const pictureURL=ref=>/^[a-f0-9-]{36}$/.test(ref)?'/api/picture?ref='+ref:'';
function savedPhoto(){
  return onSite?pictureURL(profile.savedPicRef||profile.picRef):read('photo'+profile.code,read('photo'+key,''));
}
function ownPhoto(){
  return onSite?pictureURL(profile.picRef):profile.localBuiltIn?'':savedPhoto();
}
function seasonName(cycle){const n=Math.max(0,cycle||0);return 'S'.repeat(1+Math.floor(n/100))+(n%100+1)}
const winPercent=(w,n)=>n?(100*w/n).toFixed(1)+'%':'—';
const tabsRow=(options,chosen)=>'<div class="fTabs">'+options.map(([name,label])=>btn(name,label,name===chosen?'hot':'')).join('')+'</div>';
function metric(title,value){return '<div class="metric"><strong>'+value+'</strong><small>'+title+'</small></div>'}
function cardArt(id){return '<img alt="'+gear[id][0]+'" src="'+(festivalArt.riders[id]||renders[id])+'">'}
function seasonNav(all){
  return tabsRow([['ladder','Current season'],['seasonBook','All seasons']],all?'seasonBook':'ladder');
}
function calendarDay(at){
  if(!Number.isFinite(at)||at<=0)return '';
  return new Date(at).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Manila'});
}
function seasonRider(s,id){
  // Older cards stored just the favorite outfit and no board, scarf or pose.
  const look=s.look?.kit?.[2]===id?s.look:profile;
  const kit=[look.kit[0],look.kit[1],id];
  return movingRider(kit,look.moves||profile.moves,look.hideScarf).replace('<canvas ','<canvas data-phase="'+((s.cycle||0)%13*.38)+'" ');
}
async function seasonBook(){
  const r=await api('season');accept(r);
  const cards=[r.current,...(r.save.memories||[])].map((s,i)=>{
    const played=gear[s.character]?.[1]===2;
    const id=played?s.character:profile.kit[2],tier=Club.division(s.rp),ink=Club.divisions[tier][2];
    return '<section class="postcard seasonCard rankBand band'+tier+'" style="--rankInk:'+ink+'"><span class="cardHead"><b>'+seasonName(s.cycle)+'</b><span>'+(i?'Final rank':seasonRemaining(r.day))+'</span></span>'+
      '<div class="cardStage">'+rankSparkles(tier)+seasonRider(s,id)+'</div><div class="cardInk">'+
      '<small>'+(played?'Most used · '+gear[id][0]:'No races yet · '+gear[id][0])+'</small>'+rankLine(s.rp,rankScoreLabel(s.rp))+
      '<small>Peak '+Club.ladder(s.peak).title+' · '+fmt(s.points)+' pts</small><div class="trio">'+metric('Races',s.runs)+metric('Win rate',winPercent(s.wins,s.runs))+metric('MVP',s.mvp)+'</div></div></section>';
  }).join('');
  box('ladder','Season records',seasonNav(true)+'<div class="sweep storyDeck memories">'+cards+'</div>');
}
function rankLine(rp=0,label){
  const n=Club.division(rp);
  return '<div class="rankLine rankBand band'+n+'" style="--rankInk:'+Club.divisions[n][2]+'">'+crest(n)+'<span><small>'+label+'</small><b>'+Club.ladder(rp).title+(label===rankScoreLabel(rp)?'':summitLabel(rp))+'</b></span></div>';
}
function matchRankTitle(rp){
  return Club.ladder(rp).title + (rp>=Club.summit?' '+fmt(Club.stars(rp))+' ★':'');
}
function matchPortrait(row){
  const portrait=framed(row);
  if(row.bot||!Number.isFinite(row.rp))return portrait;
  const label='Match rank · '+matchRankTitle(row.rp);
  return '<span class="matchFace">'+portrait+'<span class="matchCrest" role="img" aria-label="'+label+'" title="'+label+'">'+crest(Club.division(row.rp))+'</span></span>';
}
function matchRankLine(row){
  const {rankBefore:from,rankAfter:to}=row;
  const settled=Number.isFinite(from)&&Number.isFinite(to);
  const rp=settled?to:row.rp;
  if(row.bot||!Number.isFinite(rp))return '';
  const delta=row.soloCredit??(to-from), changed=settled&&Club.ladder(from).title!==Club.ladder(to).title;
  const status=delta>0?'gain':delta<0?'loss':'even';
  const move=delta>0?'Promoted':'Demoted';
  const previous=changed?'<span class="rankFrom">'+move+' from '+matchRankTitle(from)+'</span>':'';
  let points='';
  if(rp>=Club.summit){
    const stars=Club.stars(rp),starDelta=settled&&from>=Club.summit?stars-Club.stars(from):0;
    if(starDelta)points='<span class="rankChange">'+(starDelta>0?'+':'−')+fmt(Math.abs(starDelta))+' ★</span>';
  }else if(settled||row.soloCredit)points='<span class="rankChange">'+(delta>0?'+':'')+delta+' RP</span>';
  return '<span class="matchRank '+status+'">'+previous+'<span class="rankNow">'+crest(Club.division(rp))+
    '<span>'+matchRankTitle(rp)+'</span>'+points+'</span></span>';
}
function historyCards(v){
  const cards=v.history.slice(0,20).map((game,i)=>{
    const row=game.rows.find(x=>x.id===v.person.id);
    if(!row)return '';
    const title=game.endless?'Endless':C[game.i].name;
    const place=game.endless?fmt(row.d)+' m':row.status==='Out'?'OUT':row.place?'#'+row.place:row.status;
    const medal=game.endless?'':performanceMedal(row,game.rows.indexOf(row));
    const raceMode=game.practice?'CPU':game.endless?'Endless':game.custom?'Custom':game.soloRank?'Solo Rank':game.ranked?'Ranked':'Race';
    return btn('detail-'+i,'<span class="cardScene" style="background-image:url('+scenePhotos[game.i||0]+')"></span>'+
    '<span class="cardHead"><span class="matchPlace"><b>'+place+'</b>'+medal+'</span><span>'+raceMode+'</span></span>'+
    '<span class="cardStage">'+movingRider(row.kit,row.moves,row.hideScarf)+'</span><span class="cardInk">'+matchRankLine(row)+
    '<b>'+gear[row.kit[2]][0]+'</b><strong>'+title+'</strong><small>'+fmt(row.d)+' m · '+dateOf(game.at)+'</small><small>View results</small></span>',
    'postcard raceCard '+(row.status==='Out'?'didOut ':'')+(Core.rare(row.kit[2])?'rareCard':'')).replace('<button ','<button style="--itemTint:'+gear[row.kit[2]][3]+'" ');
  }).join('');
  return '<h3>Race history · '+v.history.length+' / 20</h3><div class="sweep storyDeck">'+(cards||'<p>Finish a race to collect your first card.</p>')+'</div>';
}
function characterRecord(id,row,most){
  const [name,,,primary,,,accent]=gear[id];
  const swatch=primary.toLowerCase()==='#ffffff'?'#448ed3':primary;
  const theme=Core.cyber(id)?['bolt','sun','wing'][id-112]:rarity(id)==='Christmas'?'snow':'ice';
  const mark={
    bolt:'M66 1 23 54h24L33 99l52-63H60Z',
    sun:'M50 0 58 29 85 15 71 42 100 50 71 58 85 85 58 71 50 100 42 71 15 85 29 58 0 50 29 42 15 15 42 29Z',
    wing:'M8 8 48 30V77L14 42ZM92 8 52 30V77L86 42ZM24 60 50 84 76 60 50 100Z',
    snow:'M45 0h10v40l35-20 5 9-35 21 35 21-5 9-35-20v40H45V60L10 80l-5-9 35-21L5 29l5-9 35 20Z',
    ice:'M0 86 39 21l14 22 10-14 37 57H77L63 58 52 72 39 51 20 86Z'
  }[theme];
  const rate=Math.max(0,Math.min(100,100*(row.wins||0)/row.matches));
  return '<section class="riderRecord" style="--base:'+swatch+';--accent:'+(accent||'#cdeaff')+'">'+
    '<div class="recordVisual" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="'+mark+'"/></svg>'+thumb(id)+'</div>'+
    '<div class="recordDetails"><div class="recordLabel">'+rarity(id)+(most?'<em>Most played</em>':'')+'</div>'+
    '<strong>'+name+'</strong>'+
    '<div class="recordFigures"><span><b>'+fmt(row.matches)+'</b> Races</span><span><b>'+fmt(row.wins||0)+'</b> Wins</span>'+
    '<span><b>'+winPercent(row.wins||0,row.matches)+'</b> Win rate</span></div>'+
    '<div class="recordMeter" aria-hidden="true"><i style="width:'+rate.toFixed(2)+'%"></i></div></div></section>';
}
function profileStats(p,all){
  const s=(all?p.career:p.seasonStats)||{},characters=(all?p.characterStats:s.characters)||{};
  const records=Object.entries(characters).filter(([id,r])=>gear[id]?.[1]===2&&r?.matches>0)
    .sort((a,b)=>b[1].matches-a[1].matches||b[1].wins-a[1].wins||a[0]-b[0]);
  const list=records.map(([id,row],i)=>characterRecord(+id,row,i===0)).join('');
  return tabsRow([['statScope-now',seasonName(p.cycle)+' · Current season'],['statScope-all','All seasons']],all?'statScope-all':'statScope-now')+
    '<div class="recordLayout"><section class="raceTotals"><div class="recordTitle"><h3>Race stats</h3><small>'+
    (all?'All seasons':seasonRemaining(serverDay))+'</small></div><div class="metrics">'+metric('Total races',fmt(s.runs||0))+
    metric('Win rate',winPercent(s.wins||0,s.runs))+metric('MVP',fmt((all?s.mpWins:s.mvp)||0))+'</div>'+
    (all?'<dl><dt>Podiums</dt><dd>'+fmt(s.podiums||0)+'</dd><dt>Best Endless</dt><dd>'+fmt(p.bestM||0)+' m</dd><dt>Race distance</dt><dd>'+fmt(s.distance||0)+' m</dd></dl>':'')+
    '<p>Every finish counts as a win. MVP goes to first place with at least two human riders. YOU VS CPU and Endless are excluded.</p></section>'+
    '<section class="riderRecords"><div class="recordTitle"><h3>Characters</h3><small>'+fmt(records.length)+' used</small></div>'+
    '<div class="recordList">'+(list||'<p class="recordEmpty">Race with a character to see their stats here.</p>')+'</div></section></div>';
}
let openTicket=0;
async function openRider(code,tab='main'){
  const own=code===profile.code,ticket=++openTicket,origin=modal;
  const [v,media]=await Promise.all([api('person',{to:code}),onSite?api('album',{to:code}).catch(()=>null):{photos:[]}]);
  if(ticket!==openTicket||origin!==modal||mode!=='home')return;
  v.own=own;v.photos=media?.photos||[];v.mediaAvailable=!!media&&onSite;
  v.slot=v.photos[0]?.slot??0; v.socialPane='friends';
  const choices=[['main','Profile'],['album','Album'],['history','History'],['statistics','Statistics'],['social','Social']];
  if(own)choices.push(['replay','Replay']);
  const nav=choices.map(([k,label])=>btn('profiletab-'+k,label,'riderSection')).join('');
  box(own?'profile':'person',own?'My profile':'Rider profile','<div class="profileShell"><nav class="riderTabs">'+nav+'</nav><section id="profileTabContent"></section>'+(own?btn('profiletab-settings',icon('gear')+'Settings','riderSection accountOption'):'')+'</div>',code);
  $('content')._rider=viewer=v;
  await renderProfileTab(tab);
}
function albumSquares(v){
  return [0,1,2].map(i=>{
    const a=v.photos.find(x=>x.slot===i);
    return '<button class="littlePhoto '+(v.slot===i&&v.tab==='album'?'chosen':'')+'" data-a="albumSlot-'+i+'" aria-label="Photo '+(i+1)+'">'+(a?'<img alt="Album photo '+(i+1)+'" src="'+pictureURL(a.ref)+'">':'<b>+</b>')+'</button>';
  }).join('');
}
function profileDate(v){
  const p=v.person,legacy=p.legacyJoin;
  const exact=calendarDay(p.createdAt);
  const old=legacy?.day?calendarDay(Date.parse(legacy.day+'T00:00:00+08:00')):'';
  const fallback=(v.history||[]).reduce((min,h)=>h.at>0?Math.min(min,h.at):min,Infinity);
  const label=exact||old||calendarDay(fallback);
  if(!label)return '';
  const approx=!exact&&(!old||legacy.estimated);
  return '<small class="joined" aria-label="'+(approx?'Estimated join date, ':'Joined ')+label+'">'+label+'</small>';
}
function mainRider(v){
  const p=v.person,own=v.own;
  const like='<button data-a="snow" class="snowLike '+(p.liked?'liked':'')+'" title="Snow like" aria-label="Snow like · '+fmt(p.snow||0)+'" aria-pressed="'+!!p.liked+'">❄ '+fmt(p.snow||0)+'</button>';
  return '<div class="riderMain"><section><div class="identityBar">'+(own?ownFace():framed(p))+'<div><h3>'+riderName(p)+'</h3><div class="identityLevel"><small>Level '+p.level+'</small>'+(p.number?btn('copyNumber-'+p.number,'#'+p.number,'riderNumber'):'')+'</div>'+profileDate(v)+'<span class="bioLine">'+safeText(p.bio||'')+'</span></div></div>'+
    '<div class="riderActions">'+(own?btn('edit','Customize profile','minor '+(hasNewStyle()?'dot':''))+viewClub(p)+'<span class="snowLike">❄ '+fmt(p.snow||0)+'</span>':relation(p)+viewClub(p)+like)+'</div>'+
    '<div class="rankPair">'+rankLine(p.rp,'Current rank')+rankLine(Math.max(p.rp,p.bestRp||0),'Highest rank')+'</div>'+
    '<div><h3>Showcase</h3>'+showcaseStrip(p)+pinRow(p,own)+'</div>'+favoriteRider(p)+(own?'':profileRelationExtras(p))+
    '</section><aside><div class="modelCove"><div id="profileCanvasHost"></div><b>'+gear[p.kit[2]][0]+'</b></div><div class="threePhotos">'+albumSquares(v)+'</div></aside></div>';
}
async function renderProfileTab(tab){
  const v=viewer,node=$('profileTabContent');
  if(!v||!node||!['profile','person'].includes(modal)||(!v.own&&tab==='settings'))return;
  if(tab==='replay'&&v.own)return raceArchive();
  profileTab=v.tab=tab;
  const revision=v.rev=(v.rev||0)+1;
  const active=()=>viewer===v&&v.rev===revision&&node.isConnected;
  for(const b of document.querySelectorAll('.riderSection')){
    b.classList.toggle('hot',b.dataset.a==='profiletab-'+tab);
    if(b.classList.contains('accountOption'))b.hidden=tab==='settings';
  }
  $('content').scrollTop=0;
  const p=v.person;
  node.innerHTML='<p>Loading…</p>';
  if(tab==='main'){node.innerHTML=mainRider(v);drawProfile(p);return}
  if(tab==='history'){node.innerHTML=historyCards(v);return}
  if(tab==='statistics'){node.innerHTML=profileStats(p,v.all);return}
  if(tab==='social'){
    const r=await api('socialList',{to:p.id});
    if(!active())return;
    node.innerHTML=tabsRow(Object.keys(r).map(k=>['socialPane-'+k,k[0].toUpperCase()+k.slice(1)+' · '+r[k].length]),'socialPane-'+v.socialPane)+
    '<div class="statRows">'+(r[v.socialPane].map(a=>btn('person-'+a.id,framed(a)+'<span>'+riderName(a)+'<small>'+ (a.online?'Online':'Offline')+'</small></span>'+icon('chev'),'socialRow')).join('')||'<p>No riders here yet.</p>')+'</div>';
    return;
  }
  if(tab==='settings'&&v.own){
    const identity=onSite?await api('identity'):{};
    if(!active())return;
    node.innerHTML='<div class="settingsCard"><h3>Player information</h3><small>Username</small><b>'+safeText(profile.alias)+'</b><small>Player code</small><b>'+safeText(profile.code)+'</b><h3>Connected accounts</h3><span>'+(onSite?'ChatGPT · '+safeText(identity.email||'Email unavailable'):'Local account')+'</span>'+
    buttons(btn('logout','Sign out','minor'))+'</div>';
    return;
  }
  if(tab==='album')await albumPane(v,node,active);
}
async function squareJPEG(file,size){
  if(!file||file.size>10000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP under 10 MB.');
  const img=await createImageBitmap(file),c=document.createElement('canvas'),w=Math.min(img.width,img.height);
  c.width=c.height=size;
  c.getContext('2d').drawImage(img,(img.width-w)/2,(img.height-w)/2,w,w,0,0,size,size);
  img.close();
  for(const quality of [.9,.79,.64,.48,.32]){
    const jpeg=c.toDataURL('image/jpeg',quality);
    if(jpeg.length<113000)return jpeg;
  }
  throw Error('Please choose a smaller image.');
}
function photoArgs(v){
  return {to:v.person.id,slot:v.slot,ref:v.photos.find(x=>x.slot===v.slot)?.ref||''};
}
async function albumPane(v,node,active){
  if(!v.mediaAvailable){node.innerHTML='<p>Open the online game to load photos.</p>';return}
  const payload=photoArgs(v),ref=payload.ref;
  const data=ref?await api('photoView',payload):null;
  if(!active())return;
  const views=data?.votes.reduce((n,x)=>n+x.views,0)||0;
  const reactions=['Love','Laugh','Wow','Cool','Cheer','Snow'].map((name,i)=>{
    const vote=data?.votes.find(x=>x.emoji===i);
    return '<button class="reaction '+(vote?.mine?'hot':'')+'" aria-label="'+name+'" title="'+name+'" data-a="reactPhoto-'+i+'">'+sticker(i)+' '+(vote?.n||0)+'</button>';
  }).join('');
  const notes=data?.notes.map(n=>'<div class="photoNote">'+btn('person-'+n.rider,safeText(n.name),'noteName')+'<span>'+safeText(n.body)+'</span>'+((v.own||n.rider===profile.code)?btn('removeNote-'+n.id,'Remove','noteRemove'):'')+'</div>').join('');
  node.innerHTML='<div class="albumGrid"><div><div class="photoStage">'+(ref?'<img alt="Selected photo" src="'+pictureURL(ref)+'">':v.own?'<label for="albumFile">+<small>Add a square photo</small></label>':'Empty slot')+'</div>'+
    '<div class="photoColumn">'+albumSquares(v)+'</div></div><section><h3>Photo '+(v.slot+1)+' / 3</h3>'+
    (ref?'<small>'+views+' unique viewer'+(views===1?'':'s')+'</small>':'')+
    (v.own?'<div class="riderActions"><label class="minor photoLabel" for="albumFile">'+(ref?'Replace':'Upload')+'</label><input id="albumFile" hidden type="file" accept="image/jpeg,image/webp,image/png">'+(ref?btn('deleteAsk','Delete','minor light'):'')+'</div><small>Visible to other riders. Cropped to a square.</small>':'')+
    (ref?'<div class="reactionBar">'+reactions+'</div><div class="noteList">'+(notes||'<small>No comments yet.</small>')+'</div><div class="noteEntry"><input aria-label="Comment" id="photoComment" placeholder="Leave a comment" maxlength="100">'+btn('commentPhoto','Post','minor')+'</div>':'')+'</section></div>';
  const input=$('albumFile');
  if(input)input.onchange=async()=>{
    if(!input.files[0]||busy)return;
    busy=true;
    try{
      const data=await squareJPEG(input.files[0],512);
      if(!active())return;
      const result=await api('photoPut',{...payload,data});
      v.photos=v.photos.filter(x=>x.slot!==v.slot);
      v.photos.push({slot:v.slot,ref:result.ref});
      if(active())await renderProfileTab('album');
    }catch(e){notify(e.message)}finally{busy=false}
  };
  if($('photoComment'))$('photoComment').onkeydown=e=>{if(e.key==='Enter')action('commentPhoto')};
}
let shelfNew=[],shelfGear=[],editAlias='',chosenBorder=0,photoChanged=false,editingPortrait=false,draftUpload='';
function previewFace(){
  const art=framed({avatar,border:chosenBorder,photo});
  html('sample',art);
  for(const b of document.querySelectorAll('.dressShelf button[data-a]'))b.classList.toggle('chosen',
    b.dataset.a==='framepick-'+chosenBorder || b.dataset.a===(photo?'savedFace':'face-'+avatar) || (b.dataset.a?.startsWith('pickShowcase-') && showcaseDraft.includes(+b.dataset.a.split('-')[1])));
  for(const b of document.querySelectorAll('.editPhoto .portrait[data-a]'))
    b.setAttribute('aria-pressed',String(b.classList.contains('chosen')));
  txt('featuredCount',showcaseDraft.length+' / 3');
}
function shelfTier(id,tag){
  const tier=tag||(gear[id]?rarity(id):'');
  if(!['Rare','Epic','Legendary','Mythic','Christmas','Spin','Voltage','Inferno','Eclipse'].includes(tier))return '';
  return '<span class="shelfTier '+tier+'">'+tier+'</span>';
}
// Share one clock across all screens, also when restoring an older modal.
function changeTimer(kind){
  return '<small class="changeClock" role="timer" data-change="'+kind+'"></small>';
}
function refreshChangeTimers(){
  const nodes=document.querySelectorAll('#content [data-change]');
  if(!nodes.length)return;
  const now=nowTime();
  for(const el of nodes){
    const kind=el.dataset.change;
    const squad=teamData?.group;
    const due=kind==='card'?profile.renameAfter:kind==='upload'?Club.uploadDeadline(profile,onSite?undefined:!!savedPhoto()):
      squad?.tag===profile.squad&&squad?.renameAfter?Math.max(network.squadRenameAfter||0,squad.renameAfter):network.squadRenameAfter;
    const left=Math.max(0,Math.ceil(((due||0)-now)/1000));
    const pad=n=>String(n).padStart(2,'0');
    const clock=pad(Math.floor(left/3600))+'h '+pad(Math.floor(left%3600/60))+'m '+pad(left%60)+'s';
    const label=kind==='card'?'Username':'Squad name';
    const value=kind==='upload'?(left?'Next upload in '+clock:'One upload every 24 hours'):
      label+' · '+(left?clock:'48h cooldown');
    if(el.textContent!==value)el.textContent=value;
    el.classList.toggle('waiting',!!left);
    const selector=kind==='upload'?'.uploadRow :is(button,input)':
      kind==='card'?'[data-a="rename"]':'[data-a="squadName"],[data-a="squadReview"]';
    for(const field of document.querySelectorAll('#content '+selector)){
      if(left&&!field.disabled){field.disabled=true;field.dataset.timeLocked='1'}
      if(!left&&field.dataset.timeLocked){field.disabled=false;delete field.dataset.timeLocked}
    }
    const input=kind==='card'?$('editAlias')||$('newAlias'):kind==='squad'?$('newTag'):null;
    if(input)input.readOnly=!!left;
  }
}
setInterval(()=>{if(modal&&!document.hidden&&mode!=='run')refreshChangeTimers()},1000);
function customize(start=false){
  if(start){
    editAlias=profile.alias;shelfNew=Club.fresh(profile);shelfGear=newKit();
    avatar=profile.avatar;photo=ownPhoto();draftUpload='';chosenBorder=profile.border||0;
    pinDraft=(profile.badgePins||[]).slice();showcaseDraft=(profile.showcase||[]).slice();photoChanged=false;editingPortrait=false;
  }
  const borderList=Club.borders.map(([name,lv,match],border)=>{
    const owned=Club.hasBorder(profile,border);
    const ring=framed({avatar:match??avatar,border}).replace(/<i class="face"[^>]*><\/i>/,'');
    return {owned,card:btn(owned?'framepick-'+border:'lockedStyle',collectionLock(!owned)+ring+shelfTier(match,(border===Club.festiveFrame||border===10)?'Christmas':border===9?'Spin':null)+shelfName(name,!owned&&borderSource(border,lv,match)),'frameOpt '+(shelfNew.includes(border)?'newStyle':''))};
  }).sort((a,b)=>Number(b.owned)-Number(a.owned)).map(b=>b.card).join('');
  const gearRows=[2,0,1].map(k=>{
    const owned=id=>profile.owned.includes(id);
    const items=gear.map((g,id)=>id).filter(id=>gear[id][1]===k).sort((a,b)=>Number(owned(b))-Number(owned(a)));
    return '<h3>'+parts[k]+'</h3><div class="sweep dressShelf">'+items.map(id=>
      btn(owned(id)?'pickShowcase-'+id:'lockedStyle',collectionLock(!owned(id))+thumb(id)+shelfTier(id)+
        shelfName(gear[id][0],!owned(id)&&unlockSource(id)),'itemSelect')).join('')+'</div>';
  }).join('');
  box('edit','Customize profile','<div class="customHead"><span id="sample"></span><div><input id="editAlias" aria-label="Username" maxlength="16" placeholder="Username"><input id="bioDraft" aria-label="Bio, up to 40 characters" placeholder="Add a bio · 40 characters" maxlength="40"></div>'+btn('portraitEdit',editingPortrait?'Done':'Edit','minor light')+'</div>'+
    '<div class="renameLine"><small>1 Name Card · '+profile.cards+' owned</small>'+changeTimer('card')+''+(!profile.cards?btn('special','Get a Name Card','minor light'):'')+'</div><div class="editPhoto">'+
    (editingPortrait?'<div class="uploadRow"><button type="button" class="minor" id="uploadPhoto">Upload photo</button><input type="file" id="file" hidden accept="image/png,image/jpeg,image/webp">'+changeTimer('upload')+'</div>':'')+
    '<h3>Profile pictures</h3><div class="dressShelf sweep">'+portraitGallery()+'</div></div>'+
    '<h3>Profile borders</h3><div class="dressShelf sweep">'+borderList+'</div><div class="pickTitle">Showcase <b id="featuredCount"></b></div><small>Choose up to three items to display.</small>'+pinPicker()+gearRows+btn('save','Save profile','main saveRider'));
  if(start)bioDraft=profile.bio||'';$('bioDraft').value=bioDraft;
  $('editAlias').value=editAlias;
  $('editAlias').oninput=e=>editAlias=e.target.value;
  for(const el of document.querySelectorAll('.dressShelf button[data-a]')){
    const [type,id]=el.dataset.a.split('-');
    if(['face','pickShowcase'].includes(type)&&shelfGear.includes(+id))el.classList.add('newStyle');
    if(el.classList.contains('newStyle')){
      const row=el.parentElement;
      row.previousElementSibling?.classList.add('shelfAlert');
      if(!row.dataset.new&&!row.querySelector('.myPortrait')){row.dataset.new='1';row.scrollLeft=Math.max(0,el.offsetLeft-row.offsetLeft-14)}
      el.onclick=()=>{el.classList.remove('newStyle');if(!row.querySelector('.newStyle'))row.previousElementSibling?.classList.remove('shelfAlert')}
    }
  }
  $('bioDraft').oninput=e=>bioDraft=e.target.value;
  for(const el of document.querySelectorAll('[data-a^="pickShowcase-"],[data-a^="face-"]')){
    const idx=Number(el.dataset.a.split('-')[1]);el.classList.add('gearTint');el.style.setProperty('--itemTint',gear[idx][3]);
  }
  previewFace();
  if($('uploadPhoto'))$('uploadPhoto').onclick=()=>$('file')?.click();
  if($('file'))$('file').onchange=async e=>{
    const file=e.target.files[0];if(!file||busy||e.target.disabled)return;
    e.target.value='';
    busy=true;
    try{
      const result=await squareJPEG(file,160);
      if(modal!=='edit')return;
      // Preview a single replacement. Saving a built-in avatar discards the draft.
      draftUpload=photo=result;photoChanged=true;
      const row=$('content').querySelector('.editPhoto .dressShelf');
      row.querySelector('.myPortrait')?.remove();
      row.insertAdjacentHTML('afterbegin',uploadTile(result));
      row.scrollLeft=0;
      previewFace();
    }catch(e){notify(e.message)}finally{busy=false}
  };
}
function invites(){
  const count=profile.invites||0,pending=profile.invitePending||0,used=count+pending;
  box('invites','Invite friends','<div class="refHero">'+sticker(4)+'<span><small>YOU BOTH GET</small><b>'+drop(350)+' Drops + '+gems(2)+' Diamonds</b></span></div>'+
    '<p>Your username is your invite code. Share it or send your link before your friend signs up. They get their gift right away, and you can claim yours here anytime.</p>'+
    (used<50?'<div class="codeCopy"><input id="code" aria-label="Your username and invite code" readonly dir="auto">'+btn('copy','Copy code')+'</div>'+(connected?btn('link','Copy invite link','main'):''):'<b>All 50 invitations used</b>')+
    '<div class="refProgress"><div class="trio">'+metric('Signed up',used+' / 50')+metric('Claimed',count)+metric('Ready',pending)+'</div><div class="meter"><i style="width:'+(used*2)+'%"></i></div></div>'+
    (pending?btn('claimInvites','Claim '+fmt(350*pending)+' Drops + '+fmt(2*pending)+' Diamonds','main dot'):'<small>Rewards collected · '+fmt(350*count)+' Drops and '+fmt(2*count)+' Diamonds</small>'));
  if(used<50)$('code').value=profile.alias;
}
function snowWaiting(){
  return claimReady("boxes")||Club.winterTasks.some(([key,count],i)=>profile.stats[key]>=count&&!profile.reward.includes('snow'+i));
}
function eventNav(tab){
  const pending=tasks().some(([k,t,n])=>profile.stats[k]>=n&&!profile.reward.includes(k));
  const ping=ready=>ready?' <i class="claimPip"></i>':'';
  return '<nav class="eventRail" aria-label="Events">'+tabsRow([...(winterOpen()?[['events','Christmas boxes'+ping(snowWaiting())]]:[]),['missions','Missions'+(pending?' <i class="claimPip"></i>':'')],...(winterOpen()?[['winter','Christmas Trail'+ping(winterReady()||claimReady('trail'))]]:[])],tab)+'</nav>';
}
function xmasBox(i){
  return '<span class="present shade'+(i%4)+'"><i></i><b>?</b></span>';
}
function oddsNote(){
  const {chance,riders,items}=Club.chestOdds(profile);
  const gear=chance===100||!items.length?0:32;
  return 'Next box · '+chance+'% rider · '+gear+'% gear, move or border · '+(100-chance-gear)+'% supplies. Collectibles never repeat.'+(riders.length?' Guaranteed rider within '+Math.max(1,10-(profile.frostMiss||0))+' spins.':'');
}
function eventsPage(){
  if(!winterOpen())return mission();
  const {remaining}=Club.chestOdds(profile);
  let row=(id)=>btn('chestArt-'+id,thumb(id)+eventOwnership(profile.owned.includes(id))+'<small>'+gear[id][0]+'</small>','eventArt');
  let cast=[97,98,99].map((id,i)=>{
    const frame=Club.borders.findIndex(b=>b[2]===id);
    return '<section class="castCard tone'+i+'">'+collectionLock(!profile.owned.includes(id),'Locked · Christmas boxes')+'<span class="ribbonX">Rare · Christmas</span>'+'<div class="castMember">'+movingRider([id+3,id+6,id],profile.moves,false,true)+'</div>'+'<b>'+gear[id][0]+'</b><div>'+row(id+3)+btn('chestArt-'+id,eventOwnership(Club.portraitOwned(profile,id)&&Club.hasBorder(profile,frame))+framed({avatar:id,border:frame})+'<small>Portrait + frame</small>','eventArt')+row(id+6)+'</div></section>'
  }).join('');
  const extra=btn('frameInfo','<i class="rim mintRing"></i>'+eventOwnership(profile.peppermint)+'<small>Peppermint Aurora</small>','eventArt')+Club.holidayPool.slice(9).map(row).join('')+Club.moveDefs.filter(m=>m.winter).map(m=>btn('festiveMove-'+m.id,styleMark(m)+eventOwnership(profile.styles.includes(m.id))+'<small>'+m.name+'</small>','eventArt')).join('');
  const rail=Array.from({length:12},(_,i)=>xmasBox(i)).join('');
  box('events','Events',eventNav('events')+'<div class="frost"><div class="festTitle"><h3>Midnight Express</h3><span>❄ '+fmt(profile.snowTokens||0)+' Tokens · '+gems(profile.diamonds)+'</span></div><div class="cast">'+cast+'</div>'+
     '<div class="boxRail"><div>'+rail+rail+'</div></div><div class="chestBtns">'+
     btn('chestAsk-1','1 spin · ❄ 1','main')+btn('chestAsk-10','10 spins · ❄ 10','main ten')+'</div></div>'+dailyCard('boxes')+tokenTasks()+
     '<small class="odds">'+oddsNote()+' Each rider includes a portrait and frame. Gear is drawn separately.</small><div class="moreGear sweep">'+extra+'</div>'+
     '<small>Christmas collection · '+(21-remaining.length)+' / 21</small>'+(profile.frostLast?btn('chestAgain','View last rewards','minor light'):'')+supplyOdds());
}
let pendingChest=null, rewardLine=[];
function chestAsk(n){
  pendingChest={count:n,turn:profile.frostTurn||0};
  const {riders,items}=Club.chestOdds(profile);
  box('spend','Christmas boxes','<div class="checkoutBox">'+xmasBox(0)+'<h3>'+n+' spin'+(n===1?'':'s')+' · ❄ '+n+'</h3></div><p>'+oddsNote()+'</p><small>Each unowned prize in its group is equally likely. '+riders.length+' riders and '+items.length+' items, moves or borders remain. Odds update after each box.</small>'+supplyOdds()+
    (profile.snowTokens>=n?'<p>Remaining balance · ❄ '+(profile.snowTokens-n)+'</p>'+btn('chestBuy','Spend '+n+' Snow Token'+(n===1?'':'s'),'main'):'<p>Earn Snow Tokens from daily tasks or exchange Diamonds in Events.</p>')+btn('backHome','Cancel','minor light'));
}
function chestShow(prizes,animate=true){
  rewardLine=prizes.filter(id=>id<100);
  const rev=$('reveal');
  rev.className='winterShow '+(prefs.reduce||!animate?'quiet':'');
  rev.innerHTML='<div class="aurora"></div><div class="openingBox">'+xmasBox(0)+'</div><div class="unwrapped"><h2>Christmas haul</h2><div class="newGear '+(prizes.length===1?'single':'')+'">'+prizes.map((id,j)=>'<div style="--n:'+j+'"><small>'+(id<100?'RARE · CHRISTMAS':'CHRISTMAS')+'</small>'+winterReward(id)+'</div>').join('')+'</div>'+btn('gotit','Continue','main')+'</div>';
  show('reveal',true);
  ding();
  if(!prefs.reduce&&animate){
    for(let i=0;i<8;i++)tone(390*Math.pow(2,i/8),.18,'sine',.04,.075*i);
    tone(1040,.42,'triangle',.04,.76);
    for(let i=0;i<(prefs.low?12:38);i++){
      const flake=document.createElement('i');
      flake.className='winterFlake';flake.textContent=i%2?'❄':'✦';
      const a=i*2.4;
      flake.style.cssText='--x:'+Math.cos(a)*(30+i%17)+'vw;--y:'+Math.sin(a)*(25+i%25)+'vh';
      rev.append(flake);
    }
  }
}
function nextReward(){
  if(!rewardLine.length)return false;
  const id=rewardLine.shift();
  takeCharacterGift(gear[id][0],id,'RARE · CHRISTMAS','Matching portrait and frame unlocked');
  return true;
}
async function festivalAction(k,i){
  const n=+i,v=viewer;
  switch(k){
    case 'events':return eventsPage();
    case 'festiveMove':return showBag(3+Club.moveDefs[n].group,true,n);
    case 'snowClaim':busy=true;accept(await api('snowClaim',{index:n}));eventsPage();return takeGift('1 Snow Token','❄','Task complete');
    case 'tokenAsk':{
      const cost=n===1?25:200;
      tokenDeal={count:n,turn:profile.snowBuy||0};
      return box('snowStore','Snow Tokens','<div class="checkoutBox">'+xmasBox(1)+'<h3>❄ '+n+' · '+gems(cost)+'</h3></div><p>Use only for Christmas boxes in December. Leftover tokens carry over. Buying tokens does not open a box.</p><p>Balance · '+gems(profile.diamonds)+'</p>'+(profile.diamonds>=cost?btn('tokenBuy','Confirm · '+gems(cost),'main'):'<p>Earn more Diamonds or complete free tasks.</p>')+btn('backHome','Cancel','minor light'));
    }
    case 'tokenBuy':{
      if(!tokenDeal||modal!=='snowStore')return;
      busy=true;const deal=tokenDeal;accept(await api('snowBuy',deal));tokenDeal=null;
      if(modalHistory.at(-1)?.id==='events')modalHistory.pop();modal='';eventsPage();takeGift('❄ '+deal.count+' Snow Tokens','❄','Exchange complete');return;
    }
    case 'chestArt':return shop(n);
    case 'chestAsk':return chestAsk(n);
    case 'chestAgain':return chestShow(profile.frostLast,false);
    case 'chestBuy':{
      if(!pendingChest||modal!=='spend')return;
      busy=true;
      const result=await api('chests',pendingChest);
      pendingChest=null;accept(result);
      if(modalHistory.at(-1)?.id==='events')modalHistory.pop();
      modal='';eventsPage();chestShow(result.prizes);return;
    }
    case 'seasonBook':return seasonBook();
    case 'edit':{
      customize(true);
      if(hasNewStyle()){
        busy=true;accept(await api('seenShelf'));
        for(const page of modalHistory)if(page.id==='profile')for(const node of page.nodes)node.querySelector?.('[data-a=edit]')?.classList.remove('dot');
      }
      return;
    }
    case 'portraitEdit':editingPortrait=!editingPortrait;return customize();
    case 'savedFace':photo=draftUpload||savedPhoto();photoChanged=true;return previewFace();
    case 'face':avatar=n;photo='';photoChanged=true;return previewFace();
    case 'framepick':chosenBorder=n;return previewFace();
    case 'pinBadge':{
      const id='pin'+i;
      if(pinDraft.includes(id))pinDraft=pinDraft.filter(s=>s!==id);
      else if(pinDraft.length>=3)return notify('Choose up to three badges.');
      else pinDraft.push(id);
      const panel=$('pinSelect');
      panel.querySelector('.pickTitle b').textContent=pinDraft.length+' / 3';
      for(const el of panel.querySelectorAll('.pinPick')){
        const chosen=pinDraft.includes('pin'+el.dataset.a.split('-')[1]);
        el.classList.toggle('chosen',chosen);el.setAttribute('aria-pressed',String(chosen));
      }
      return;
    }
    case 'pickShowcase':
      if(showcaseDraft.includes(n))showcaseDraft=showcaseDraft.filter(x=>x!==n);
      else if(showcaseDraft.length>=3)return notify('Choose up to three items.');
      else showcaseDraft.push(n);
      return previewFace();
    case 'save':{
      busy=true;
      const name=editAlias.trim();
      if(name!==profile.alias){
        Club.checkAlias(name);
        if(!profile.cards)return notify('You need a Name Card from Shop → Special.');
        if(i!=='confirm')return box('renameAsk','Change username','<p>Use one Name Card to change <b>'+safeText(profile.alias)+'</b> to <b>'+safeText(name)+'</b> and save your profile?</p>'+buttons(btn('backHome','Cancel','minor light'),btn('save-confirm','Use one card','main')));
        goBack();
      }
      const data={avatar,bio:bioDraft,showcase:showcaseDraft,badgePins:pinDraft,name,useCard:i==='confirm'};
      if(chosenBorder!==profile.border||Club.hasBorder(profile,chosenBorder))data.border=chosenBorder;
      const uploading=photoChanged&&!!photo&&photo===draftUpload;
      if(photoChanged&&!uploading)data.useSavedPhoto=!!photo;
      if(onSite){
        if(uploading)data.image=draftUpload;
      }else{
        data.hadPhoto=!!savedPhoto();
        data.uploadPhoto=uploading;
      }
      accept(await api('edit',data));
      if(uploading&&!onSite)write('photo'+profile.code,draftUpload);
      draftUpload='';
      if(modalHistory.at(-1)?.id==='profile')modalHistory.pop();
      modal='';await account();notify('Profile saved');return;
    }
    case 'snow':
      busy=true;await api(k,{to:v.person.id});return openRider(v.person.id);
    case 'socialPane':v.socialPane=i;return renderProfileTab('social');
    case 'statScope':v.all=i==='all';return renderProfileTab('statistics');
    case 'albumSlot':v.slot=n;return renderProfileTab('album');
    case 'deleteAsk':return box('removePhoto','Delete photo?', '<p>This removes the photo, comments and reactions.</p>'+buttons(btn('backHome','Cancel','minor light'),btn('deletePhoto','Delete','minor')));
    case 'deletePhoto':
      busy=true;await api('photoDelete',photoArgs(v));v.photos=v.photos.filter(x=>x.slot!==v.slot);goBack();return renderProfileTab('album');
    case 'reactPhoto':case 'commentPhoto':case 'removeNote':
      busy=true;
      await api(({reactPhoto:'photoReact',commentPhoto:'photoComment',removeNote:'photoRemove'})[k],{...photoArgs(v),emoji:n,note:n,msg:$('photoComment')?.value});
      if(v===viewer&&v.tab==='album'&&modal!=='detail')return renderProfileTab('album');
  }
}
