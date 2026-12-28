// Both the currency and item catalogs come from the game. Clients submit only a SKU.
const giftItems=(()=>{
 const rows=[],put=(sku,group,name)=>rows.push({sku,group,name,currency:'items'});
 put('collection','Collection','Unlock all');
 Core.gear.forEach(([name,k],id)=>put('kit-'+id,['Boards','Scarves','Outfits'][k],name));
 Club.moveDefs.forEach(m=>put('move-'+m.id,Club.moveTypes[m.group],m.name));
 Club.borders.forEach(([name],id)=>put('border-'+id,'Borders',name));
 Core.gear.forEach(([name,k],id)=>{if(k===2)put('portrait-'+id,'Profile pictures',name)});
 put('cards','Special','Name Card');
 put('revives','Special','Revive Pass');
 put('snowTokens','Special','Snow Token');
 put('squadCards','Special','Squad Rename Card');
 return rows;
})();
const ownerCatalog=giftItems;
const itemBySku=new Map(ownerCatalog.map(p=>[p.sku,p]));
function applyItemGift(p,contents){
 // Freeze the selection at send time. A future release never expands an old gift.
 const list=JSON.parse(contents);
 if(!Array.isArray(list)||!list.length)throw Error('Invalid selection.');
 for(const sku of list){
   // Code rewards store stackable quantities compactly, even for large bundles.
   if(Array.isArray(sku)){
     const [key,count]=sku;
     if(!countedRewards.has(key)||!Number.isSafeInteger(count)||count<=0)throw Error('Invalid quantity.');
     const n=(p[key]??0)+count;
     if(!Number.isSafeInteger(n)||n<count)throw Error('Out of range.');
     p[key]=n;
     continue;
   }
   // Old Inbox grants may mix retired gear and valid rewards. Keep both entitlements.
   if(typeof sku==='string'&&!itemBySku.has(sku)){
     const [kind,n]=sku.split('-'),id=Number(n);
     if((kind==='kit'&&id>=112&&id<=120)||(kind==='portrait'&&id>=112&&id<=114)||(kind==='move'&&id>=110&&id<=112)||(kind==='border'&&id>Club.festiveFrame&&id<=Club.festiveFrame+3)){
       const archive=p.retiredItems??={},key={kit:'owned',portrait:'giftPortraits',move:'styles',border:'giftBorders'}[kind];
       const ids=archive[key]??=[];if(!ids.includes(id))ids.push(id);continue;
     }
   }
   if(!itemBySku.has(sku)||sku==='collection'||itemBySku.get(sku).parts)throw Error('Unavailable item.');
   if(['cards','revives','snowTokens','squadCards'].includes(sku)){
     const n=(p[sku]??0)+1;if(!Number.isSafeInteger(n)||n<1)throw Error('Out of range.');
     p[sku]=n;continue;
   }
   const [kind,raw]=sku.split('-'),id=Number(raw);
   const field={kit:'owned',move:'styles',border:'giftBorders',portrait:'giftPortraits'}[kind];
   const owned=p[field]??=[];
   if(!owned.includes(id))owned.push(id);
   if(kind==='border'&&id===Club.festiveFrame)p.peppermint=true;
   if(kind==='border'&&id===9)p.orbit=true;
 }
}
const itemReceipt="g.ref,g.issued,g.alias,g.code,g.sku,g.pack,'items' AS currency,(m.claimed IS NULL) AS pending";
async function sendItemGift(DB,actor,input,base,sql,read){
 const {sku,code,alias,ref}=input,entry=itemBySku.get(sku);
 const conflict=()=>json({error:'Check the player and delivery ID before trying again.'},409);
 const check=async()=> (await read('SELECT '+itemReceipt+',g.actor FROM item_grants g JOIN rider_mail m ON m.gift=g.ref WHERE g.ref=?',ref))[0];
 function receipt(row,repeat){
  if(!row||row.actor!==actor||row.sku!==sku||row.code!==code||row.alias!==alias)return conflict();
  const {actor:omit,...r}=row;
  return json({receipt:r,repeat});
 }
 const prior=await check();if(prior)return receipt(prior,true);
 const where=base+" AND nickname=? AND json_extract(value,'$.save.code')=? AND json_extract(value,'$.save.alias')=?";
 const now=Date.now(),label=entry.name+' · '+entry.group;
 const contents=sku==='collection'?giftItems.slice(1).map(p=>p.sku):entry.parts||[sku];
 try{
  await DB.batch([
   sql('INSERT INTO item_grants(ref,issued,actor,rider,code,alias,sku,pack,contents) VALUES(?,?,?,(SELECT id FROM flurry WHERE '+where+'),?,?,?,?,?)',
    ref,now,actor,alias.normalize('NFKC').toLowerCase(),code,alias,code,alias,sku,label,JSON.stringify(contents)),
   sql('INSERT INTO rider_mail(rider,sent,title,body,gift,login_notice) SELECT rider,issued,?,?,ref,? FROM item_grants WHERE ref=?',
    entry.name,sku==='collection'?'Unlock every current cosmetic, plus a Name Card, Revive Pass and Snow Token. Your equipped look stays the same.':entry.details||entry.group+' · A gift from Flurry Rush',input.showOnLogin===true?1:0,ref)
  ]);
 }catch(e){
   const other=await check();if(other)return receipt(other,true);
   if(/item_grants.rider|rider_mail.gift/i.test(String(e)))return conflict();
   throw e;
 }
 return receipt(await check(),false);
}
// An admin delivery is a gift, so it never consumes a purchase or creates an invoice.
function giftCatalog(profile={},now=Date.now()){
 return Club.shopCatalog(profile,now)
   .filter(p=>['cash','diamonds'].includes(p.currency)&&Number.isSafeInteger(p.amount)&&p.amount>0)
   .map(p=>({sku:'shop-'+p.i,currency:p.currency,amount:p.amount,name:p.name,first:!!p.first,discount:p.regular?Math.round((1-p.cents/p.regular)*100):0}));
}
async function ownerGifts(env,actor,action,input){
 const {DB}=env;
 const sql=(s,...v)=>DB.prepare(s).bind(...v);
 const read=async(s,...v)=>(await sql(s,...v).all()).results;
 const base="id LIKE 'users:%' AND nickname IS NOT NULL AND json_extract(value,'$.save.member')=1";
 const visible='ref,issued,alias,code,pack,currency,amount,starting,starting+amount AS balance,(SELECT CASE WHEN m.claimed IS NULL THEN 1 ELSE 0 END FROM rider_mail m WHERE m.gift=flurry_grants.ref) AS pending';
 if(action==='ownerRiders'){
  const term=typeof input.term==='string'?input.term.normalize('NFKC').trim().toLowerCase():'';
  if(term.length>32)return json({error:'Search by name, #ID or player code.'},400);
  const number=/^#?[1-9]\d{5,14}$/.test(term)?Number(term.replace('#',''))-100000:-1;
  const rows=await read(`SELECT json_extract(value,'$.save.alias') AS alias,json_extract(value,'$.save.code') AS code,
   json_extract(value,'$.save.cash') AS cash,json_extract(value,'$.save.diamonds') AS diamonds,
   json_extract(value,'$.save.hasPurchased') AS hasPurchased,json_extract(value,'$.save.receipt') AS receipt,seen,n.player_id+100000 AS number
   FROM flurry LEFT JOIN rider_numbers n ON n.rider=flurry.id WHERE ${base} AND (n.player_id=? OR ?='' OR instr(nickname,?)>0 OR json_extract(value,'$.save.code')=?)
   ORDER BY CASE WHEN n.player_id=? THEN 0 WHEN nickname=? OR json_extract(value,'$.save.code')=? THEN 1 ELSE 2 END,abs(seen) DESC,nickname LIMIT 18`,
   number,term,term,term.toUpperCase(),number,term,term.toUpperCase());
  return json({items:ownerCatalog,riders:rows.map(({seen,hasPurchased,receipt,...r})=>({...r,online:seen>Date.now()-8000,
   catalog:giftCatalog({hasPurchased:!!hasPurchased,receipt})}))});
 }
 if(action==='ownerDeliveries'){
  const history=await read('SELECT '+visible+" FROM flurry_grants WHERE ref NOT LIKE 'order:%' AND ref NOT LIKE 'friend:%' ORDER BY issued DESC,rowid DESC LIMIT 50");
  const extra=await read('SELECT '+itemReceipt+' FROM item_grants g JOIN rider_mail m ON m.gift=g.ref WHERE g.ref NOT LIKE \'friend:%\' AND g.ref NOT LIKE \'redeem:%\' ORDER BY g.issued DESC,g.rowid DESC LIMIT 50');
  return json({history:history.concat(extra).sort((a,b)=>b.issued-a.issued).slice(0,50)});
 }
 if(action!=='ownerCredit')return json({error:'Unknown action.'},400);
 const {sku,code,alias,ref}=input;
 const skuMatch=typeof sku==='string'?/^shop-(0|[1-9][0-9]*)$/.exec(sku):null;
 const packIndex=skuMatch?Number(skuMatch[1]):-1;
 const sourcePack=Number.isSafeInteger(packIndex)?Club.packs[packIndex]:null;
 const pack=sourcePack?{...sourcePack,sku}:null;
 if(Object.keys(input).some(k=>!['sku','code','alias','ref','showOnLogin'].includes(k))||
    (input.showOnLogin!==undefined&&typeof input.showOnLogin!=='boolean')||
    typeof code!=='string'||!/^[0-9A-Z]{7,12}$/.test(code)||typeof alias!=='string'||!alias||alias.length>64||
    (!pack&&!itemBySku.has(sku))||typeof ref!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(ref))
   return json({error:'Choose a rider and a shop pack again.'},400);
 if(!pack)return sendItemGift(DB,actor,input,base,sql,read);
 if((await read('SELECT ref FROM item_grants WHERE ref=?',ref)).length)return json({error:'Delivery ID already used.'},409);
 const check=async()=> (await read('SELECT '+visible+',actor FROM flurry_grants WHERE ref=?',ref))[0];
 function result(row,repeat){
   if(row.actor!==actor||row.code!==code||row.alias!==alias||row.amount!==pack.amount||row.currency!==pack.currency)
      return json({error:'This delivery ID has already been used for another selection.'},409);
   const {actor:omit,...receipt}=row;
   return json({receipt,repeat});
 }
 const prior=await check();
 if(prior)return result(prior,true);
 const now=Date.now(),name=alias.normalize('NFKC').toLowerCase();
 const path='$.save.'+pack.currency;
 // nickname is unique. Both public identifiers must still match at commit time.
 const riderWhere=base+" AND nickname=? AND json_extract(value,'$.save.code')=? AND json_extract(value,'$.save.alias')=? AND json_type(value,?) IN ('integer','real') AND json_extract(value,?)=CAST(json_extract(value,?) AS INTEGER)";
 const params=[name,code,alias,path,path,path];
 const [rider]=await read(`SELECT id,json_extract(value,?) AS balance,
   json_extract(value,'$.save.hasPurchased') AS hasPurchased,json_extract(value,'$.save.receipt') AS receipt
   FROM flurry WHERE ${riderWhere}`,path,...params);
 if(!rider)return json({error:'This rider changed. Search again and confirm the current name and player code.'},409);
 if(!giftCatalog({hasPurchased:!!rider.hasPurchased,receipt:rider.receipt},now).some(x=>x.sku===sku))
   return json({error:'That shop offer is no longer available for this rider. Search again and choose a current shop pack.'},409);
 if(!Number.isSafeInteger(rider.balance+pack.amount)||rider.balance<0)return json({error:'Balance outside the allowed range.'},409);
 // A missing or renamed account gives NULL for starting and aborts the entire D1 batch.
 // A duplicate ref also aborts it before the second statement, even on simultaneous retries.
 const create=sql(`INSERT INTO flurry_grants(ref,issued,actor,rider,code,alias,pack,currency,amount,starting)
    VALUES(?,?,?,?,?,?,?,?,?,(SELECT json_extract(value,?) FROM flurry WHERE id=? AND ${riderWhere}))`,
    ref,now,actor,rider.id,code,alias,pack.name,pack.currency,pack.amount,path,rider.id,...params);
 const update=sql("INSERT INTO rider_mail(rider,sent,title,body,gift,login_notice) VALUES(?,?,?,?,?,?)",rider.id,now,'A gift from Flurry Rush',pack.name,ref,input.showOnLogin===true?1:0);
 try{await DB.batch([create,update])}
 catch(e){
  const other=await check();
  if(other)return result(other,true);
  if(/flurry_grants.starting|CHECK constraint/i.test(String(e)))return json({error:'Account changed before delivery. Check the rider and try again.'},409);
  throw e;
 }
 const sent=await check();
 if(!sent)return json({error:'Receipt unavailable. Check delivery history before retrying.'},503);
 return result(sent,false);
}
