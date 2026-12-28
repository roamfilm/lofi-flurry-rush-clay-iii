// Exercise the worker with isolated D1 rows, known roles and an in-memory bucket.
import assert from 'node:assert/strict';
process.env.FLURRY_PREVIEW='1';
const {DB,sample}=await import('./check.mjs');
const api=(await import('./dist/server/index.js')).default;
const files=new Map(),origin='https://game.test';
const env={DB,FLURRY_OWNER_ID:'captain',BUCKET:{
  put:async(k,data)=>files.set(k,{body:data}),get:async k=>files.get(k),delete:async k=>files.delete(k)
}};
const real=Date.now;
let clock=real();
Date.now=()=>clock;
const send=async(id,path,input={})=>{
  clock+=2200;
  const r=await api.fetch(new Request(origin+'/api/'+path,{method:'POST',headers:{origin,'Content-Type':'application/json','oai-authenticated-user-id':id},body:JSON.stringify(input)}),env,{});
  assert.notEqual(r.status,503,path);
  return r.json();
};
const view=(id,ref,to='')=>api.fetch(new Request(origin+'/api/chatImage?'+new URLSearchParams({ref,to}),{headers:id?{'oai-authenticated-user-id':id}:{}}),env,{});
const photo='data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,11,8,0,64,0,64,1,1,17,0,...Array(150).fill(0),255,217]).toString('base64');
const link='https://flurryrush.online/play?style=sun&speed=2';
try {
 const codes={};
 for(const id of ['captain','guest','other'])codes[id]=(await send(id,'enroll',{name:id})).save.code;
 sample();
 const {captain,guest,other}=codes;
 await send('guest','friend',{to:captain});
 await send('captain','respond',{to:guest,yes:true});
 await send('captain','createTeam',{confirm:true,tag:'ICE'});
 await send('guest','joinTeam',{tag:'ICE'});
 for(const [action,to] of [['chat',''],['direct',captain],['teamPost','@squad']]){
   assert((await send('guest',action,{to,type:'text',value:link})).error);
   assert((await send('guest',action,{to,type:'share',value:0,owner:true,link})).error);
   assert((await send('guest','chatShare',{to,image:photo,link,tag:'ICE',owner:true})).error);
 }
 for(const l of ['javascript:alert(1)','https://user:pass@example.org','http://example.org','https://127.0.0.1','https://test.local','data:text/html,Hi','https://x.com/"'])assert((await send('captain','chatShare',{to:'',link:l})).error,l);
 assert((await send('captain','chatShare',{to:'',image:'data:image/svg+xml,svg'})).error);
 assert((await send('captain','chatShare',{to:other,image:photo})).error);
 assert((await send('captain','chatShare',{to:'@squad',tag:'BAD',image:photo})).error);
 assert.equal(files.size,0);
 const rooms=[['chat','',''],['direct',guest,captain],['teamPost','@squad','@squad']];
 for(const [action,to,peer] of rooms){
   const tag='ICE';
   const asGuest=()=>send('guest',action==='chat'?'pulse':to==='@squad'?'teamMessages':'messages',{to:peer});
   const normal=(await send('guest',action,{type:'text',value:'Nice race!',to:peer})).messages.at(-1);
   const shared=await send('captain','chatShare',{to,tag,value:'See you here!',link,image:photo});
   assert(!shared.error,shared.error);
   const msg=shared.messages.at(-1);
   assert.equal(msg.type,'share');assert.equal(msg.link,link);assert.equal(msg.from,captain);
   assert.equal((await asGuest()).messages.at(-1).key,msg.key);
   assert(!JSON.stringify(shared).includes('base64'));
   assert.equal((await view('',msg.photoRef,peer)).status,404);
   assert.equal((await view('captain',msg.photoRef,to)).status,200);
   const opened=await view('guest',msg.photoRef,peer);
   assert.equal(opened.status,200);assert.equal(opened.headers.get('Content-Type'),'image/jpeg');
   assert.equal((await view('other',msg.photoRef,peer)).status,to?404:200);
   if(to)assert.equal((await view('guest',msg.photoRef)).status,404);
   const remove=(msg,confirm=true,target=to)=>send('captain','chatRemove',{to:target,tag,confirm,msg:msg.key});
   for(const item of [normal,msg])assert((await send('guest','chatRemove',{to:peer,msg:item.key,tag,confirm:true,owner:true})).error);
   assert((await remove(msg,false)).error);
   assert((await remove(msg,true,to?'':guest)).error);
   assert(!(await remove(normal)).error);
   assert(!(await remove(msg)).error);
   assert((await remove(msg)).error);
   assert(!(await asGuest()).messages.some(m=>m.key===msg.key||m.key===normal.key));
   assert.equal((await view('guest',msg.photoRef,peer)).status,404);
   assert.equal(files.size,0);
 }
 const num=(await DB.prepare("SELECT n.player_id+100000 as num FROM rider_numbers n JOIN flurry f ON f.id=n.rider WHERE f.nickname='other'").bind().all()).results[0].num;
 await send('captain','ownerAccess',{op:'invite',num,seq:0});
 const seq=(await send('other','pulse')).ownerInvite;
 assert((await send('other','chatShare',{to:'',link})).error);
 await send('other','ownerAccess',{op:'accept',seq});
 const item=(await send('other','chatShare',{to:'',link})).messages.at(-1);
 assert.equal(item.link,link);
 const access=await send('captain','ownerAccess',{op:'lookup',num});
 await send('captain','ownerAccess',{op:'revoke',num,seq:access.seq});
 assert((await send('other','chatRemove',{to:'',confirm:true,msg:item.key})).error);
 assert((await send('other','chatShare',{to:'',image:photo})).error);
 const upload=await send('captain','chatShare',{to:'',image:photo});
 assert.equal(files.size,1);
 for(let i=0;i<60;i++)await send('guest','chat',{type:'emoji',value:i%3});
 assert.equal(files.size,0);
 assert.equal((await view('captain',upload.messages.at(-1).photoRef)).status,404);
 console.log('PASS chat roles, membership, uploads, links, deletes, eviction and revocation');
}finally{Date.now=real}
