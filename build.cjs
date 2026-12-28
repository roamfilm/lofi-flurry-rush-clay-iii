process.chdir(__dirname);
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const read=n=>fs.readFileSync(n,'utf8');
for(const name of ['dist/server','dist/client','dist/.openai'])fs.mkdirSync(name,{recursive:true});
fs.copyFileSync('hosting.json','dist/.openai/hosting.json');
fs.cpSync('drizzle','dist/.openai/drizzle',{recursive:true});
execFileSync(process.execPath,['game/build.cjs','--hosted'],{stdio:'inherit'});
const html=read('game/Lofi Flurry Rush.html');
if(Buffer.byteLength(html)>=25*1024*1024||/@@\w+@@/.test(html))throw Error('Inspect game payload');

fs.copyFileSync('game/assets/first-light.mp4','dist/client/first-light.mp4');
if(fs.existsSync('game/assets/checkout.mp4'))fs.copyFileSync('game/assets/checkout.mp4','dist/client/checkout.mp4');
const game=['core.js','src/moves.js','club.js'].map(n=>read('game/'+n)).join('\n');
const watchKey=JSON.parse(read('watcher-public.json'));
if(watchKey&&(watchKey.d||watchKey.kty!=='EC'||watchKey.crv!=='P-256'||!watchKey.x||!watchKey.y))throw Error('Expected public P-256 key only');
const addresses=Object.fromEntries(Object.entries(JSON.parse(read('game/assets/wallets.json'))).map(([id,v])=>[id,v.address]));
const links=JSON.parse(read('android/assetlinks.json'));
fs.cpSync('android/public','dist/client',{recursive:true});
const worker='const androidLinks='+JSON.stringify(links)+';\n'+game+'\nconst watchKey='+JSON.stringify(watchKey)+', watchWallets='+JSON.stringify(addresses)+';\n'+read('market.js')+'\nconst ownerMarkup='+JSON.stringify(read('owner.in').replace(/@@(lofi-guide.png|luckiest-guy.woff2|nunito.woff2)@@/g,(_,file)=>'data:'+(file.endsWith('png')?'image/png':'font/woff2')+';base64,'+fs.readFileSync('game/assets/'+file).toString('base64')))+';\n'+read('owner.js')+'\n'+read('gifts.js')+'\n'+read('codes.js')+'\n'+read('mail.js')+'\n'+read('help.js')+'\n'+read('worker.js');
// The page and Worker must identify the same release. Rebuilding identical
// sources should not make clients refresh or require a manual version bump.
const fingerprint=require('node:crypto').createHash('sha256').update(html).update(worker);
for(const asset of ['first-light.mp4','checkout.mp4']){
  const path='dist/client/'+asset;
  if(fs.existsSync(path))fingerprint.update(fs.readFileSync(path));
}
const release=fingerprint.digest('hex').slice(0,20);
for(const [file,source] of [['client/index.html',html],['server/index.js',worker]]){
  if(!source.includes('__FLURRY_BUILD_ID__'))throw Error('Missing release ID in '+file);
  fs.writeFileSync('dist/'+file,source.replaceAll('__FLURRY_BUILD_ID__',release));
}
execFileSync(process.execPath,['--check','dist/server/index.js']);

