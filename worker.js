// Signed-in riders only. Store images separately from the realtime race payload.
const validPhotoId = id => /^[a-f0-9-]{36}$/.test(id);
function imageBytes(uri, size) {
  if(typeof uri!=='string'||uri.length>(size?113000:1600000)||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(uri))return;
  let bytes;
  try{bytes=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0))}catch{return}
  const n=bytes.length;
  if(n<128||bytes[0]!==255||bytes[1]!==216||bytes[n-2]!==255||bytes[n-1]!==217)return;
  for(let i=2;i+8<n;){
    if(bytes[i]!==255)break;
    const marker=bytes[i+1],len=bytes[i+2]*256+bytes[i+3];
    if(len<2||i+2+len>n)break;
    if(marker===192||marker===194){
      const height=bytes[i+5]*256+bytes[i+6],width=bytes[i+7]*256+bytes[i+8];
      if(size?height===size&&width===size:height>0&&width>0&&height<=1920&&width<=1920)return bytes;
      break;
    }
    i+=2+len;
  }
}
async function riderMedia(req,env,url) {
  const ref=url.searchParams.get('ref');
  if(!req.headers.get('oai-authenticated-user-id')||!validPhotoId(ref))return new Response(null,{status:404});
  const item=await env.BUCKET.get('photos/'+ref);
  if(!item)return new Response(null,{status:404});
  return new Response(item.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private,max-age=120'}});
}
// Chat photos never use the public rider/album namespace. Resolve the conversation
// from the authenticated rider on every view, including a copied image URL.
async function chatImage(req,env,url){
  const miss=()=>new Response(null,{status:404,headers:{'Cache-Control':'private,no-store'}});
  const id=req.headers.get('oai-authenticated-user-id'),ref=url.searchParams.get('ref'),to=url.searchParams.get('to')||'';
  if(!id||!ref||!validPhotoId(ref)||!env.BUCKET)return miss();
  const q=async(sql,...args)=>(await env.DB.prepare(sql).bind(...args).all()).results[0];
  const rider=await q("SELECT json_extract(value,'$.save.code') AS code,json_extract(value,'$.save.squad') AS tag,json_extract(value,'$.friends') AS friends,json_extract(value,'$.ignored') AS ignored FROM flurry WHERE id=? AND json_extract(value,'$.save.member')=1",'users:'+await riderKey(id));
  if(!rider?.code)return miss();
  const ignored=JSON.parse(rider.ignored||'[]');
  let room='chat';
  if(to==='@squad'){
    if(!rider.tag)return miss();
    room='squads:'+rider.tag;
  }else if(to){
    if(!JSON.parse(rider.friends||'[]').includes(to)||ignored.includes(to))return miss();
    const peer=await q("SELECT json_extract(value,'$.friends') AS friends,json_extract(value,'$.ignored') AS ignored FROM flurry WHERE id GLOB 'users:*' AND json_extract(value,'$.save.code')=?",to);
    if(!peer||!JSON.parse(peer.friends||'[]').includes(rider.code)||JSON.parse(peer.ignored||'[]').includes(rider.code))return miss();
    room='direct:'+[rider.code,to].sort().join('-');
  }
  const row=await q('SELECT value FROM flurry WHERE id=?',room);
  if(!row?.value)return miss();
  const log=JSON.parse(row.value),squad=to==='@squad';
  if(squad&&!log.members.includes(rider.code))return miss();
  const messages=squad?log.messages:log;
  if(!messages?.some(m=>m.type==='share'&&m.photoRef===ref&&!ignored.includes(m.from)))return miss();
  const photo=await env.BUCKET.get('chat/'+ref);
  if(!photo)return miss();
  return new Response(photo.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private,no-store',
    'Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff'}});
}
async function discardChatPhoto(bucket,ref){
  try{await bucket.delete('chat/'+ref)}catch{console.warn('Chat attachment cleanup failed')}
}
async function ownerChatAction(env,id,key,action,input){
  if(!await isDeskOwner(env,id))return json({error:'Owner access required.'},403);
  const share={photo:'',link:''};
  if(action==='chatShare'){
    try{share.link=Club.chatURL(input.link)}catch(e){return json({error:e.message},400)}
    if(input.image){
      if(!env.BUCKET)return json({error:'Image sharing is temporarily unavailable.'},503);
      const bytes=imageBytes(input.image);
      if(!bytes)return json({error:'Choose a valid chat photo.'},400);
      share.photo=crypto.randomUUID();
      await env.BUCKET.put('chat/'+share.photo,bytes);
    }
  }
  let result;
  try{
    result=await run(env.DB,key,action,input,true,env.BUCKET,share);
    return result;
  }finally{
    if(share.photo&&!result?.ok)await discardChatPhoto(env.BUCKET,share.photo);
  }
}
async function albumAction(env,key,a,v){
  const q=(s,...b)=>env.DB.prepare(s).bind(...b);
  const row=(await q("SELECT value FROM flurry WHERE id=?",'users:'+key).all()).results[0];
  const user=row&&JSON.parse(row.value),me=user?.save;
  if(!me?.member)return json({error:'Sign in to a rider account.'},403);
  const owner=v.to,slot=v.slot;
  if(typeof owner!=='string'||!/^[A-Z0-9]{7,12}$/.test(owner))return json({error:'Invalid rider.'},400);
  if(a==='album'){
    const photos=(await q('SELECT slot,ref FROM rider_photos WHERE owner=? ORDER BY slot',owner).all()).results;
    return json({photos});
  }
  if(!Number.isInteger(slot)||slot<0||slot>2)return json({error:'Invalid photo slot.'},400);
  const previous=(await q('SELECT ref FROM rider_photos WHERE owner=? AND slot=?',owner,slot).all()).results[0]?.ref;
  if((previous||'')!==v.ref)return json({error:'Photo changed. Reopen this profile.'},409);
  if(a==='photoPut'||a==='photoDelete'){
    if(owner!==me.code)return json({error:'Only the owner can edit this album.'},403);
    const ops=[];
    if(previous){
      ops.push(q('DELETE FROM rider_photos WHERE ref=?',previous),q('DELETE FROM photo_visitors WHERE photo=?',previous),q('DELETE FROM photo_notes WHERE photo=?',previous));
    }
    let ref='';
    if(a==='photoPut'){
      const bytes=imageBytes(v.data,512);
      if(!bytes)return json({error:'Choose a different photo.'},400);
      ref=crypto.randomUUID();
      await env.BUCKET.put('photos/'+ref,bytes);
      ops.push(q('INSERT INTO rider_photos(owner,slot,ref) VALUES(?,?,?)',owner,slot,ref));
    }
    try{if(ops.length)await env.DB.batch(ops)}catch(e){if(ref)await env.BUCKET.delete('photos/'+ref);throw e}
    if(previous)await env.BUCKET.delete('photos/'+previous);
    return json({ref});
  }
  if(!previous)return json({error:'Missing photo.'},404);
  const ref=previous,ops=[];
  if(a==='photoView'&&me.code!==owner)ops.push(q('INSERT OR IGNORE INTO photo_visitors(photo,rider) VALUES(?,?)',ref,me.code));
  if(a==='photoReact'){
    if(!Number.isInteger(v.emoji)||v.emoji<0||v.emoji>5)return json({error:'Choose a Lofi reaction.'},400);
    ops.push(q('INSERT INTO photo_visitors(photo,rider,emoji) VALUES(?,?,?) ON CONFLICT(photo,rider) DO UPDATE SET emoji=CASE WHEN emoji=excluded.emoji THEN NULL ELSE excluded.emoji END',ref,me.code,v.emoji));
  }
  if(a==='photoComment'){
    let msg;
    try{msg=Club.filter(v.msg)}catch(e){return json({error:e.message},400)}
    const last=(await q('SELECT at FROM photo_notes WHERE photo=? AND rider=? ORDER BY at DESC LIMIT 1',ref,me.code).all()).results[0];
    if(last&&Date.now()-last.at<3000)return json({error:'Wait a moment before commenting again.'},429);
    ops.push(q('INSERT INTO photo_notes(photo,rider,name,body,at) VALUES(?,?,?,?,?)',ref,me.code,me.alias,msg,Date.now()));
  }
  if(a==='photoRemove'&&Number.isSafeInteger(v.note))ops.push(q('DELETE FROM photo_notes WHERE id=? AND photo=? AND (rider=? OR ?=?)',v.note,ref,me.code,owner,me.code));
  if(ops.length)await env.DB.batch(ops);
  const [votes,notes]=await Promise.all([
    q('SELECT emoji,COUNT(*) AS n,SUM(rider<>?) AS views,MAX(rider=?) AS mine FROM photo_visitors WHERE photo=? GROUP BY emoji',owner,me.code,ref).all(),
    q('SELECT id,rider,name,body FROM photo_notes WHERE photo=? ORDER BY id DESC LIMIT 40',ref).all()
  ]);
  return json({votes:votes.results,notes:notes.results.filter(x=>!user.ignored?.includes(x.rider))});
}
// One row per account, match, group and conversation. Never restore a snapshot on deploy.
const flurryBuild='__FLURRY_BUILD_ID__';
const json=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'no-store,private','x-content-type-options':'nosniff','x-flurry-build':flurryBuild}});
const fallback={digest:Core.base,sequenceNumber:356210668,timestamp:'2026-12-15T11:26:29.848Z'};
const today=()=>new Date().toISOString().slice(0,10);
async function seed(){
 try{
 const reply=await fetch('https://graphql.mainnet.sui.io/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'{checkpoint{digest sequenceNumber timestamp}}'}),signal:AbortSignal.timeout(2800)});
 const q=(await reply.json()).data?.checkpoint;
 if(/^[1-9A-HJ-NP-Za-km-z]{40,48}$/.test(q?.digest)&&Number.isSafeInteger(q.sequenceNumber))return q
 }catch{}
 return fallback
}
function scope(rows,onlyRacer){
 const db={live:{},users:{},daily:{},rooms:{},squads:{},direct:{},chat:[],reports:[]};
 for(const r of rows){
  if(!r.value)continue;
  const [kind,key]=r.id.split(':');
  // Resolve opponent saves only for results and shared rewards. Ordinary
  // race updates just need their last heartbeat and the room snapshot.
  if(onlyRacer&&kind==='users'&&key!==onlyRacer){
    if(r.seen>0)db.live[key]={at:r.seen};
    Object.defineProperty(db.users,key,{configurable:true,enumerable:true,get(){
      const user=JSON.parse(r.value);user.seen=Math.abs(r.seen);
      Object.defineProperty(db.users,key,{value:user,enumerable:true,writable:true,configurable:true});
      return user;
    }});
    continue;
  }
  const v=JSON.parse(r.value);
  if(key===undefined)db[kind]=v;else db[kind][key]=v;
  if(kind==='users'){if(r.seen>0)db.live[key]={at:r.seen};v.seen=Math.abs(r.seen)}
 }
 return db
}
// Pre-v23 enrolments did not save a signup timestamp. The flurry table inserts
// riders and race rooms in sequence, and updates rows in place on conflict.
// Room IDs retain the creation clock even after their payloads expire.
// Use these as bounds for a *display estimate*, never as account metadata.
function legacyJoinDay(row,history,now) {
 const launched=Date.parse('2026-12-18T00:00:00+08:00');
 const valid=t=>Number.isSafeInteger(t)&&t>=launched&&t<=now;
 const raceClock=id=>/^rooms:[0-9a-z]{8}/.test(id)?parseInt(id.slice(6,14),36):NaN;
 const before=raceClock(row.beforeRoom),after=raceClock(row.afterRoom);
 const bounds=[after,row.touched,Math.abs(row.seen),...(history||[]).map(h=>h.at)].filter(valid);
 if(!bounds.length)return null;
 const latest=Math.min(...bounds);
 const day=t=>new Date(t+8*3600000).toISOString().slice(0,10);
 const earliest=valid(before)?before:launched;
 return {day:day(latest),estimated:earliest>latest||day(earliest)!==day(latest)};
}
// Run independently of the game-state query, even when the database is remote.
function readIndicators(q,pid,action){
  const waiting=' FROM rider_mail WHERE rider=? AND removed IS NULL AND (opened IS NULL OR (gift IS NOT NULL AND claimed IS NULL))';
  const mailbox=action==='hello'
    ? 'SELECT MAX(CASE WHEN login_notice=1 AND opened IS NULL AND claimed IS NULL AND gift IS NOT NULL THEN id END) AS notice,COUNT(*) AS total'+waiting
    : 'SELECT NULL AS notice,EXISTS(SELECT 1'+waiting+') AS total';
  return q(`SELECT m.*, a.seq, a.event, EXISTS(SELECT 1 FROM help_staff WHERE rider=?) AS staff
    FROM (${mailbox}) m LEFT JOIN (SELECT seq,event FROM owner_access WHERE target=? ORDER BY seq DESC LIMIT 1) a ON 1=1`,pid,pid,pid).all();
}
async function run(DB,key,action,input,owner=false,bucket=null,ownerChat=null){
 if(action==='myRaces'){
   const list=(await DB.prepare("SELECT r.id,r.at,json_extract(r.data,'$.i') AS i FROM flurry_replays r JOIN flurry f ON f.id=? WHERE EXISTS(SELECT 1 FROM json_each(r.data,'$.roster') j WHERE json_extract(j.value,'$.id')=json_extract(f.value,'$.save.code') AND coalesce(json_extract(j.value,'$.bot'),0)=0) ORDER BY r.at DESC LIMIT 80").bind('users:'+key).all()).results;
   return json({list});
 }
 if(action==='races'||action==='replay'){
   if(action==='races'){
     if(!owner)return json({error:'Owner access required.'},403);
     const list=(await DB.prepare("SELECT id,at,json_extract(data,'$.i') as i FROM flurry_replays ORDER BY at DESC LIMIT 80").bind().all()).results;
     return json({list});
   }
   if(!/^[0-9a-z]{6,32}$/.test(input.id))return json({error:'Check the game ID.'},400);
   const record=(await DB.prepare('SELECT data FROM flurry_replays WHERE id=?').bind(input.id).all()).results[0];
   const profile=(await DB.prepare('SELECT value FROM flurry WHERE id=?').bind('users:'+key).all()).results[0];
   const race=record&&JSON.parse(record.data);
   const code=profile&&JSON.parse(profile.value).save?.code;
   return race&&(owner||code&&race.roster.some(a=>!a.bot&&a.id===code))?json({race}):json({error:'Replay unavailable for this rider.'},404);
 }
 const pid='users:'+key,fast=['sync','verify','results','presence','watchRace','exitRace'].includes(action);
 const day=today(),stamp='daily:'+day;
 const started=Date.now(),needsAccounts=Symbol('Reload complete rider records');
 const driven=action==='sync'&&input.playing===true&&input.protocol===2&&/^[0-9a-z]{6,32}$/.test(input.id);
 const viewing=(action==='watchRace'||action==='results')&&input.view===1&&/^[0-9a-z]{6,32}$/.test(input.id);
 let lean=driven&&!input.rescue||viewing;
 const browse=['directory','search','lobbies'].includes(action);
 let directory=action==='pulse'||browse;
 let cp;
 for(let attempt=0;attempt<9;attempt++){
  let now=Date.now();
  const q=(s,...v)=>DB.prepare(s).bind(...v);
  const statusOnly=action==='presence' && !input.id;
  const limited=statusOnly || (fast&&/^[0-9a-z]{6,32}$/.test(input.id));
  const waiting=action==='sync'&&!input.playing&&!input.inRace&&input.seatsOnly!==true&&/^[0-9a-z]{6,32}$/.test(input.id);
  // Heartbeats only display other riders' public fields and room status.
  // Exclude their histories, input tapes, simulation, chat and solo verification
  // tracks at the DB boundary. A projection must never be saved back.
  const roomStatus=`json_object('id',json_extract(value,'$.id'),'at',json_extract(value,'$.at'),
    'phase',json_extract(value,'$.phase'),'archived',json_extract(value,'$.archived'),'i',json_extract(value,'$.i'),'keys',json_extract(value,'$.keys'),
    'custom',json_extract(value,'$.custom'),'rematch',json_extract(value,'$.rematch'),
    'practice',json_extract(value,'$.practice'),'endless',json_extract(value,'$.endless'),
    'counting',json_extract(value,'$.counting'),'until',json_extract(value,'$.until'),
    ${action==='lobbies'?"'roster',json_extract(value,'$.roster'),":''}
    'watchers',json_extract(value,'$.watchers'),
    'states',(SELECT json_group_array(json_object('done',json_extract(j.value,'$.done'))) FROM json_each(f.value,'$.states') j))`;
  const publicRider=`json_object('v',json_extract(value,'$.v'),'room',json_extract(value,'$.room'),
    'save',json_extract(value,'$.save'))`;
  // Live motion only needs the room and small membership records. Never send
  // histories, mailbox data, cosmetics or referral profiles to the simulation.
  const select=browse?q(`SELECT id,CASE
      WHEN id=? THEN value
      WHEN id GLOB 'users:*' THEN ${publicRider}
      ELSE ${roomStatus} END AS value,rev,seen,touched FROM flurry AS f
      WHERE value IS NOT NULL AND (id=? OR (id GLOB 'users:*' ${action==='lobbies'?'AND seen>?':''}) OR
       (id GLOB 'rooms:*' AND touched>?))`,pid,pid,...(action==='lobbies'?[now-8000,now-16000]:[now-180000])):
    directory?q(`SELECT id,CASE
      WHEN id GLOB 'users:*' AND id<>? THEN ${publicRider}
      WHEN id GLOB 'rooms:*' THEN ${roomStatus}
      ELSE value END AS value,rev,seen,touched
     FROM flurry AS f WHERE value IS NOT NULL AND
       (id GLOB 'users:*' OR id GLOB 'squads:*' OR id IN ('chat',?) OR
       (id GLOB 'rooms:*' AND (touched>? OR id='rooms:'||(SELECT json_extract(value,'$.room') FROM flurry WHERE id=?))) OR
       (id GLOB 'direct:*' AND instr(id,(SELECT json_extract(value,'$.save.code') FROM flurry WHERE id=?))>0))`,
       pid,stamp,now-180000,pid,pid):
    lean?q(`SELECT id,value,rev,seen,touched FROM flurry WHERE id=?
     UNION ALL SELECT id,json_object('room',json_extract(value,'$.room'),'save',
       CASE WHEN id=? THEN json_object('diamonds',json_extract(value,'$.save.diamonds'),'revives',json_extract(value,'$.save.revives')) ELSE json('{}') END),
       rev,seen,touched FROM flurry WHERE value IS NOT NULL AND id IN
       (SELECT 'users:'||j.value FROM flurry f,json_each(f.value,'$.keys') j WHERE f.id=?
        UNION SELECT ?)`,
       'rooms:'+input.id,pid,'rooms:'+input.id,pid):
    waiting?q(`WITH riders AS (SELECT 'users:'||j.value AS id FROM flurry f,json_each(f.value,'$.keys') j WHERE f.id=?)
     SELECT id,CASE WHEN value IS NOT NULL AND id GLOB 'rooms:*' AND id<>? THEN ${roomStatus}
       WHEN value IS NOT NULL AND id GLOB 'users:*' AND id<>? AND id NOT IN (SELECT id FROM riders) THEN ${publicRider}
       ELSE value END AS value,rev,seen,touched,
       (id GLOB 'users:*' AND id<>? AND id NOT IN (SELECT id FROM riders)) AS readOnly
       FROM flurry AS f WHERE id IN (?,?) OR id IN(SELECT id FROM riders) OR (id LIKE 'users:%' AND seen>?) OR (id LIKE 'rooms:%' AND touched>?)
       OR (id LIKE 'squads:%' AND instr(value,(SELECT json_extract(value,'$.save.code') FROM flurry WHERE id=?))>0)`,'rooms:'+input.id,'rooms:'+input.id,pid,pid,pid,stamp,now-8000,now-180000,pid):
  limited?q(`WITH lookup AS (SELECT id,value FROM flurry WHERE id=${statusOnly?"'rooms:'||(SELECT json_extract(value,'$.room') FROM flurry WHERE id=?)":"?"}),
     riders AS (SELECT 'users:'||j.value AS id FROM lookup AS l, json_each(l.value,'$.keys') AS j UNION SELECT ?)
     SELECT id,value,rev,seen,touched FROM flurry WHERE id IN (SELECT id FROM lookup UNION SELECT id FROM riders UNION SELECT 'users:'||json_extract(value,'$.ref') FROM flurry WHERE id IN (SELECT id FROM riders) UNION SELECT ?)`,statusOnly?pid:'rooms:'+input.id,pid,stamp):
     q(`SELECT id,value,rev,seen,touched FROM flurry WHERE (id NOT LIKE 'rooms:%' OR touched>? OR id='rooms:'||(SELECT json_extract(value,'$.room') FROM flurry WHERE id=?)) AND (id NOT LIKE 'daily:%' OR id=?) AND (id NOT LIKE 'direct:%' OR id LIKE '%'||COALESCE((SELECT json_extract(value,'$.save.code') FROM flurry WHERE id=?),'!')||'%') AND (id!='reports' OR ?='report')`,now-180000,pid,stamp,pid,action);
  const [snapshot,indicators]=await Promise.all([select.all(),
    action==='pulse'||action==='hello'||action==='enroll'?readIndicators(q,pid,action):null]);
  const rows=snapshot.results,prev=new Map(rows.map(v=>[v.id,v]));
  if(driven||viewing)now=Date.now();
  const db=scope(rows,limited&&action==='sync'&&input.playing&&input.protocol===2?key:null);
  // Another tab may need real settlement, a handoff, or a missed reward.
  // Always reload the full snapshot before touching such a race.
  const myRoom=directory&&db.rooms[db.users[key]?.room];
  if(!browse&&myRoom?.phase==='run'&&!myRoom.archived){
    directory=false;attempt--;continue;
  }
  if(lean){
    const race=db.rooms[input.id],slot=race?.keys?.indexOf(key)??-1;
    if(!race||race.phase!=='run'||race.solo||
       (viewing?(action==='watchRace'?!race.watchers?.some(w=>w.key===key):slot<0||!race.rewards?.[slot])
                :slot<0||race.rewards?.[slot]||race.archived)||
       !db.users[key]||db.users[key].room!==race.id||!race.keys.every(id=>db.users[id])){
      lean=false;attempt--;continue;
    }
    // Discard this simulation and rerun against complete, fresh records if
    // a collectible, finish or elimination touches any account.
    db.raceOnly=true;
    db.requireAccounts=()=>{throw needsAccounts};
  }
  if(!db.users[key]&&action!=='enroll')return action==='hello'?json({platform:true,auth:'new'}):json({error:'Create your rider first.'},403);
  if(['hello','enroll'].includes(action)&&!prev.has(stamp)&&!cp)cp=await seed();
  if(['buy','style','buyRim'].includes(action)&&Number.isInteger(input.item)){
    const [field,prefix]={buy:['owned','kit-'],style:['styles','move-'],buyRim:['giftBorders','border-']}[action],sku=prefix+input.item;
    if(!db.users[key].save[field]?.includes(input.item)){
      const pending=await q("SELECT 1 FROM item_grants i JOIN rider_mail m ON m.gift=i.ref WHERE i.rider=? AND m.claimed IS NULL AND m.removed IS NULL AND (i.sku=? OR EXISTS (SELECT 1 FROM json_each(i.contents) WHERE value=?)) LIMIT 1",pid,sku,sku).all();
      if(pending.results.length)return json({error:'This item is already in your Inbox. Claim it there for free.'},409);
    }
  }
  const course=prev.has(stamp)?JSON.parse(prev.get(stamp).value):cp||fallback;
  let result;
  try{
   if(action==='enroll'){
     if(!db.users[key]){
       Club.request(db,key,'hello',{},now,course);
       Club.request(db,key,'register',{name:input.name,ref:input.ref,device:key},now,course,false,true)
     }
     result=Club.request(db,key,'hello',{},now,course);
   }else result=Club.request(db,key,action,input,now,course,false,false,ownerChat);
  }catch(e){
    if(lean&&e===needsAccounts){lean=false;attempt--;continue}
    return json({error:String(e.message).slice(0,142)},400)
  }
  if(action==='hello'||action==='enroll')Object.assign(result,{platform:true,auth:'ok',owner,store:'off',hasWatch:true,...await market.status(DB,now)});
  if(action==='pulse'||action==='hello'||action==='enroll'){
    result.owner=owner;
    const mail=indicators.results[0];
    result.ownerInvite=!owner&&mail.event==='invite'?mail.seq:null;
    result.ticketStaff=!!(owner||mail.staff);
    if(result.ticketStaff)result.deskAlerts=(await q(`SELECT DISTINCT t.kind FROM help_tickets t
      JOIN help_messages m ON m.id=(SELECT id FROM help_messages WHERE ticket=t.id AND role!='system' ORDER BY id DESC LIMIT 1)
      LEFT JOIN desk_seen d ON d.ticket=t.id AND d.rider=?
      WHERE t.hidden=0 AND t.closed IS NULL AND m.role='rider' AND m.id>COALESCE(d.last_id,0)`,pid).all()).results.map(v=>v.kind);
    result.pendingMail=!!mail?.total;
    if(mail?.notice)result.loginGiftId=mail.notice;
  }
  if(action==='person'){
    const who=Object.keys(db.users).find(id=>db.users[id].save.code===result.person.id);
    if(who){
      const target='users:'+who;
      const rider=db.users[who];
      if(result.person.createdAt||rider.legacyJoin?.day){
        if(!result.person.createdAt)result.person.legacyJoin=rider.legacyJoin;
        result.person.number=(await q('SELECT player_id+100000 AS number FROM rider_numbers WHERE rider=?',target).all()).results[0]?.number;
      }else{
        const [row]=(await q(`SELECT n.player_id+100000 AS number,f.seen,f.touched,
          (SELECT id FROM flurry WHERE rowid<f.rowid AND id GLOB 'rooms:*' ORDER BY rowid DESC LIMIT 1) AS beforeRoom,
          (SELECT id FROM flurry WHERE rowid>f.rowid AND id GLOB 'rooms:*' ORDER BY rowid ASC LIMIT 1) AS afterRoom
          FROM flurry f LEFT JOIN rider_numbers n ON n.rider=f.id WHERE f.id=?`,target).all()).results;
        if(row){
          result.person.number=row.number;
          // Freeze the display day separately so later logins and history pruning
          // cannot shift it. Never synthesize or overwrite save.createdAt.
          const display=legacyJoinDay(row,result.history,now);
          if(display)result.person.legacyJoin=rider.legacyJoin=display;
        }
      }
    }
  }
  const ops=[];
  for(const a of Object.values(db.archives||{}))ops.push(q('INSERT OR IGNORE INTO flurry_replays(id,at,data) VALUES(?,?,?)',a.id,a.at,JSON.stringify(a)));
  const discarded=[];
  function put(id,obj,last=0){
   const old=prev.get(id),val=obj==null?null:JSON.stringify(obj);
   if((old?.value??null)===val)return;
   // Track evicted and deleted attachments only on changed chat records. A squad
   // rename moves the existing conversation to a different key.
   if(bucket&&action!=='renameTeam'&&(id==='chat'||id.startsWith('direct:')||id.startsWith('squads:'))&&old?.value?.includes('"photoRef"')){
     const before=JSON.parse(old.value);
     for(const msg of (Array.isArray(before)?before:before.messages||[])){
       if(msg.photoRef&&validPhotoId(msg.photoRef)&&!val?.includes(msg.photoRef))discarded.push(msg.photoRef);
     }
   }
   const user=id.startsWith('users:');
   const name=user?obj.save.alias.normalize('NFKC').toLowerCase():null;
   const write=q(`INSERT INTO flurry(id,value,rev,seen,nickname,touched) VALUES(?,?,1,?,?,?)
    ON CONFLICT(id) DO UPDATE SET rev=CASE WHEN flurry.rev=? THEN flurry.rev+1 ELSE NULL END,
    previous=CASE WHEN excluded.nickname IS NOT NULL THEN flurry.value ELSE NULL END,
    value=excluded.value,nickname=excluded.nickname,touched=excluded.touched,
    seen=CASE WHEN abs(excluded.seen)>=abs(flurry.seen) THEN excluded.seen ELSE flurry.seen END`,id,val,last,name,now,old?.rev||0);
   ops.push(write)
  }
  for(const id of directory?[key]:Object.keys(db.users)){
    if(Object.getOwnPropertyDescriptor(db.users,id).get)continue;
    const user=db.users[id];
    const full='users:'+id,r=prev.get(full);
    const last=id===key?(action==='leave'?-now:now):(r?.seen||0);
    delete user.seen;
    // Projections can refresh a heartbeat only. They may never replace a save.
    if(!lean&&!r?.readOnly)put(full,user,last);
    if(id===key&&['hello','enroll'].includes(action))ops.push(q('INSERT OR IGNORE INTO rider_numbers(rider) SELECT ? WHERE NOT EXISTS(SELECT 1 FROM rider_numbers WHERE rider=?)',full,full));
    if(id===key&&r&&(action==='leave'||now-r.seen>1750))ops.push(q('UPDATE flurry SET seen=? WHERE id=? AND abs(seen)<?',last,pid,now))
  }
  for(const kind of directory?[]:['rooms','squads','direct']){
   if(waiting && kind==='rooms'){
     if(prev.has('rooms:'+input.id))put('rooms:'+input.id,db.rooms[input.id]);
     continue;
   }
   for(const [id,v] of Object.entries(db[kind]))put(kind+':'+id,v);
   if(kind!=='direct')for(const r of rows)if(r.id.startsWith(kind+':')&&r.value&&!db[kind][r.id.split(':')[1]])put(r.id,null);
  }
  if(action==='join')put('matchmaking',{id:crypto.randomUUID()});
  if(action==='report')put('reports',db.reports);
  if(action==='chat'||(ownerChat&&input.to===''))put('chat',db.chat);
  if(!prev.has(stamp)&&['hello','enroll'].includes(action))put(stamp,course);
  try{
   if(ops.length)await DB.batch(ops);
   for(const ref of discarded)await discardChatPhoto(bucket,ref);
    if(driven&&input.timing===1){
      result.readMs=Math.max(0,now-started);
      result.commitMs=Math.max(0,Date.now()-now);
    }
    return json(result)
  }catch(e){
   const msg=String(e.message)+' '+String(e.cause);
   if(msg.includes('flurry.nickname'))return json({error:'That rider name is taken.'},400);
   if(!/flurry.rev|SQLITE_BUSY|database is locked/.test(msg))throw e;
    // On a room conflict the next read usually already contains a usable
    // frame. Back off on repeated conflicts, not on the first one.
    if(!lean||attempt>0)await new Promise(resolve=>setTimeout(resolve,Math.floor(Math.random()*12)+3))
  }
 }
 return json({error:'The lobby is busy. Please try again.'},409)
}
async function riderKey(id){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('flurry-snow-v1:'+id))),b=>b.toString(16).padStart(2,'0')).join('');}
export default {async fetch(req,env,ctx){
 const url=new URL(req.url);
 // The same game bundle powers both entry points. The app keeps its path on login.
 if((url.pathname==='/android/'||url.pathname==='/android')&&['GET','HEAD'].includes(req.method)&&env.ASSETS){
   return env.ASSETS.fetch(new Request(new URL('/',url),req))
 }
 if(url.pathname==='/.well-known/assetlinks.json'&&['GET','HEAD'].includes(req.method)){
   return new Response(req.method==='HEAD'?null:JSON.stringify(androidLinks),{headers:{
    'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=300'
   }})
 }
 if(url.pathname==='/'&&url.searchParams.has('desk')){
   const requested=url.searchParams.get('desk');
   if(['credits','assistant','replays','stats','codes'].includes(requested)){
     url.searchParams.set('panel',requested);
     return ownerPage(req,env,url);
   }
 }
 if(url.pathname==='/owner/setup'||url.pathname==='/owner'||url.pathname==='/owner/'||url.pathname==='/admin'||url.pathname==='/admin/')return ownerPage(req,env,url);
 if(url.pathname==='/api/gameBuild' && req.method==='GET')return json({build:flurryBuild});
 if(url.pathname==='/api/observe'){
   try{return await market.observe(req,env.DB)}catch{return json({error:'Retry observation.'},503)}
 }
 if(url.pathname==='/FlurryRush-1.0.0.apk'&&env.ASSETS&&['GET','HEAD'].includes(req.method)){
   const asset=await env.ASSETS.fetch(req);if(!asset.ok)return asset;
   const headers=new Headers(asset.headers);headers.set('Content-Type','application/vnd.android.package-archive');headers.set('Content-Disposition','attachment; filename="FlurryRush-1.0.0.apk"');
   return new Response(asset.body,{status:asset.status,headers});
 }
 if(!url.pathname.startsWith('/api/')){
   if(req.method==='GET'&&url.pathname==='/'&&env.DB&&ctx?.waitUntil)ctx.waitUntil(releasePost(env.DB));
   return env.ASSETS?env.ASSETS.fetch(req):new Response('Game files unavailable',{status:404})
 }
 if(url.pathname==='/api/chatImage'&&req.method==='GET')return chatImage(req,env,url);
 if(url.pathname==='/api/ticketImage'&&req.method==='GET')return helpImage(req,env,url);
 if (url.pathname==='/api/picture'&&req.method==='GET')return riderMedia(req,env,url);
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid game request.'},403);
 const action=url.pathname.slice(5);
 const id=req.headers.get('oai-authenticated-user-id');
 if(!id)return action==='hello'?json({platform:true,auth:'signin'}):json({error:'Log in to play.'},401);
 if(!/^[A-Za-z]+$/.test(action)||['register','login','signin','confirm'].includes(action))return json({error:'Unknown game action.'},400);
 try{
 const raw=await req.text();if(raw.length>(action==='ticketPost'||action==='chatShare'?1650000:120000))return json({error:'Request too large.'},413);
 const input=JSON.parse(raw);
 if(!input||typeof input!=='object'||Array.isArray(input))return json({error:'Invalid request.'},400);
 if(action==='ownerDesk'||action==='ownerAsk'){
   if(!await isDeskOwner(env,id))return json({error:'Owner access required.'},403);
   return await deskData(env,action,input);
 }
 const key=await riderKey(id);
 if(action==='hello'&&ctx?.waitUntil)ctx.waitUntil(releasePost(env.DB));
 if(action==='chatShare'||action==='chatRemove')return await ownerChatAction(env,id,key,action,input);
 if(action==='ownerCodes'){
   if(!await isDeskOwner(env,id))return json({error:'Owner access required.'},403);
   return await manageCodes(env.DB,key,input);
 }
 if(action==='redeemCode')return await redeemCode(env.DB,'users:'+key,input);
 if(action==='ownerAccess')return await manageOwners(env,id,key,input);
 if(action.startsWith('mail'))return await mailbox(env.DB,key,action,input,await isDeskOwner(env,id));
 if(action.startsWith('ticket'))return await helpDesk(env,key,action,input,await isDeskOwner(env,id));
 if(action==='identity')return json({email:req.headers.get('oai-authenticated-user-email')||''});
 if(['album','photoPut','photoDelete','photoView','photoReact','photoComment','photoRemove'].includes(action))return await albumAction(env,key,action,input);
 if(action==='edit'){
   // Only an actual replacement upload writes or deletes a photo. The saved
   // reference is chosen on the server, even if the client supplies another ID.
   delete input.picRef;
   delete input.savedPicRef;
   if(input.image==='')input.picRef='';
   else if(input.image!==undefined){
     const before=(await env.DB.prepare(`SELECT json_extract(value,'$.save.picRef') AS picRef,
       json_extract(value,'$.save.savedPicRef') AS savedPicRef,
       json_extract(value,'$.save.uploadAfter') AS uploadAfter,
       json_extract(value,'$.save.portraitAfter') AS portraitAfter FROM flurry WHERE id=?`).bind('users:'+key).all()).results[0];
     if(!before)return json({error:'Rider unavailable.'},403);
     if(Club.uploadDeadline(before)>Date.now())return json({error:'Wait for the photo upload timer or choose an unlocked picture.'},429);
     const bytes=imageBytes(input.image,160);
     if(!bytes)return json({error:'Choose a different portrait.'},400);
     const previous=before.savedPicRef||before.picRef;
     input.picRef=crypto.randomUUID();
     await env.BUCKET.put('photos/'+input.picRef,bytes);
     const response=await run(env.DB,key,action,input);
     const discard=response.ok?previous:input.picRef;
     if(validPhotoId(discard))await env.BUCKET.delete('photos/'+discard);
     return response;
   }
 }
 if(['ownerRiders','ownerCredit','ownerDeliveries'].includes(action)){
   if(!await isDeskOwner(env,id))return json({error:'Owner access required.'},403);
   return await ownerGifts(env,key,action,input);
 }
 if(action==='shopstatus')return json(await market.status(env.DB,Date.now()));
 if(['openTransfer','invoice','proof','myorders'].includes(action))return await market.order(env.DB,key,action,input);
 return await run(env.DB,key,action,input,['hello','enroll','pulse','races','replay'].includes(action)&&await isDeskOwner(env,id),env.BUCKET);
 }catch(e){console.error('Storage request failed',action,e.name);return json({error:'Could not reach your saved rider. Please retry.'},503)}
}};
