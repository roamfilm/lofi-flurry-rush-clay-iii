async function mailbox(db,key,action,data,owner){
 const rider='users:'+key,now=Date.now();
 const q=(s,...v)=>db.prepare(s).bind(...v),rows=async(s,...v)=>(await q(s,...v).all()).results;
 const error=(message,status=400)=>json({error:message},status);
 if(action==='mailFriend')return friendParcel(db,rider,data,now,q,rows,error);
 if(action==='mailNews'){
   if(!owner)return error('Only the owner can post announcements.',403);
   const {title,body,ref}=data;
   if(!data.confirm||typeof ref!=='string'||!/^[a-f0-9-]{36}$/.test(ref)||
     ![title,body].every(s=>typeof s==='string'&&s.trim()&&!/[<>]/.test(s))||title.length>64||body.length>1000)return error('Review your message.');
   const log=await rows('SELECT * FROM broadcast_log WHERE ref=?',ref);
   if(log.length)return log[0].author===rider&&title===log[0].title&&body===log[0].body?json({ok:true}):error('Message changed. Review again.');
   await db.batch([q('INSERT INTO broadcast_log VALUES(?,?,?,?,?)',ref,rider,now,title,body),
    q("INSERT INTO rider_mail(rider,sent,title,body,news) SELECT id,?,?,?,? FROM flurry WHERE id LIKE 'users:%' AND json_extract(value,'$.save.member')=1",now,title,body,ref)]);
   return json({ok:true});
 }
 const joins=' FROM rider_mail m LEFT JOIN flurry_grants g ON g.ref=m.gift AND g.rider=m.rider LEFT JOIN item_grants i ON i.ref=m.gift AND i.rider=m.rider WHERE m.rider=? AND m.removed IS NULL';
 const pending=async()=>!!(await rows('SELECT 1 FROM rider_mail WHERE rider=? AND removed IS NULL AND (opened IS NULL OR (gift IS NOT NULL AND claimed IS NULL)) LIMIT 1',rider)).length;
 const summary="SELECT m.id,m.news IN ('update-flurry-54','update-flurry-67') AS patchNotes,m.gift LIKE 'friend:%' AS surprise,m.gift LIKE 'order:%' AS purchase,m.gift LIKE 'redeem:%' AS redeemed,m.sent,m.title,m.body,m.opened,m.claimed,g.currency,g.amount,i.sku,i.pack AS item"+joins;
 if(action==='mailLogin'){
   if(!Number.isSafeInteger(data.id))return error('Unknown message.');
   // Atomically reserve the preview across devices. This does not claim or credit the gift.
   const [opened]=await rows("UPDATE rider_mail SET opened=? WHERE rider=? AND id=? AND login_notice=1 AND gift IS NOT NULL AND gift NOT LIKE 'order:%' AND opened IS NULL AND claimed IS NULL AND removed IS NULL RETURNING id",now,rider,data.id);
   const [post]=opened?await rows(summary+' AND m.id=? AND m.claimed IS NULL',rider,opened.id):[];
   return json({post:post||null});
 }
 if(action==='mailList'){
   const before=Number.isSafeInteger(data.before)?data.before:Number.MAX_SAFE_INTEGER;
   const list=await rows(summary+" AND m.id<? ORDER BY m.id DESC LIMIT 26",rider,before);
   return json({rows:list.slice(0,25),more:list.length>25,pendingMail:await pending()});
 }
 if(action==='mailReadAll'||action==='mailDeleteAll'){
   if(action==='mailDeleteAll'){
     if(data.confirm!==true)return error('Confirm deletion.');
     // Keep the original delivery receipt and all pending entitlements.
     await db.batch([q('UPDATE rider_mail SET removed=? WHERE rider=? AND removed IS NULL AND (gift IS NULL OR claimed IS NOT NULL)',now,rider)]);
   }else await db.batch([q('UPDATE rider_mail SET opened=? WHERE rider=? AND removed IS NULL AND opened IS NULL',now,rider)]);
   return json({ok:true,pendingMail:await pending()});
 }
 const id=data.id,all=action==='mailClaimAll';
 if(!all&&!Number.isSafeInteger(id))return error('Unknown message.');
 const select='SELECT m.id,m.claimed,m.gift,g.currency,g.amount,i.contents'+joins;
 const list=all?await rows(select+' AND m.claimed IS NULL AND m.gift IS NOT NULL ORDER BY m.id LIMIT 31',rider)
              :await rows(select+' AND m.id=?',rider,id);
 if(!all&&!list.length)return error('Message unavailable.',404);
 if(action==='mailRead'){
   await db.batch([q('UPDATE rider_mail SET opened=COALESCE(opened,?) WHERE id=? AND rider=?',now,id,rider)]);
   return json({ok:true,pendingMail:await pending()});
 }
 if(!all&&action!=='mailClaim')return error('Unknown action.');
 const gifts=list.slice(0,30).filter(v=>!v.claimed);
 const [account]=await rows('SELECT value,rev FROM flurry WHERE id=?',rider);
 if(!account)return error('Sign in first.',403);
 const user=JSON.parse(account.value),p=user.save;
 if(gifts.length){
   const ops=[];
   for(const m of gifts){
     if(m.contents){
       try{applyItemGift(p,m.contents)}catch{return error('Check this item with support.',409)}
       continue;
     }
     if(!m.gift||!['cash','diamonds'].includes(m.currency)||!Number.isSafeInteger(m.amount)||m.amount<=0)return error('No attached gift.');
     const prior=p[m.currency];
     if(!Number.isSafeInteger(prior)||prior<0||!Number.isSafeInteger(prior+m.amount))return error('Check this balance with support.',409);
     ops.push(q('UPDATE flurry_grants SET starting=? WHERE ref=? AND rider=?',prior,m.gift,rider));
     p[m.currency]+=m.amount;
   }
   // A stale profile or previously claimed message violates rider NOT NULL,
   // rolling back every receipt and the account update in this batch.
   const ids=gifts.map(m=>m.id);
   ops.unshift(q('UPDATE rider_mail SET rider=CASE WHEN claimed IS NULL AND removed IS NULL AND (SELECT rev FROM flurry WHERE id=?)=? THEN rider ELSE NULL END,opened=COALESCE(opened,?),claimed=? WHERE rider=? AND id IN ('+ids.map(()=>'?').join(',')+')',rider,account.rev,now,now,rider,...ids));
   ops.push(q('UPDATE flurry SET previous=value,rev=rev+1,touched=?,value=? WHERE id=? AND rev=?',now,JSON.stringify(user),rider,account.rev));
   try{await db.batch(ops)}catch{return error('Refresh your Inbox to check this claim.',409)}
 }
 return json({save:p,repeat:!gifts.length,count:gifts.length,more:list.length>30,pendingMail:await pending()});
}

// A confirmed gift, its deduction and the Inbox delivery share one D1 transaction.
// Friends never pass an amount, a price, an authenticated ID or grant contents.
async function friendParcel(db,sender,data,now,q,rows,error){
 const {to,sku,nonce}=data;
 if(data.confirm!==true||typeof nonce!=='string'||!/^[a-f0-9-]{36}$/.test(nonce)||
    typeof to!=='string'||!/^[0-9A-Z]{8,10}$/.test(to)||typeof sku!=='string'||sku.length>28||typeof data.note!=='string')
   return error('Review your gift.');
 let note='';
 try{if(data.note.trim())note=Club.filter(data.note)}catch(e){return error(e.message)}
 const ref='friend:'+nonce;
 const from=async()=> (await rows('SELECT value,rev FROM flurry WHERE id=?',sender))[0];
 const receipt=async()=> (await rows(`SELECT c.actor,c.code,c.pack,m.body FROM flurry_grants c JOIN rider_mail m ON m.gift=c.ref WHERE c.ref=?
   UNION ALL SELECT i.actor,i.code,i.sku,m.body FROM item_grants i JOIN rider_mail m ON m.gift=i.ref WHERE i.ref=?`,ref,ref))[0];
 const repeated=async r=>r.actor===sender&&r.code===to&&r.pack===sku&&r.body===note
   ?json({save:JSON.parse((await from()).value).save,repeat:true}):error('That gift reference has already been used.',409);
 const old=await receipt();if(old)return repeated(old);
 const account=await from(),u=account&&JSON.parse(account.value),p=u?.save;
 if(!p?.member||u.banned||p.code===to||!u.friends?.includes(to)||u.ignored?.includes(to))return error('Choose a current friend.',403);
 const offer=Club.giftOffer(sku,p,now);
 if(!offer||!Number.isSafeInteger(offer.price)||offer.price<=0)return error('This item is not available to gift.');
 const result=await rows("SELECT id,value,rev FROM flurry WHERE id LIKE 'users:%' AND json_extract(value,'$.save.code')=? LIMIT 2",to);
 if(result.length!==1)return error('Friend unavailable.');
 const target=result[0],v=JSON.parse(target.value),dest=v.save;
 if(target.id===sender||!dest.member||!v.friends?.includes(p.code)||v.ignored?.includes(p.code))return error('Friend unavailable.',403);
 const {field,i,coin,price,name}=offer;
 if(field&&dest[field]?.includes(i))return error('Your friend already owns this item.');
 if(!Number.isSafeInteger(p[coin])||p[coin]<price)return error('Insufficient '+(coin==='cash'?'Drops':'Diamonds')+'.');
 p[coin]-=price;
 // Recheck both account revisions and any pending copy inside the transaction.
 const ops=[q(`UPDATE flurry SET previous=value,value=?,touched=?,rev=CASE WHEN rev=? AND
   (SELECT rev FROM flurry WHERE id=?)=? AND (?=0 OR NOT EXISTS(
    SELECT 1 FROM item_grants i JOIN rider_mail m ON m.gift=i.ref WHERE i.rider=? AND i.sku=? AND m.claimed IS NULL
   )) THEN rev+1 ELSE NULL END WHERE id=?`,JSON.stringify(u),now,account.rev,target.id,target.rev,field?1:0,target.id,sku,sender)];
 if(offer.transfer)ops.push(q('INSERT INTO flurry_grants(ref,issued,actor,rider,code,alias,pack,currency,amount,starting) VALUES(?,?,?,?,?,?,?,?,?,?)',
   ref,now,sender,target.id,to,dest.alias,sku,coin,price,dest[coin]));
 else ops.push(q('INSERT INTO item_grants(ref,issued,actor,rider,code,alias,sku,pack,contents) VALUES(?,?,?,?,?,?,?,?,?)',
   ref,now,sender,target.id,to,dest.alias,sku,name,JSON.stringify([sku])));
 ops.push(q('INSERT INTO rider_mail(rider,sent,title,body,gift,login_notice) VALUES(?,?,?,?,?,1)',target.id,now,'Gift from '+p.alias,note,ref));
 try{await db.batch(ops)}catch{
   const prior=await receipt();if(prior)return repeated(prior);
   return error('Refresh before retrying. This item may already be in their Inbox.',409);
 }
 return json({save:p});
}

// Announce the release once to existing riders. A dismissed post stays dismissed.
async function releasePost(db){
 const ref='update-flurry-67',at=Date.now();
 const title='Flurry Rush v67 • Rider Cam, Cyborg Gear & More';
 const body="Race together\nMinimize the lobby to claim rewards. Play Again returns you to the same room with reserved spectators. Riders pass through each other. CPUs dodge better. Getting knocked out in Rank Race costs 2 PTS, with steeper RP losses at higher ranks.\n\nRider Cam\nEnjoy sharper racing, live spectator audio and rank-themed camera cards. Look for white rider names and yellow squad tags. See new Mystery Bubble effects and looping rank celebrations.\n\nNew looks\nMeet Volt Lynx, Solar Oni and Vanta Wasp. Try smoother moves, better-fitting scarves and boards, and glowing Christmas gear. Classic Lofi welcomes you at the start.\n\nShop & Inbox\nSwitch between USD and PHP. Watch How to Buy for GCash and crypto checkout. Enter a code under Daily Claim and collect your reward in Inbox.\n\nFriends\nInvite by username, reuse your saved photo or swap avatars anytime. Only uploads have a cooldown. Try stickers and rank-styled messages. Private rooms wear your friend's rank colors.";
 const q=(s,...v)=>db.prepare(s).bind(...v);
 if((await q('SELECT 1 FROM broadcast_log WHERE ref=?',ref).all()).results.length)return;
 await db.batch([q("INSERT OR IGNORE INTO rider_mail(rider,sent,title,body,news) SELECT id,?,?,?,? FROM flurry WHERE id LIKE 'users:%' AND json_extract(value,'$.save.member')=1 AND NOT EXISTS(SELECT 1 FROM broadcast_log WHERE ref=?)",at,title,body,ref,ref),
   q('INSERT OR IGNORE INTO broadcast_log VALUES(?,?,?,?,?)',ref,'system',at,title,body)]);
}
