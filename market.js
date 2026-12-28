// The watcher holds a dedicated signing key. The game needs only its public half.
// Manual orders snapshot the shop's USD or PHP price. Only legacy token orders can be settled by the watcher.
const market = (() => {
  const formats = {
    SUI:/^[1-9A-HJ-NP-Za-km-z]{40,48}$/, BTC:/^[a-f0-9]{64}$/,
    ETH:/^0x[a-f0-9]{64}$/, SOL:/^[1-9A-HJ-NP-Za-km-z]{80,90}$/
  };
  const query = (db,sql,...v) => db.prepare(sql).bind(...v);
  const rows = async (db,sql,...v) => (await query(db,sql,...v).all()).results;
  const status=async()=>({tokens:false,networks:[],manual:false});
  const publicOrder = r => ({
    ref:r.ref,token:r.token,pack:r.pack,cents:r.usd_cents,credit:r.credit,currency:r.currency,
    amount:r.amount,opened:r.opened,paid:!!r.paid,detected:!!r.detected,submitted:!!r.reported,
    inbox:!!r.inbox,ticket:r.ticket||null,closed:!!r.closed
  });
  const ordersSQL=`SELECT o.*,t.id AS ticket,t.closed,EXISTS(SELECT 1 FROM flurry_grants WHERE ref='order:'||o.ref AND rider=o.owner) AS inbox FROM flurry_orders o
     LEFT JOIN help_tickets t ON t.order_ref=o.ref
     WHERE o.owner=? AND COALESCE(t.hidden,0)=0`;
  const error = msg => json({error:msg},400);
  async function order(db,key,action,data){
    if(action!=='myorders')return error('Payments disabled in this review build.');
    const now=Date.now(), pid='users:'+key;
    const user=(await rows(db,'SELECT value FROM flurry WHERE id=?',pid))[0];
    const save=user && JSON.parse(user.value).save;
    if(!save?.member)return error('Sign in before opening an order.');
    if(action==='myorders'){
      const byTime=' ORDER BY COALESCE(t.updated,o.opened) DESC,o.rowid DESC LIMIT 60';
      if(data.section==='ongoing'){
        const active=await rows(db,ordersSQL+' AND o.paid IS NULL AND t.closed IS NULL AND t.id IS NOT NULL'+byTime,pid);
        return json({ongoing:active.map(publicOrder)});
      }
      const recent=await rows(db,ordersSQL+(data.section==='history'?' AND (o.paid IS NOT NULL OR t.closed IS NOT NULL)':'')+byTime,pid);
      return json({save,orders:recent.map(publicOrder),...await status()});
    }
    if(action!=='openTransfer')return error('Refresh Flurry Rush to use the updated checkout.');
    const {pack,token}=data, item=Club.packs[pack];
    if(data.adult!==true||!Number.isInteger(pack)||!Club.offered(item,now,save)||
       typeof token!=='string'||(token!=='GCash'&&!Object.hasOwn(formats,token)))return error('Review the pack, payment method and adult confirmation.');
    const peso=token==='GCash';
    if(peso&&data.centavos!==item.cents*Club.gcash.rate)return error('Peso price changed. Reopen the store to check the price.');
    // Record the catalog price before displaying the destination. A player can
    // switch networks freely. Requests for the same open purchase reuse its ID.
    if(item.cents!==data.cents)return error('This offer changed. Reopen the currency store to check the price.');
    const ref=crypto.randomUUID(), label=peso?Club.pesoPrice(item.cents):'$'+(item.cents/100).toFixed(2)+' USD';
    const active=ordersSQL+` AND o.token=? AND o.pack=? AND o.usd_cents=? AND o.credit=?
          AND o.currency=? AND o.paid IS NULL AND t.closed IS NULL AND o.amount=?`;
    const params=[pid,token,pack,item.cents,item.amount,item.currency,label];
    // Legacy required fields keep their original types. Non-numeric units cannot
    // match a chain observation. Keep the merchant's fixed peso rate with the order.
    const write=query(db,`INSERT INTO flurry_orders(ref,owner,token,units,amount,pack,currency,credit,rate,opened,expires,excluded,usd_cents)
      SELECT ?,?,?,?,?,?,?,?,?,?,0,'[]',? WHERE NOT EXISTS(${active})
      AND (?=0 OR NOT EXISTS(SELECT 1 FROM flurry_orders WHERE owner=? AND paid IS NOT NULL))`,
      ref,pid,token,'manual:'+ref,label,pack,item.currency,item.amount,peso?Club.gcash.rate:0,now,item.cents,
      ...params,item.first?1:0,pid);
    await db.batch([write]);
    const [r]=await rows(db,active+' ORDER BY o.opened DESC LIMIT 1',...params);
    return r?json(publicOrder(r)):error('Reopen the store to check your available offers.');
  }
  async function settle(db,token,v,now){
    if(!v||typeof v.tx!=='string'||!formats[token].test(v.tx)||!/^\d{1,40}$/.test(v.units)||
       !Number.isSafeInteger(v.time)||v.time>now+30000||typeof v.final!=='boolean')return;
    const a=(await rows(db,'SELECT * FROM flurry_orders WHERE token=? AND units=? AND paid IS NULL AND usd_cents IS NULL',token,v.units))[0];
    if(!a||!['cash','diamonds'].includes(a.currency)||!Number.isSafeInteger(a.credit)||a.credit<=0||
       JSON.parse(a.excluded).includes(v.tx)||(a.detected ? a.detected!==v.tx : v.time<a.opened||v.time>a.expires))return;
    if(!v.final){
      await db.batch([query(db,'UPDATE flurry_orders SET detected=? WHERE ref=? AND paid IS NULL AND detected IS NULL',v.tx,a.ref)]);
      return;
    }
    // A competing settlement must fail the entire batch. The NOT NULL constraint
    // on owner guards against a simultaneous retry or a missing recipient.
    const mark=query(db,`UPDATE flurry_orders SET detected=?,paid=?,owner=CASE
      WHEN paid IS NULL AND (detected IS NULL OR detected=?) AND EXISTS
      (SELECT 1 FROM flurry WHERE id=? AND json_type(value,?)='integer') THEN owner ELSE NULL END WHERE ref=?`,
      v.tx,now,v.tx,a.owner,'$.save.'+a.currency,a.ref);
    const credit=query(db,`UPDATE flurry SET previous=value,rev=rev+1,touched=?,value=json_set(value,?,json_extract(value,?)+?,
      '$.save.hasPurchased',1,'$.save.receipt',json_object('ref',?,'currency',?,'amount',?)) WHERE id=?`,
      now,'$.save.'+a.currency,'$.save.'+a.currency,a.credit,a.ref,a.currency,a.credit,a.owner);
    try{await db.batch([mark,credit])}catch(e){
      if(!(await rows(db,'SELECT ref FROM flurry_orders WHERE ref=? AND paid IS NOT NULL AND detected=?',a.ref,v.tx)).length)throw e;
    }
  }
  async function observe(req,db){
    const deny=()=>json({error:'Invalid observation.'},403);
    if(!watchKey||req.method!=='POST'||req.headers.has('origin'))return deny();
    let m;
    try{
      const raw=await req.text();if(raw.length>40000)return deny();
      const sig=Uint8Array.from(atob(req.headers.get('x-flurry-signature')||''),c=>c.charCodeAt(0));
      const pub=await crypto.subtle.importKey('jwk',watchKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,sig,new TextEncoder().encode(raw)))return deny();
      m=JSON.parse(raw);
    }catch{return deny()}
    const now=Date.now(), {token,stamp,address,transfers,origin,price,priced}=m||{};
    if(origin!==new URL(req.url).origin||!Object.hasOwn(formats,token)||address!==watchWallets[token]||
       !Number.isSafeInteger(stamp)||Math.abs(stamp-now)>45000||!Array.isArray(transfers)||transfers.length>100)return deny();
    const previous=(await rows(db,'SELECT stamp FROM flurry_network WHERE token=?',token))[0];
    if(previous && previous.stamp>=stamp)return json({ok:true,duplicate:true});
    const pricesOK=Number.isFinite(price)&&price>0&&Number.isSafeInteger(priced)&&Math.abs(priced-now)<=180000;
    const valid=transfers.filter(v=>v&&typeof v.tx==='string'&&formats[token].test(v.tx));
    for(const v of valid)await settle(db,token,v,now);
    await db.batch([query(db,`INSERT INTO flurry_network(token,stamp,price,quote_at,baseline) VALUES(?,?,?,?,?)
      ON CONFLICT(token) DO UPDATE SET stamp=excluded.stamp,price=excluded.price,quote_at=excluded.quote_at,
      baseline=excluded.baseline WHERE excluded.stamp>flurry_network.stamp`,
      token,stamp,pricesOK?price:0,pricesOK?priced:0,JSON.stringify(valid.map(v=>v.tx)))]);
    const pending=await rows(db,'SELECT detected FROM flurry_orders WHERE token=? AND paid IS NULL AND detected IS NOT NULL AND expires>? LIMIT 40',token,now-604800000);
    return json({ok:true,pending:pending.map(p=>p.detected)});
  }
  return {status,order,observe,formats};
})();
