'use strict';
const fs = require('node:fs');
process.chdir(__dirname);
const read = (file) => fs.readFileSync(file, 'utf8');
const data = (file, mime = 'image/png') =>
  'data:' + mime + ';base64,' + fs.readFileSync('assets/' + file).toString('base64');
const art = JSON.parse(read('assets/festival.json'));
const dict = {
  viewportJS:read('src/viewport.js'),
  viewportCSS:read('src/viewport.css')+'\n'+read('src/install.css'),
  festivalArt:JSON.stringify(art),
  scenes:JSON.stringify([0,1,2,3].map(i=>data('map'+i+'.jpg','image/jpeg'))),
  film: process.argv.includes('--hosted')?'/first-light.mp4':data('first-light.mp4', 'video/mp4'),
  guidePortrait:data('lofi-guide.png'),
  helloRider:data('welcome.png'),
  sky: data('sky.png'),
  sui: data('sui.png'),
  btc: data('btc.png'),
  sol: data('sol.png'),
  eth: data('eth.png'),
  avatar: JSON.parse(read('assets/thumbs.json'))[10],
  appIcon: data('lofi-icon.png'),
  title: data('luckiest-guy.woff2', 'font/woff2'),
  font: data('nunito.woff2', 'font/woff2'),
  three: read('vendor/three.min.js'),
  css:
    read('src/style.css').replace('#vista {\n  background: center center/cover url(@@sky@@);','#home .alpine,#rushStart .startPeak,#gate:before,#vista {background: center center/cover url(@@sky@@)} #vista {') +
    '\n' +
    read('src/season.css') +
    '\n' +
    read('src/ride.css') +
    '\n' +
    read('src/party.css')+'\n'+read('src/access.css')+'\n'+read('src/festival.css')+'\n'+read('src/snow.css')+'\n'+read('src/plus.css')+'\n'+read('src/summit.css')+'\n'+read('src/ridge.css')+'\n'+read('src/series.css')+'\n'+read('src/grid.css')+'\n'+read('src/delivery.css')+'\n'+read('src/crests.css')+'\n'+read('src/cards.css')+'\n'+read('src/controls.css')+'\n'+read('src/divisions.css')+'\n'+read('src/points.css')+'\n'+read('src/recap.css')+'\n'+read('src/promotion.css')+'\n'+read('src/aurora.css')+'\n'+read('src/facets.css')+'\n'+read('src/basecamp.css'),
  ui: 'const scenePhotos=@@scenes@@;\n'+read('src/install.js')+'\n'+read('src/summit.js')+'\n'+read('src/access.js')+'\n'+read('src/ui.js'),
  world:
    'const YetiData=' +
    read('assets/yeti.json') +
    ';\n' +
    ['kit', 'equipment', 'garment', 'headwear', 'yeti', 'holiday', 'world']
      .map((n) => read('src/' + n + '.js'))
      .join('\n'),
  thumbs: read('assets/thumbs.json'),
  core: read('core.js'),

  icons: read('src/icons.js'),

  club: read('src/moves.js') + '\n' + read('club.js'),
  alertVoice:data('rush-alert.mp3','audio/mpeg'),
  tune3: data('tune3.mp3', 'audio/mpeg'),
  tune0: data('tune0.mp3', 'audio/mpeg'),
  tune1: data('tune1.mp3', 'audio/mpeg'),
  tune2: data('tune2.mp3', 'audio/mpeg'),
  creator: data('creator.png'),
  stickers: data('stickers.png'),
  community:
    'const pesoLogos='+JSON.stringify({GCash:data('pay-gcash.png'),Maya:data('pay-maya.png'),GoTyme:data('pay-gotyme.png')})+';\n' +
    'const gcashQr='+JSON.stringify('')+';\n' +
    'const wallets=' +
    read('assets/wallets.json') +
    ';\n' +
    read('src/season.js') +
    '\n' +
    read('src/extras.js') +
    '\n' +
    read('src/community.js') +
    '\n' +
    read('src/ride.js') +
    '\n' +
    read('src/party.js')+'\n'+read('src/review.js')+'\nconst festivalArt=@@festivalArt@@;\n'+read('src/festival.js')+'\n'+read('src/snow.js')+'\n'+read('src/tickets.js')+'\n'+read('src/plus.js')+'\n'+read('src/series.js')+'\n'+read('src/grid.js')+'\n'+read('src/delivery.js')+'\n'+read('src/crests.js')+'\n'+read('src/cards.js')+'\n'+read('src/controls.js')+'\n'+read('src/divisions.js')+'\n'+read('src/points.js')+'\n'+read('src/promotion.js'),
  licenses: read('THIRD_PARTY.txt'),
};
function expand(source) {
  return source.replace(/@@(\w+)@@/g, (_, key) => {
    if (!dict[key]) throw Error('Missing input ' + key);
    return key === 'community' || key === 'ui' || key === 'css' ? expand(dict[key]) : dict[key];
  });
}
const html = expand(read('src/index.in'));
const bytes = Buffer.byteLength(html);
if (bytes >= 100000000) throw Error('Build exceeds 100 MB');
fs.writeFileSync('Lofi Flurry Rush.html', html);
console.log('Built Lofi Flurry Rush in ' + bytes + ' bytes.');
if (process.argv.includes('--collection'))
  fs.writeFileSync('Lofi Collection.html', expand(read('src/collection.in')));
