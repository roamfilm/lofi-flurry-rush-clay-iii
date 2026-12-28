// Ticket ownership is derived from the Sites identity. Only the owner can assign support staff.
async function staffMember(db,pid){
 return !!(await db.prepare("SELECT 1 FROM help_staff WHERE rider=?").bind(pid).all()).results[0];
}
async function helpImage(req,env,url){
 const id=req.headers.get('oai-authenticated-user-id'),file=url.searchParams.get('ref');
 const no=()=>new Response('Unavailable',{status:404});
 if(!id||!validPhotoId(file))return no();
 const pid='users:'+await riderKey(id);
 const row=(await env.DB.prepare('SELECT t.owner FROM help_messages m JOIN help_tickets t ON m.ticket=t.id WHERE m.image=? AND t.hidden=0').bind(file).all()).results[0];
 if(!row||!(row.owner===pid||await isDeskOwner(env,id)||await staffMember(env.DB,pid)))return no();
 const o=await env.BUCKET.get('tickets/'+file);
 return o?new Response(o.body,{headers:{'content-type':'image/jpeg','cache-control':'private, no-store','x-content-type-options':'nosniff','cross-origin-resource-policy':'same-origin'}}):no();
}
function cleanTx(token,raw){
 let tx=String(raw||'').trim();
 if(!tx)return '';
 if(tx.startsWith('https://')){
   try{const link=new URL(tx);tx=link.pathname.split('/').filter(Boolean).at(-1)||''}catch{return ''}
 }
 if(['BTC','ETH'].includes(token))tx=tx.toLowerCase();
 return market.formats[token]?.test(tx)?tx:'';
}
async function helpDesk(env,key,action,data,isOwner){
 const db=env.DB,pid='users:'+key,now=Date.now(),staff=isOwner||await staffMember(db,pid);
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const rows=async(...args)=>(await q(...args).all()).results;
 const one=async(...args)=>(await rows(...args))[0];
 const fail=(error,status=400)=>json({error},status);
 const me=await one('SELECT value FROM flurry WHERE id=?',pid);
 const save=me&&JSON.parse(me.value).save;
 if(!save?.member&&!staff)return fail('Sign in as a rider.',403);
 const kind=data.kind==='pay'?'pay':'help',all=staff&&data.staff===true;
 if(data.staff===true&&!staff)return fail('Staff access required.',403);
 if(action==='ticketRole')return json({staff,owner:isOwner});
 if(action==='ticketTeam'){
   if(!isOwner)return fail('Owner access required.',403);
   if(data.code){
     const target=await one("SELECT id,nickname,json_extract(value,'$.save.alias') AS alias FROM flurry WHERE id LIKE 'users:%' AND json_extract(value,'$.save.code')=?",String(data.code).toUpperCase());
     if(!target||target.id===pid)return fail('Enter a different, valid player code.');
     if(data.lookup)return json({alias:target.alias});
     if(data.confirm!==target.alias||typeof data.grant!=='boolean')return fail('Review the rider name.');
     await db.batch([data.grant?q('INSERT OR IGNORE INTO help_staff VALUES(?,?,?)',target.id,now,pid):q('DELETE FROM help_staff WHERE rider=?',target.id)]);
   }
   return json({team:await rows("SELECT json_extract(f.value,'$.save.alias') AS alias,json_extract(f.value,'$.save.code') AS code FROM help_staff s JOIN flurry f ON s.rider=f.id")});
 }
 if(action==='ticketList'){
   const id=Number(data.search)||0,offset=Math.max(0,Number(data.offset)|0);
   const list=await rows("SELECT t.id,t.kind,t.opened,t.updated,t.closed,t.subject,json_extract(f.value,'$.save.alias') AS alias,(SELECT role FROM help_messages WHERE ticket=t.id AND role!='system' ORDER BY id DESC LIMIT 1) AS lastRole,CASE WHEN ? THEN COALESCE((SELECT last_id FROM desk_seen WHERE ticket=t.id AND rider=?),0)<COALESCE((SELECT id FROM help_messages WHERE ticket=t.id AND role='rider' ORDER BY id DESC LIMIT 1),0) ELSE 0 END AS unseen FROM help_tickets t LEFT JOIN flurry f ON t.owner=f.id WHERE t.hidden=0 AND t.kind=? AND (? OR t.owner=?) AND (?=0 OR t.id=?) ORDER BY t.closed IS NULL DESC,t.updated DESC LIMIT 41 OFFSET ?",+all,pid,kind,+all,pid,id,id,offset);
   return json({list,staff,owner:isOwner});
 }
 let id=data.id;
 let auto=kind==='pay'?'Thank you for contacting Payments. Please send the transaction ID or explorer link. Review usually takes 5–30 minutes. Delays can take 40–120 minutes, or 8–12 hours for exceptional network issues. Once approved, claim your pack in Inbox. Please do not pay twice.':'Thanks for contacting Flurry Rush Support. A team member will reply here within 1–24 hours. Please share what happened and your device type. Never send a password or wallet key.';
 if(action==='ticketOpen'){
   let ref=null,subject=String(data.subject||'').trim().slice(0,65);
   if(kind==='pay'){
     const order=await one('SELECT * FROM flurry_orders WHERE ref=? AND owner=?',String(data.ref),pid);
     if(!order)return fail('Order unavailable.',404);
     ref=order.ref;
     if(order.token==='GCash')auto='Thank you for your GCash order. Attach a receipt screenshot or send the last 5 digits of your reference number. Hide unrelated personal details. Never send an OTP or MPIN. Our team checks the payment before delivery. Review usually takes 5–30 minutes, up to 40–120 minutes during delays or 8–12 hours in exceptional cases. Claim your approved pack in Inbox. Please do not pay twice.';
     const existing=await one('SELECT id,hidden FROM help_tickets WHERE order_ref=?',ref);
     if(existing)return existing.hidden?fail('Contact support about this order.'):json({id:existing.id});
     subject=order.token+' · '+order.credit+' '+(order.currency==='cash'?'Drops':'Diamonds')+(order.usd_cents?' · '+order.amount:'');
   }else if(!subject)return fail('Describe your issue.');
   const recent=await one('SELECT count(*) AS n FROM help_tickets WHERE owner=? AND opened>?',pid,now-3600000);
   if(recent.n>=20)return fail('Please wait before opening another ticket.');
   const msg=String(data.text||'').trim().slice(0,1300)||subject;
   id=100000000+crypto.getRandomValues(new Uint32Array(1))[0]%900000000;
   try{
     await db.batch([q('INSERT INTO help_tickets(id,owner,kind,subject,opened,updated,order_ref) VALUES(?,?,?,?,?,?,?)',id,pid,kind,subject,now,now,ref),
       q("INSERT INTO help_messages(ticket,at,actor,role,body) VALUES(?,?,?,?,?)",id,now,pid,'rider',msg),
       q("INSERT INTO help_messages(ticket,at,actor,role,body) VALUES(?,?,'auto','system',?)",id,now,auto)]);
   }catch(e){
     if(ref){
       const retry=await one('SELECT id FROM help_tickets WHERE order_ref=? AND owner=? AND hidden=0',ref,pid);
       if(retry)return json({id:retry.id});
     }
     throw e;
   }
   return json({id})
 }
 if(!Number.isSafeInteger(id))return fail('Ticket number required.');
 const t=await one("SELECT t.*,(SELECT player_id+100000 FROM rider_numbers WHERE rider=t.owner) AS number,json_extract(f.value,'$.save.alias') AS alias,json_extract(f.value,'$.save.code') AS code FROM help_tickets t LEFT JOIN flurry f ON t.owner=f.id WHERE t.id=? AND t.hidden=0",id);
 if(!t||!(t.owner===pid||all))return fail('Ticket unavailable.',404);
 const o=t.order_ref&&await one('SELECT * FROM flurry_orders WHERE owner=? AND ref=?',t.owner,t.order_ref);
 if(action==='ticketDelete'){
   if(!t.closed||data.confirm!==id||(!all&&o))return fail('Only closed tickets can be removed. Payment tickets require staff.',403);
   const files=await rows('SELECT image FROM help_messages WHERE ticket=? AND image IS NOT NULL',id);
   await db.batch([q("UPDATE help_tickets SET hidden=1,subject='' WHERE id=? AND closed IS NOT NULL",id),q('DELETE FROM help_messages WHERE ticket=? AND EXISTS (SELECT 1 FROM help_tickets WHERE id=? AND hidden=1)',id,id)]);
   for(const f of files)await env.BUCKET.delete('tickets/'+f.image);
   return json({removed:true});
 }
 if(action==='ticketClose'||action==='ticketReopen'){
   if(action==='ticketReopen'&&o?.paid)return fail('Already delivered.');
   await db.batch([q('UPDATE help_tickets SET updated=?,closed=? WHERE id=?',now,action==='ticketClose'?now:null,id)]);
   return json({ok:true})
 }
 if(action==='ticketPost'){
   if(t.closed)return fail('This ticket is closed.');
   const body=String(data.text||'').trim().slice(0,1300),peso=o?.token==='GCash'&&!all;
   const proof=String(data.tx||body).trim();
   const tx=peso?(/^\d{5}$/.test(proof)?proof:''):o&&!all?cleanTx(o.token,proof):'';
   if(data.tx&&!tx)return fail(peso?'Enter the last 5 reference digits or attach a receipt instead.':'Check your transaction link or ID.');
   if(!body&&!data.image&&!tx)return fail('Add a message or an image.');
   const prev=await one('SELECT at FROM help_messages WHERE ticket=? AND actor=? ORDER BY id DESC LIMIT 1',id,pid);
   if(prev&&now-prev.at<600)return fail('Wait a moment before sending.');
   let file=null;
   if(data.image){
     const bytes=imageBytes(data.image,0);
     if(!bytes)return fail('Choose a smaller image.');
     file=crypto.randomUUID();await env.BUCKET.put('tickets/'+file,bytes);
   }
   const ops=[q('INSERT INTO help_messages(ticket,at,actor,role,body,image,tx) VALUES((SELECT id FROM help_tickets WHERE id=? AND closed IS NULL AND hidden=0),?,?,?,?,?,?)',id,now,pid,all?'staff':'rider',body,file,tx||null),
     q('UPDATE help_tickets SET updated=? WHERE id=?',now,id)];
   const submitted=tx||(peso&&file?'receipt:'+file:'');
   if(submitted)ops.push(q('UPDATE flurry_orders SET reported=? WHERE ref=? AND paid IS NULL',submitted,o.ref));
   try{await db.batch(ops)}catch(e){if(file)await env.BUCKET.delete('tickets/'+file);throw e}
   return json({ok:true});
 }
 if(action==='ticketDeliver'){
   if(!all||!o||t.closed||t.owner===pid)return fail('Payment staff must verify another rider’s open order.',403);
   if(o.paid)return fail('This order is already delivered.');
   if(!o.reported||data.confirm!==true||data.tx!==o.reported||(data.verified!==true&&data.suffix!==o.reported.slice(-6))||data.ref!==o.ref)return fail('Verify the transaction and review the order again.');
   if(!['cash','diamonds'].includes(o.currency)||!Number.isSafeInteger(o.credit)||o.credit<=0)return fail('Invalid order.');
   // A five-digit suffix is not unique. Only a staff-verified full reference can settle an order.
   let verifiedId=o.reported;
   if(o.token==='GCash'){
     const reference=typeof data.reference==='string'?data.reference.replace(/[ -]/g,''):'';
     if(!data.verified||!/^\d{6,32}$/.test(reference)||(!o.reported.startsWith('receipt:')&&!reference.endsWith(o.reported)))
       return fail('Check the full reference in your GCash history and match the rider’s proof.');
     verifiedId=reference;
   }
   const path='$.save.'+o.currency;
   // Any conflict forces a constraint failure and rolls back the entire atomic batch.
   const lock=q(`UPDATE flurry_orders SET paid=?,detected=?,owner=CASE WHEN paid IS NULL AND reported=? AND EXISTS
    (SELECT 1 FROM help_tickets WHERE id=? AND order_ref=? AND owner=? AND closed IS NULL AND hidden=0)
    AND (?=1 OR EXISTS (SELECT 1 FROM help_staff WHERE rider=?)) AND EXISTS
    (SELECT 1 FROM flurry WHERE id=? AND json_type(value,?)='integer' AND (?=0 OR COALESCE(json_extract(value,'$.save.hasPurchased'),0)=0))
    THEN owner ELSE NULL END WHERE ref=?`,now,verifiedId,o.reported,id,o.ref,t.owner,isOwner?1:0,pid,t.owner,path,Club.packs[o.pack]?.first?1:0,o.ref);
   // Reserve the first-purchase offer now. Only mailClaim changes the currency balance.
   const purchase=q("UPDATE flurry SET previous=value,rev=rev+1,touched=?,value=json_set(value,'$.save.hasPurchased',1) WHERE id=?",now,t.owner);
   const grantRef='order:'+o.ref,qty=o.credit+' '+(o.currency==='cash'?'Drops':'Diamonds');
   const grant=q('INSERT INTO flurry_grants(ref,issued,actor,rider,code,alias,pack,currency,amount,starting) VALUES(?,?,?,?,?,?,?,?,?,(SELECT json_extract(value,?) FROM flurry WHERE id=?))',
    grantRef,now,pid,t.owner,t.code,t.alias,Club.packs[o.pack]?.name||'Store order',o.currency,o.credit,path,t.owner);
   const mail=q('INSERT INTO rider_mail(rider,sent,title,body,gift) VALUES(?,?,?,?,?)',t.owner,now,'Payment #'+id+' · '+qty,
    'Your '+o.token+' payment has been verified. Claim this pack to add it to your balance.',grantRef);
   const msg='Payment verified. We sent '+qty+' to your Inbox. Open the message for payment #'+id+' and select Claim pack.';
   try{await db.batch([lock,purchase,grant,mail,q('UPDATE help_tickets SET closed=?,updated=?,delivered_by=? WHERE id=?',now,now,pid,id),q('INSERT INTO help_messages(ticket,at,actor,role,body) VALUES(?,?,?,?,?)',id,now,pid,'system',msg)])}
   catch{return fail('Could not deliver. Check for an already used transaction, a changed order or an expired first purchase.',409)}
   return json({ok:true});
 }
 if(action!=='ticketRead')return fail('Unknown ticket request.');
 // Look up the tier once per sender within this authorized page. Actor IDs and
 // exact player stats stay on the server, even for staff replies.
 const messages=(await rows(`WITH page AS (
   SELECT id,role,body,at,image,tx,actor FROM help_messages
   WHERE ticket=? AND id<? ORDER BY id DESC LIMIT 80
 ), ranks AS (
   SELECT f.id,json_extract(f.value,'$.save.rp') AS points FROM flurry f
   WHERE f.id IN (SELECT actor FROM page WHERE role!='system') AND f.id GLOB 'users:*'
 )
 SELECT m.id,m.role,m.body,m.at,m.image,m.tx,r.points
 FROM page m LEFT JOIN ranks r ON m.actor=r.id ORDER BY m.id`,id,Number(data.before)||Number.MAX_SAFE_INTEGER))
 .map(({points,...m})=>m.role==='system'?m:{...m,tier:Club.division(points||0)});
 if(all&&!data.before&&messages.length){
   const last=messages.at(-1).id;
   await db.batch([q('INSERT INTO desk_seen(rider,ticket,last_id) VALUES(?,?,?) ON CONFLICT(rider,ticket) DO UPDATE SET last_id=excluded.last_id WHERE last_id<excluded.last_id',pid,id,last)]);
 }
 const order=all&&o?{ref:o.ref,token:o.token,amount:o.amount,cents:o.usd_cents,credit:o.credit,currency:o.currency,address:o.token==='GCash'?Club.gcash.number:watchWallets[o.token],pack:Club.packs[o.pack]?.name,tx:o.reported,opened:o.opened,expires:o.expires,paid:!!o.paid,self:pid===t.owner}:null;
 return json({ticket:{id,gcash:o?.token==='GCash',number:t.number,alias:t.alias,code:t.code,opened:t.opened,closed:t.closed,kind:t.kind,subject:t.subject,updated:t.updated},order,messages});
}
