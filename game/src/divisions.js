// Use the same tiers and server order as the ranked race results.
function rankSparkles(tier){
  return tier>=4?'<i aria-hidden="true" class="skySparks"></i><i aria-hidden="true" class="mistEdge"></i>':'';
}
function seasonBoard(result){
  const rp=profile.rp||0, tier=Club.division(rp), step=Club.ladder(rp);
  const summit=rp>=Club.summit;
  const progress=summit?100:100*(rp-step.floor)/(step.next-step.floor);
  const position=result.my?'#'+fmt(result.my):'Unranked';
  const goal=summit?'Win a ranked race for one more star':fmt(step.next-rp)+' RP to '+Club.ladder(step.next).title;
  const rankPath=Club.divisions.map(([name,start,tint],i)=>
    '<div style="--rankInk:'+tint+'"'+(tier===i?' aria-current="step"':'')+'>'+crest(i)+'<b>'+name+'</b><small>'+(summit&&i!==tier?'':rankScoreLabel(start))+'</small></div>'
  ).join('');
  return '<div class="peakBoard">'+
    '<section class="peakSky rankBand band'+tier+'" style="--rankInk:'+Club.divisions[tier][2]+'">'+
    rankSparkles(tier)+'<div class="peakDate"><b>'+seasonName(profile.cycle)+' &nbsp;·&nbsp; '+seasonRemaining(result.day)+'</b><span>'+position+'</span></div>'+
    '<div class="peakInfo">'+crest(tier)+'<div><strong>'+step.title+'</strong><b>'+rankScoreLabel(rp)+'</b>'+
    '<div class="peakProgress"><i style="width:'+progress+'%"></i></div><small>'+goal+'</small></div></div></section>'+
    '<div class="peakHeader"><strong>Standings</strong><span>Score</span></div>'+
    '<div class="peakRiders">'+(result.rows.map(standingTile).join('')||'<p class="sub">The first ranked finish will appear here.</p>')+'</div>'+
    '<strong class="peakGuide">Rank guide</strong><div class="peakPath">'+rankPath+'</div>'+
    (summit?'<p class="peakRules">A ranked win earns one Summit star.</p></div>':'<p class="peakRules">Solo finishes earn 18, 12, 8, 4 or 2 RP in order. In multiplayer the top three earn 18, 12 or 8 RP. Fourth and fifth lose 4 and 6 RP plus a higher-rank penalty from Gold up. Out costs 2 PTS and '+Club.outLoss[tier]+' RP at your rank, down to zero. At Summit, win a ranked race for one star.</p></div>');
}
function standingTile(p,i){
  const rp=p.rp||0, tier=Club.division(rp), mine=p.id===profile.code;
  const place=i+1, mark=place<4?' medal'+place:'';
  const rank=Club.ladder(rp).title;
  return '<button class="peakRow rankBand band'+tier+mark+(mine?' personalRank':'')+'" data-a="person-'+p.id+'" style="--rankInk:'+Club.divisions[tier][2]+'">'+
    '<span class="peakPlace">'+place+'</span>'+framed(p)+
    '<span class="peakName"><b>'+riderName(p)+'</b><small>'+rank+'</small></span>'+crest(tier)+
    '<span class="peakScore">'+(rp>=Club.summit?fmt(Club.stars(rp))+'<small>★</small>':fmt(rp)+'<small>RP</small>')+'</span></button>';
}
