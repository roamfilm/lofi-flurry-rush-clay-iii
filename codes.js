// The item list is the same one used by the owner gift desk. Only consumables
// and balances have quantities. A permanent unlock goes into inventory once.
const countedRewards = new Set(['cash','diamonds','cards','revives','snowTokens','squadCards']);
const codeCatalog = [
 {sku:'cash',name:'Drops',group:'Currency'},
 {sku:'diamonds',name:'Diamonds',group:'Currency'},
 ...ownerCatalog
].map(({sku,name,group})=>({sku,name,group,counted:countedRewards.has(sku)}));
const codeRewards = new Map(codeCatalog.map(r=>[r.sku,r]));
function normalizePromo(value){
 if(typeof value!=='string')return '';
 const text=value.normalize('NFKC').trim();
 return text.length<=64 && !/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(text)?text:'';
}
function buildParcel(lines){
 if(!Array.isArray(lines)||!lines.length||lines.length>codeCatalog.length)return;
 const seen=new Set(), names=[], contents=[];
 for(const line of lines){
   const {sku,amount}=line||{},item=codeRewards.get(sku);
   if(!item||seen.has(sku)||!Number.isSafeInteger(amount)||amount<1||(!item.counted&&amount!==1))return;
   seen.add(sku);
   if(sku==='collection'){
     if(lines.some(l=>l?.sku!=='collection'&&!['cash','diamonds'].includes(l?.sku)))return;
     contents.push(...giftItems.slice(1).map(r=>r.sku));
   }else if(itemBySku.get(sku)?.parts)contents.push(...itemBySku.get(sku).parts);
   else contents.push(item.counted?[sku,amount]:sku);
   names.push(item.group==='Currency'?amount.toLocaleString('en-US')+' '+item.name:
    item.counted?item.name+' × '+amount.toLocaleString('en-US'):item.name+' · '+item.group);
 }
 return {sku:lines.length===1?lines[0].sku:'bundle',reward:names.join(' + '),contents:JSON.stringify(contents)};
}
async function manageCodes(db,actor,v){
 const q=(s,...args)=>db.prepare(s).bind(...args);
 const rows=async(...a)=>(await q(...a).all()).results;
 const fail=(error,status=400)=>json({error},status);
 const now=Date.now();
 const fields='id,display,created,updated,version,reward,expires,stopped,capacity,used';
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 if(v.op==='list'){
   const limit=25,before=positive(v.before)?v.before:Number.MAX_SAFE_INTEGER;
   const list=await rows('SELECT '+fields+' FROM redeem_codes WHERE id<? ORDER BY id DESC LIMIT 26',before);
   return json({now,rows:list.slice(0,limit),more:list.length>limit,items:v.before?undefined:codeCatalog});
 }
 if(v.op==='riders'&&positive(v.id)){
   const result=await rows(`SELECT m.id,c.redeemed,m.claimed,n.player_id+100000 AS number,g.alias
    FROM redeem_claims c JOIN rider_mail m ON m.gift=c.gift JOIN item_grants g ON g.ref=c.gift
    LEFT JOIN rider_numbers n ON n.rider=c.rider
    WHERE c.code_id=? AND m.id<? ORDER BY m.id DESC LIMIT 26`,v.id,positive(v.before)?v.before:Number.MAX_SAFE_INTEGER);
   return json({rows:result.slice(0,25),more:result.length>25});
 }
 if(!['create','edit'].includes(v.op)||v.confirm!==true)return fail('Review your code before saving.');
 if(v.capacity!==null&&!positive(v.capacity))return fail('Choose All players or a positive whole number.');
 const expires=v.duration!=null?now+v.duration:v.expires;
 if((v.duration!=null&&!positive(v.duration))||(expires!==null&&(!positive(expires)||expires>253402300799999)))
   return fail('Choose a valid expiry date or duration.');
 if(v.op==='create'){
   const display=normalizePromo(v.code),parcel=buildParcel(v.rewards);
   if(!display)return fail('Enter a code of up to 64 characters.');
   if(!parcel)return fail('Choose rewards with valid amounts. Unlock all can only be combined with currency.');
   if(expires!==null&&expires<=now)return fail('Choose a future expiry date.');
   const [row]=await rows(`INSERT INTO redeem_codes(display,normalized,created,author,updated,editor,reward,sku,contents,expires,capacity)
    VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(normalized) DO NOTHING RETURNING `+fields,
    display,display.toUpperCase(),now,actor,now,actor,parcel.reward,parcel.sku,parcel.contents,expires,v.capacity);
   return row?json({row,now}):fail('That code already exists. Choose a new code or edit the original.',409);
 }
 if(!positive(v.id)||!positive(v.version)||typeof v.stopped!=='boolean')return fail('Refresh and select a code.');
 if(!v.stopped&&expires!==null&&expires<=now)return fail('Choose a future date to reopen an expired code.');
 const [row]=await rows(`UPDATE redeem_codes SET updated=?,editor=?,version=version+1,expires=?,capacity=?,stopped=?
    WHERE id=? AND version=? AND (? IS NULL OR used<=?) RETURNING `+fields,
    now,actor,expires,v.capacity,Number(v.stopped),v.id,v.version,v.capacity,v.capacity);
 if(row)return json({row,now});
 const [current]=await rows('SELECT used FROM redeem_codes WHERE id=?',v.id);
 if(current&&v.capacity!==null&&v.capacity<current.used)return fail('Already redeemed by '+current.used+' players. Choose a higher limit.',409);
 return fail('The code was updated by another owner. Refresh before editing.',409);
}
async function redeemCode(db,rider,input){
 const q=(s,...args)=>db.prepare(s).bind(...args);
 const rows=async(...a)=>(await q(...a).all()).results;
 const fail=(error,status=400)=>json({error},status);
 const code=normalizePromo(input.code).toUpperCase();
 if(!code)return fail('Enter your redeem code.');
 const now=Date.now(),ref='redeem:'+crypto.randomUUID();
 // An account gets a bounded number of lookups per minute. No catalog is
 // sent to players. All eligibility checks below run in the same D1 batch.
 const [budget]=await rows(`INSERT INTO redeem_attempts(rider,since,attempts)
   SELECT id,?,1 FROM flurry WHERE id=? AND nickname IS NOT NULL
   AND json_extract(value,'$.save.member')=1 AND COALESCE(json_extract(value,'$.banned'),0)=0
   ON CONFLICT(rider) DO UPDATE SET
   since=CASE WHEN since<=excluded.since-60000 THEN excluded.since ELSE since END,
   attempts=CASE WHEN since<=excluded.since-60000 THEN 1 ELSE attempts+1 END RETURNING attempts`,now,rider);
 if(!budget)return fail('Sign in to your rider account to redeem a code.',403);
 if(budget.attempts>15)return fail('Too many attempts. Try again in a minute.',429);
 // A fresh server-only reference gates every subsequent write. Losing a
 // last-slot race or retrying a request cannot produce another parcel.
 const at=Date.now();
 await db.batch([
   q(`INSERT INTO redeem_claims(code_id,rider,gift,redeemed)
      SELECT id,?,?,? FROM redeem_codes WHERE normalized=? AND stopped=0
      AND (expires IS NULL OR expires>?) AND (capacity IS NULL OR used<capacity)
      ON CONFLICT(code_id,rider) DO NOTHING`,rider,ref,at,code,at),
   q('UPDATE redeem_codes SET used=used+1 WHERE id=(SELECT code_id FROM redeem_claims WHERE gift=?)',ref),
   q(`INSERT INTO item_grants(ref,issued,actor,rider,code,alias,sku,pack,contents)
      SELECT r.gift,r.redeemed,c.author,r.rider,json_extract(f.value,'$.save.code'),json_extract(f.value,'$.save.alias'),c.sku,c.reward,c.contents
      FROM redeem_claims r JOIN redeem_codes c ON c.id=r.code_id LEFT JOIN flurry f ON f.id=r.rider WHERE r.gift=?`,ref),
   q(`INSERT INTO rider_mail(rider,sent,title,body,gift,login_notice)
      SELECT g.rider,g.issued,'Code reward · '||c.display,g.pack,g.ref,0 FROM item_grants g
      JOIN redeem_claims r ON g.ref=r.gift JOIN redeem_codes c ON c.id=r.code_id WHERE g.ref=?`,ref)
 ]);
 const [info]=await rows(`SELECT r.gift,m.claimed,c.reward,c.sku,c.stopped,c.expires,c.capacity,c.used
   FROM redeem_codes c LEFT JOIN redeem_claims r ON r.code_id=c.id AND r.rider=?
   LEFT JOIN rider_mail m ON m.gift=r.gift WHERE c.normalized=?`,rider,code);
 if(!info)return fail('Code not found. Check the spelling and try again.',404);
 if(info.gift)return json({reward:info.reward,sku:info.sku,repeat:info.gift!==ref,claimed:!!info.claimed,...(!info.claimed?{pendingMail:true}:{})});
 if(info.stopped)return fail('The owner has stopped this code.',409);
 if(info.expires!==null&&info.expires<=Date.now())return fail('This code has expired.',409);
 if(info.capacity!==null&&info.used>=info.capacity)return fail('All rewards for this code have been reserved.',409);
 return fail('Please check your Inbox before retrying.',409);
}
