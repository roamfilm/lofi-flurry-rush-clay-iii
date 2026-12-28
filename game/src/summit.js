// Use the actual current game models and their equipment, reusing the studio.
// The still remains available during initialization and on non-WebGL devices.
const entryKit=[0,1,10];
let entryFrame=0,entryStamp=0,entryDirty=true,entryFailed=false;
function previewEntry(){
  if(loaded||entryFailed)return;
  const still=prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const art=$('entryArt'),cv=art.querySelector('canvas');
  cancelAnimationFrame(entryFrame);
  function paintEntry(now){
    if(loaded||!art.isConnected)return;
    const intro=$('rushStart')&&!$('rushStart').hidden;
    const visible=!document.hidden&&(!intro||$('rushStart').scrollTop<$('rushStart').clientHeight);
    if(visible&&(entryDirty||!still&&now-entryStamp>=(prefs.low?33:16))){
      try{
        const kit=entryKit,t=still?0:now/1000;
        world??=mountain();
        world.preview(cv,kit,-.37+.19*Math.sin(t*.8),'full',t,false,{
          home:true,reduce:still,moves:[0,13,26,39,52],lean:still?0:.16*Math.sin(t*1.4)
        });
        if(entryDirty){art.classList.add('lit');entryDirty=false}
        entryStamp=now;
      }catch{
        art.classList.remove('lit');entryFailed=true;
        return;
      }
    }
    if(!still||entryDirty)entryFrame=requestAnimationFrame(paintEntry);
  }
  entryFrame=requestAnimationFrame(paintEntry);
}
function showSummit(){
  if (loaded || !onSite) return;
  let page=$('rushStart');
  const returning=!!page;
  if (!page) {
    page=document.createElement('main');
    page.id='rushStart';
    page.setAttribute('aria-label','Lofi Flurry Rush');
    const play='<button type="button" class="startPlay">Play Now</button>';
    page.innerHTML=`
      <div class="startPeak">
        <div class="snowdust" aria-hidden="true"></div>
        <nav aria-label="Game introduction">
          <button class="startWord" data-section="summitTop" aria-label="FlurryRush.online home"><span>FlurryRush<span>.online</span></span></button>
          <button class="startTrackLink" data-section="summitTracks">Tracks</button>
          <button class="startHelp" data-section="summitGuide">How to play</button>
          <button class="startInstall" data-getapp>Get the app</button>
          <button class="startLogin">Log in</button>
        </nav>
        <div class="startField" id="summitTop">
          <div class="startCopy">
            <div class="startBadge">Multiplayer snow racing</div>
            <h1 aria-label="Lofi Flurry Rush"></h1>
            <p>Race solo or take on four friends.</p>
            ${play}
            <small>${rushAndroid?'Free to play · Internet required':'Free to play in your browser'}</small>
          </div>
          <div class="startRide" aria-label="Classic Lofi"></div>
        </div>
        <div class="startBase"><span>4 worlds</span><button class="startExplore" data-section="summitTracks">Explore the tracks</button><span>2 laps</span></div>
      </div>
      <section id="summitTracks" aria-labelledby="tracksHeadline">
        <h2 id="tracksHeadline" tabindex="-1">Four worlds. <em>Two laps.</em></h2>
        <p>Watch the map spin in the lobby, then race for the finish on lap two.</p>
        <div class="startPhotos"></div>
      </section>
      <section id="summitGuide" aria-labelledby="guideHeadline">
        <h2 id="guideHeadline" tabindex="-1">How to play</h2>
        <ol>
          <li><h3><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 28V5c8-5 12 5 21 0v13c-9 5-13-5-21 0M6 11c8-5 12 5 21 0M13 4v13M20 7v13"/></svg>Pick a race</h3><p>Choose <strong>Play</strong> and open <strong>Rank Race</strong>. Go solo or invite friends. Finish in the top five to earn 1–5 PTS. For practice, try <strong>You vs CPU</strong>.</p></li>
          <li><h3><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 22h28M8 16l-6 6 6 6M24 16l6 6-6 6M16 22V4M10 10l6-6 6 6"/></svg>Steer and flip</h3><p>Swipe left or right, or use the <strong>arrow keys</strong>. Swipe up or press <strong>Space</strong> to jump. Jump again in the air to flip.</p></li>
          <li><h3><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 2L5 18h10l-2 12 14-17H17z"/></svg>Take the lead</h3><p>Tap a mystery item or press <strong>E</strong> to use it. Collect <strong>15 Drops</strong>, then tap <strong>Rush</strong> or press <strong>Q</strong> to speed up.</p></li>
        </ol>
        ${play}
      </section>
      <footer>An independent game by RoamFilm<button data-section="summitTop">Back to top</button></footer>`;
    page.querySelector('.startWord').prepend(rushFace.cloneNode());
    const photos=page.querySelector('.startPhotos');
    scenePhotos.forEach((src,i)=>{
      const figure=document.createElement('figure'),label=document.createElement('figcaption'),photo=new Image();
      label.textContent=C[i].name;
      photo.alt='';photo.loading='lazy';photo.decoding='async';photo.src=src;
      figure.append(photo,label);photos.append(figure);
    });
    page.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if (!button || loaded || button.hasAttribute("data-getapp")) return;
      const login=button.classList.contains('startLogin');
      if (login||button.classList.contains('startPlay')) {
        page.lastPlay=button;
        page.lastScroll=page.scrollTop;
        page.hidden=true;
        document.querySelector('.entryScene').append($('entryArt'));
        show('gate',true);
        doorScreen(login?'signin':'welcome');
        $('doorTitle').focus({preventScroll:true});
        return;
      }
      const top=button.dataset.section==='summitTop';
      const dest=top?page.querySelector('.startWord'):$(button.dataset.section);
      (top?dest:dest.querySelector('h2')).focus({preventScroll:true});
      page.scrollTo({top:top?0:dest.offsetTop,behavior:page.classList.contains('still')?'instant':'smooth'});
    });
    $('gate').before(page);
  }
  page.classList.toggle('still',prefs.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches);
  page.querySelector('h1').append($('logo'));
  page.querySelector('.startRide').prepend($('entryArt'));
  entryDirty=true;previewEntry();
  show('gate',false);
  page.hidden=false;
  if(returning){
    page.scrollTop=page.lastScroll||0;
    page.lastPlay?.focus({preventScroll:true});
  }
}
