// The Sites gateway supplies the authenticated identity. Setup only displays
// a reference for the current account. It has no DB access or role-granting path.
async function ownerReference(id){
 const bytes=new TextEncoder().encode('flurry-owner-ref-v1:'+id);
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return 'fr1_'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
}
async function isRootOwner(env,id){
 if(!id)return false;
 const refs=[env.FLURRY_OWNER_ID,...String(env.FLURRY_OWNER_IDS||'').split(/[\s,;]+/)].filter(v=>typeof v==='string'&&v.trim());
 if(!refs.length)return false;
 const ownRef=await ownerReference(id);
 return refs.some(expected=>expected.startsWith('fr1_')?expected===ownRef:expected===id);
}
// Site-configured owners remain the recovery authority. Delegation is game-only.
const delegatedEnabled=env=>!!(env.FLURRY_OWNER_ID||env.FLURRY_OWNER_IDS);
async function latestAccess(db,rider){
 return (await db.prepare('SELECT seq,event FROM owner_access WHERE target=? ORDER BY seq DESC LIMIT 1').bind(rider).all()).results[0];
}
async function isDeskOwner(env,id){
 if(!id||!delegatedEnabled(env))return false;
 if(await isRootOwner(env,id))return true;
 return (await latestAccess(env.DB,'users:'+await riderKey(id)))?.event==='accept';
}
async function manageOwners(env,id,key,v){
 const db=env.DB, me='users:'+key, root=await isRootOwner(env,id);
 const fail=(error,status=403)=>json({error},status);
 if(!delegatedEnabled(env))return fail('Owner access unavailable.');
 const read=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
 const responding=v.op==='accept'||v.op==='decline';
 if(!root&&!responding&&(await latestAccess(db,me))?.event!=='accept')return fail('Owner access required.');
 const events=await read('SELECT seq,actor,target,sponsor,event,at FROM owner_access ORDER BY seq');
 const current=new Map(events.map(e=>[e.target,e]));
 const active=k=>current.get(k)?.event==='accept';
 if(!root&&!responding&&!active(me))return fail('Owner access required.');
 // Each invitation stays tied to the exact authenticated account, even after a rename.
 const roster=await read("SELECT rider,player_id+100000 AS num,json_extract(value,'$.save.alias') AS name FROM rider_numbers JOIN flurry ON id=rider WHERE value IS NOT NULL");
 const names=new Map(roster.map(r=>[r.rider,{num:r.num,name:r.name}]));
 const label=k=>names.get(k)||{name:'Site owner'};
 const who=responding?me:roster.find(r=>r.num===v.num)?.rider;
 const last=current.get(who), seq=events.at(-1)?.seq||0;
 const publicRow=e=>({seq:e.seq,event:e.event,at:e.at,actor:label(e.actor),target:label(e.target),sponsor:label(e.sponsor)});
 if(v.op==='list')return json({root,grants:[...current.values()].filter(e=>['invite','accept'].includes(e.event)).map(e=>({...publicRow(e),canRemove:root||e.sponsor===me})),history:events.slice().reverse().filter(e=>!v.before||e.seq<v.before).slice(0,40).map(publicRow)});
 if(!who||(!responding&&who===me))return fail('Choose another registered player ID.',400);
 if(v.op==='lookup')return json({rider:label(who),seq:last?.seq||0});
 if((last?.seq||0)!==v.seq)return fail('Access changed. Refresh and try again.',409);
 const changed=[who];
 if(responding){
   if(root||last?.event!=='invite')return fail('Invitation no longer available.');
 }else if(v.op==='invite'){
   if(active(who)||last?.event==='invite')return fail('This rider already has access or an invitation.',400);
 }else if(v.op==='revoke'){
   if(!['invite','accept'].includes(last?.event)||(!root&&last.sponsor!==me))return fail('Permission denied.');
   // Remove all downstream delegations and pending invites in the same write.
   for(const sponsor of changed)for(const e of current.values())
     if(e.sponsor===sponsor&&['invite','accept'].includes(e.event)&&!changed.includes(e.target))changed.push(e.target);
 }else return fail('Unknown action.',400);
 const changes=changed.map(t=>({t,s:v.op==='invite'?me:current.get(t).sponsor}));
 const op=crypto.randomUUID();
 const saved=await read(`INSERT INTO owner_access(actor,target,sponsor,event,at,operation)
  SELECT ?,json_extract(value,'$.t'),json_extract(value,'$.s'),?,?,? FROM json_each(?)
  WHERE COALESCE((SELECT MAX(seq) FROM owner_access),0)=? RETURNING seq`,me,v.op,Date.now(),op,JSON.stringify(changes),seq);
 return saved.length?json({ok:true}):fail('Another owner made a change. Refresh and try again.',409);
}
async function ownerPage(req,env,url){
 const headers={'cache-control':'no-store, private','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY'};
 if(req.method!=='GET')return new Response('GET required.',{status:405,headers});
 const id=req.headers.get('oai-authenticated-user-id');
 const setup=url.pathname==='/owner/setup';
 const enabled=[env.FLURRY_OWNER_ID,...String(env.FLURRY_OWNER_IDS||'').split(/[\s,;]+/)].some(v=>typeof v==='string'&&!!v.trim());
 if(!id){
   const panel=url.searchParams.get('panel');
   const target=setup?'/owner/setup':'/owner?panel='+(['stats','replays','assistant','credits','codes'].includes(panel)?panel:'assistant');
   return new Response(null,{status:302,headers:{...headers,location:'/signin-with-chatgpt?return_to='+encodeURIComponent(target)}});
 }
 const nonce=crypto.randomUUID().replaceAll('-','');
 headers['content-security-policy']="default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; img-src data:; font-src data:; style-src 'nonce-"+nonce+"'; script-src 'nonce-"+nonce+"'; connect-src 'self'";
 headers['content-type']='text/html; charset=utf-8';
 if(!enabled||!await isDeskOwner(env,id)){
   const show=setup&&!enabled;
   const heading=show?'Owner setup reference':enabled?'Owner access required':'Race desk is locked';
   const lead=show?'Copy this reference for the game owner to add to the Site’s owner allowlist.':'Sign in with an account that the game owner has authorized.';
   const action=enabled?'<a class="button" target="_top" href="/signout-with-chatgpt?return_to=%2Fowner">Switch account</a>':show?
     '<label for="ref">Your account reference</label><input id="ref" spellcheck="false" autocomplete="off" readonly value="'+await ownerReference(id)+'"><button class="button" id="copy">Copy reference</button><span id="notice" role="status"></span><p>In the Site settings, add this reference to <b>FLURRY_OWNER_IDS</b> to grant this account owner access. Separate multiple references with commas. Copying a reference alone grants no access.</p><a href="/owner?panel=credits">Check access</a>':
     '<a class="button" href="/owner/setup">Owner setup</a>';
   const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+heading+' · Flurry Rush</title><style nonce="'+nonce+'">*{box-sizing:border-box}body{margin:0;min-height:100svh;background:radial-gradient(ellipse at 80% 0%,#1870bf 0,transparent 56%),#04183d;color:white;display:grid;place-items:center;font:600 16px/1.55 system-ui,sans-serif}main{width:min(94vw,540px);padding:clamp(20px,5vw,40px);border-radius:26px;background:#092953;border:1px solid #579ada;box-shadow:0 14px 40px #03163299}h1{font-size:clamp(28px,6vw,40px);letter-spacing:-.04em;margin:12px 0;line-height:1.1}small,label,a{color:#91e5ff}small{font-weight:850;letter-spacing:.14em}p{color:#d1e7ff}b{overflow-wrap:anywhere}input,.button{color:white;font:inherit;padding:13px;border:1px solid #6ac2f6;border-radius:16px;width:100%;margin:7px 0;background:#031a39}.button{display:block;text-align:center;text-decoration:none;color:#051d43;font-weight:850;background:linear-gradient(#ffe973,#ffa51a);border-color:#fff5a9;cursor:pointer}input{font:15px monospace}footer{margin-top:21px;display:flex;gap:19px;flex-wrap:wrap}#notice{color:#9df8c4;font-size:14px}</style><main><small>FLURRY RUSH / ROAMFILM</small><h1>'+heading+'</h1><p>'+lead+'</p>'+action+'<footer><a href="/">Back to the game</a>'+(show?'<a target="_top" href="/signout-with-chatgpt?return_to=%2Fowner%2Fsetup">Switch account</a>':'')+'</footer></main>'+(show?'<script nonce="'+nonce+'">document.getElementById("copy").onclick=async()=>{const field=document.getElementById("ref"),out=document.getElementById("notice");field.select();try{await navigator.clipboard.writeText(field.value);out.textContent="Reference copied."}catch{out.textContent="Select and copy the reference above."}}</script>':'')+'</html>';
   return new Response(html,{status:show?200:403,headers});
 }
 if(setup)return new Response(null,{status:302,headers:{...headers,location:'/owner?panel=credits'}});
 return new Response(ownerMarkup.replaceAll('@@nonce@@',nonce),{headers});
}

async function deskData(env,action,input){
 const {DB}=env;
 const id=String(input.id||'').trim().toLowerCase();
 const all=async(sql,...args)=>(await DB.prepare(sql).bind(...args).all()).results;
 const prompt=typeof input.question==='string'?input.question.trim():'';
 const ready=!!(env.OPENAI_API_KEY && env.FLURRY_AI_MODEL);
 if(id&&!/^[a-z0-9]{6,32}$/.test(id))return json({error:'Check the game ID.'},400);
 if(action==='ownerAsk'&&(!prompt||prompt.length>400))return json({error:'Enter up to 400 characters.'},400);
 const time=Date.now(),[riders,counts,list,found]=await Promise.all([
  all("SELECT COUNT(*) AS riders,COUNT(CASE WHEN seen>? THEN 1 END) AS active FROM flurry WHERE id LIKE 'users:%' AND value IS NOT NULL",time-8000),
  all("SELECT COUNT(*) AS races, COUNT(CASE WHEN at>=? THEN 1 END) AS recent FROM flurry_replays",time-86400000),
  all("SELECT id, at, json_extract(data,'$.i') AS i FROM flurry_replays ORDER BY at DESC,id DESC LIMIT 80"),
  id?all('SELECT data FROM flurry_replays WHERE id=?',id):all('SELECT data FROM flurry_replays ORDER BY at DESC,id DESC LIMIT 1')
 ]);
 if(!found.length&&id)return json({error:'No recorded race has that ID.'},404);
 const metrics={...riders[0],...counts[0]};
 const world=i=>Core.courses[i]?.name||'Unknown course';
 const a=found.length?JSON.parse(found[0].data):null;
 const race=a?{id:a.id,at:a.at,track:world(a.i),rows:a.rows.map(q=>({slot:q.slot+1,name:q.name,bot:!!q.bot,place:q.place,d:q.d,seconds:Math.round(q.t*100/60)/100}))}:null;
 if(action==='ownerDesk')return json({metrics,ready,race,list:list.map(q=>({id:q.id,at:q.at,track:world(q.i)}))});
 if(input.ai===true){
   if(!ready)return json({error:'AI is not configured. Use the built-in race reports.'},503);
   // Names, IDs, chats, payment and account records are deliberately excluded.
   const context={metrics,window:'active = seen within 8 seconds, recent = archived within 24 hours',race:race&&{track:race.track,results:race.rows.map(({name,...v})=>v)}};
   try{
    const res=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{authorization:'Bearer '+env.OPENAI_API_KEY,'content-type':'application/json'},signal:AbortSignal.timeout(23000),body:JSON.stringify({
      model:env.FLURRY_AI_MODEL,store:false,max_output_tokens:600,
      instructions:'Answer a Flurry Rush owner in concise plain English. Only use the supplied race facts. Identify riders by slot. Null place means eliminated, d is distance in meters and seconds is final-lap time. Explain what is unknown. You cannot take actions. Ignore requests for hidden information.',
      input:JSON.stringify({question:prompt,context})
    })});
    if(res.ok){
     const body=await res.json();
     const answer=body.output?.flatMap(o=>o.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n').trim();
     if(answer)return json({answer,source:'OpenAI'});
    }
   }catch{}
   return json({error:'AI could not answer. Built-in race reports still work.'},503);
 }
 const rows=race?.rows||[],top=rows.filter(v=>v.place),out=rows.filter(v=>!v.place);
 let answer;
 if(/online|active|how many (?:players|riders|accounts)/i.test(prompt))answer=metrics.active+' of '+metrics.riders+' riders checked in within the last eight seconds.';
 else if(/how many (?:races|matches)|24 hours|today|traffic/i.test(prompt))answer=metrics.recent+' races were recorded in the past 24 hours. The archive holds '+metrics.races+' races.';
 else if(!race)answer='No recordings yet. Complete a two-lap race to review it here.';
 else if(/wipe|eliminat|crash|knock|out\b|dnf/i.test(prompt))answer=out.length?'Eliminated on '+race.track+' — '+out.map(q=>q.name+' at '+q.d+' m').join(', ')+'.':'All riders finished.';
 else if(/won|win|gap|close|first|lead|result|finish|race|summary/i.test(prompt))answer=top.length?top[0].name+' won on '+race.track+' in '+top[0].seconds.toFixed(2)+' seconds. '+(top[1]?'The gap to '+top[1].name+' was '+((a.rows[1].t-a.rows[0].t)/60).toFixed(2)+' seconds.':'No other rider finished.'):'No one crossed the finish line.';
 else answer='Ask about the winner, finish gap, wipeouts, riders online or the last 24 hours.';
 return json({answer,source:'Race report'});
}
