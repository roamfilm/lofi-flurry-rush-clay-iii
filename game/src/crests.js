// All emblems use the original mark, color and background codes. Reuse the metal
// and enamel artwork across standings, the picker and the home buttons.
const clubTints=['Ice','Gold','Mint','Lilac','Rose','Ocean'];
const clubPaths=[
 'M24 2 43 9V22Q42 36 24 46Q6 36 5 22V9ZM24 10 12 15V22Q13 31 24 37V10ZM29 13V33Q37 25 36 16Z',
 'M27 2H42L28 19H43L13 47 19 28H5ZM18 4H24L9 21H4Z',
 'M1 40 17 9 23 18 30 4 47 40 31 33 23 39 15 33ZM30 15 23 29 30 25 36 29ZM16 21 11 30 16 28 20 31Z',
 'M2 12 15 21 24 5 33 21 46 12 40 35H8ZM24 20 20 27 24 32 28 27ZM9 38H39V43H9Z',
 'M2 5 17 12 24 9 31 12 46 5 40 24 44 26 33 35 29 43 24 46 19 43 15 35 4 26 8 24ZM8 12 14 20 16 16ZM40 12 32 16 34 20ZM11 22 17 29 22 28 19 24ZM37 22 29 24 26 28 31 29ZM19 36 24 42 29 36 24 35Z',
 'M24 1 31 16 47 18 35 29 38 45 24 37 10 45 13 29 1 18 17 16ZM24 12 20 22 10 22 18 27 16 35 24 31 32 35 30 27 38 22 28 22Z',
 'M1 8 17 12 22 23 6 18ZM47 8 31 12 26 23 42 18ZM6 22 21 27 24 34 27 27 42 22 36 32 24 44 12 32ZM24 7 28 14 24 21 20 14Z',
 'M24 1 43 20 24 47 5 20ZM24 8 20 20 24 38 28 20ZM11 20 19 30 16 20 20 12ZM37 20 28 12 32 20 29 30Z',
 'M24 1C19 12 7 21 7 30A17 17 0 0 0 41 30C41 21 29 12 24 1ZM14 28Q14 38 29 39Q13 46 11 31ZM25 13Q32 20 34 24L31 29Z',
 'M22 1Q29 10 17 21Q13 17 15 10C-1 25 7 44 21 46Q13 36 24 24Q25 31 30 33L34 27Q36 36 28 46C44 42 47 21 34 13Q36 20 31 22Q33 11 22 1Z',
 'M3 29C9 8 27 2 42 16Q31 13 30 23Q29 32 44 29Q38 42 24 36Q15 32 3 42Q9 25 23 22Q11 21 3 29ZM3 21Q9 6 25 6Q13 8 3 21Z',
 'M21 2H27V9L33 5 36 9 27 15V19L31 21 40 16 44 18 38 23 46 26 43 31 36 28 37 35 32 34 30 26 27 25V33L35 39 31 43 27 40V47H21V40L17 43 13 39 21 33V25L18 26 16 34 11 35 12 28 5 31 2 26 10 23 4 18 8 16 17 21 21 19V15L12 9 15 5 21 9Z',
 // Public squad and squad standings buttons.
 'M24 5a8 8 0 1 0 .01 0M8 12a6 6 0 1 0 .01 0M40 12a6 6 0 1 0 .01 0M11 39Q11 24 24 24Q37 24 37 39L24 44ZM1 35Q1 24 12 27L8 37ZM47 35Q47 24 36 27L40 37Z',
 'M10 5H38V9H46Q46 26 33 26Q30 31 27 32V37H35L38 42H10L13 37H21V32Q17 31 15 26Q2 26 2 9H10ZM6 13Q6 20 13 22L11 13ZM42 13H37L35 22Q42 20 42 13ZM24 9 22 15 16 16 21 20 20 25 24 22 29 25 28 20 32 16 26 15Z'
];
function squadInks(n){
 const [,col,bg]=decodeEmblem(n);
 const [ice,edge]=palettes[col];
 return [ice,edge,bg?palettes[(bg-1)%6][1]:edge];
}
function squadColors(n){
 const [ice,edge,tint]=squadInks(n);
 return '--clubLight:'+ice+';--clubEdge:'+edge+';--clubTint:'+tint+';--clubPattern:'+[
   'linear-gradient(123deg,#ffffff10 20%,transparent 20% 70%,#ffffff0e 70% 73%,transparent 73%)',
   'linear-gradient(140deg,transparent 40%,#ffffff18 40% 56%,transparent 56% 63%,#ffffff10 63%)',
   'repeating-linear-gradient(128deg,transparent 0 14px,#ffffff10 14px 21px)',
   'repeating-radial-gradient(circle at 15% 70%,#ffffff19 0 2px,transparent 3px 24px)'
 ][Math.ceil(decodeEmblem(n)[2]/6)];
}
function badgeArt(n=0,override){
 const [mark,col,bg]=decodeEmblem(n),symbol=override??mark;
 const [light,edge,tint]=squadInks(n);
 const art=clubPaths[symbol],metal='url(#metal'+col+')',ink='url(#enamel'+col+')';
 const flag=bg?'<path fill="'+tint+'" d="M9 13 54 2 99 13V64L54 100 9 64Z"/>'+
  '<path fill="url(#weave'+Math.ceil(bg/6)+')" d="M9 13 54 2 99 13V64L54 100 9 64Z"/>':'';
 const foil=side=>'<g transform="'+side+'"><path fill="'+metal+'" stroke="#051630" stroke-width="2" d="M33 26 2 19 9 36 30 43 9 40 17 53 35 59 17 57 27 69 44 76Z"/><path fill="#fff" opacity=".75" d="M5 22 27 29 27 33 10 30Z"/></g>';
 return '<svg viewBox="0 0 108 102" class="squadMark" aria-hidden="true" focusable="false">'+flag+
   foil('translate(0)')+foil('translate(108 0) scale(-1 1)')+
   '<path fill="#031533" stroke="'+edge+'" stroke-width="2" d="M54 3 93 16V50Q91 76 54 99Q17 76 15 50V16Z"/>'+
   '<path fill="'+metal+'" d="M54 5 90 18V49Q89 74 54 95Q19 74 18 49V18Z"/>'+
   '<path fill="#031834" d="M54 12 84 23V49Q82 70 54 86Q26 70 24 49V23Z"/>'+
   '<path fill="'+ink+'" stroke="'+edge+'" stroke-width="1.8" d="M54 16 81 26V49Q79 67 54 82Q29 67 27 49V26Z"/>'+
   '<path fill="#fff" opacity=".105" d="M54 16 81 26V38L28 54 27 26Z"/>'+
   '<path fill="#001330" fill-rule="evenodd" d="'+art+'" transform="translate(30 26)"/>'+
   '<path fill="'+metal+'" fill-rule="evenodd" d="'+art+'" transform="translate(30 23)"/>'+
   '<path fill="'+light+'" d="M42 13 54 6 66 13 54 18ZM45 84 54 88 63 84 54 94Z"/>'+
   '<path fill="#fff" d="M44 13 54 6V17ZM47 85 54 88V93Z"/>'+
   '<path class="crestGlide" stroke="white" stroke-width="3.6" stroke-linecap="round" pathLength="100" stroke-dasharray="10 90" fill="none" d="M54 8 87 20V49Q86 72 54 91Q22 72 21 49V20Z"/></svg>';
}
function installClubPaint(){
 const ramp=(id,stops)=>'<linearGradient id="'+id+'" x2="16%" y2="100%">'+stops.map(([a,b])=>'<stop offset="'+a+'%" stop-color="'+b+'"/>').join('')+'</linearGradient>';
 const paint=palettes.map(([light,edge],i)=>ramp('metal'+i,[[0,'#fff'],[22,light],[52,light],[54,edge],[76,light],[100,'#fff']])+
  ramp('enamel'+i,[[0,edge],[44,'#102047'],[85,'#030f2d'],[100,edge]])).join('');
 const weave=['<path fill="#fff" d="M0 0H5L0 5Z"/>','<path fill="#fff" d="M0 0H5V12H0Z"/>','<circle cx="6" cy="6" r="4" fill="none" stroke="#fff" stroke-width="1.5"/>'];
 document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" aria-hidden="true" style="position:absolute;pointer-events:none"><defs>'+paint+
  weave.map((path,i)=>'<pattern id="weave'+(i+1)+'" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(30)"><g opacity=".32">'+path+'</g></pattern>').join('')+'</defs></svg>');
 document.getElementById('squadCup').innerHTML=badgeArt(8,13);
}
function paintSquadButtons(tag,n){
 const stamp=$('clubIcon'),key=tag?tag+':'+n:'none';
 if(stamp.dataset.crest===key)return;
 stamp.dataset.crest=key;
 const code=tag?n:0;
 stamp.innerHTML=badgeArt(code,tag?undefined:12);
 $('squadHome').style.cssText=squadColors(code);
 html('squadTitle',tag?'Squad · <mark class="clubTag">'+safeText(tag)+'</mark>':'Squads');
}
function pickerBody(){
 const [mark,col,bg]=decodeEmblem(emblemDraft);
 const opt=(action,label,art,active)=>btn(action,art+'<span>'+label+'</span>',active?'marked':'').replace('<button ','<button aria-pressed="'+active+'" ');
 const emblem=(m,c,b)=>badgeArt(encodeEmblem([m,c,b]));
 const tag=$('tagName')?.value||profile.squad||'TAG';
 return '<div class="markPreview clubCard" style="'+squadColors(emblemDraft)+'">'+badgeArt(emblemDraft)+
   '<div><small>Squad emblem</small><b id="sampleTag">'+safeText(tag)+'</b><small>'+marks[mark]+' · '+clubTints[col]+'</small></div></div>'+
   '<h3>Symbol</h3><div class="emblemGrid">'+marks.map((name,i)=>opt('logoMark-'+i,name,emblem(i,col,bg),i===mark)).join('')+'</div>'+
   '<h3>Finish</h3><div class="tintGrid">'+palettes.map(([ice,edge],i)=>opt('logoTint-'+i,clubTints[i],'<i style="background:linear-gradient(145deg,'+ice+' 28%,'+edge+' 85%)"></i>',col===i)).join('')+'</div>'+
   '<h3>Background</h3><div class="emblemGrid backdropGrid">'+Array.from({length:19},(_,i)=>opt('logoBg-'+i,i?['Alpine','Stripes','Halo'][Math.floor((i-1)/6)]+' · '+clubTints[(i-1)%6]:'Classic',
   '<span class="fabric" style="'+squadColors(encodeEmblem([mark,col,i]))+'">'+emblem(mark,col,i)+'</span>',bg===i)).join('')+'</div>';
}
installClubPaint();

// A cached Back view or another device may have changed the claim state.
function syncDailyDots(){
 if(!modal)return;
 const root=$('content');
 root.querySelector('.shopDaily')?.classList.toggle('dot',profile.lastClaim!==serverDay);
 if(modal==='packs')root.querySelector('[data-a="packs-1"]')?.classList.toggle('dot',claimReady('vault'));
 const card=root.querySelector('.stopCard[data-daily]');
 if(card&&!!card.querySelector('button')!==claimReady(card.dataset.daily))card.outerHTML=dailyCard(card.dataset.daily);
 if(modal==='daily'&&!busy&&!!root.querySelector('[data-a="collect"]')!==(profile.lastClaim!==serverDay))rewardPage();
 if(!busy&&['winter','events','missions'].includes(modal)){
   const nav=root.querySelector('.eventRail');
   if(nav)for(const [tab,available] of [['winter',winterReady()||claimReady('trail')],['events',snowWaiting()]]){
     const b=nav.querySelector('[data-a="'+tab+'"]');
     if(!b)continue;
     const dot=b.querySelector('.claimPip');
     if(dot&&!available)dot.remove();
     if(!dot&&available)b.insertAdjacentHTML('beforeend',' <i class="claimPip"></i>');
   }
 }
}
