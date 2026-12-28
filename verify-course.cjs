const core=require('./game/core.js')
const assert=require('node:assert/strict')
const course=core.courses.findIndex(c=>c.name==='Sui Shuffle')
assert.ok(course>=0,'Sui Shuffle course found')
function route(day,room,digest=core.base){
  return core.init(course,[digest,day,room].join('|')).list.map(({type,d,x})=>[type,d,x])
}
const first=route('2026-12-15','alpha')
assert.ok(first.length>0)
assert.deepEqual(first,route('2026-12-15','beta'))
assert.notDeepEqual(first,route('2026-12-16','alpha'))
// Vary only the digest using a synthetic input. This check never queries Mainnet.
const otherDigest=(core.base[0]==='A'?'B':'A')+core.base.slice(1)
assert.notDeepEqual(first,route('2026-12-15','alpha',otherDigest))
console.log('PASS: Sui Shuffle matches across rooms. Changing the UTC day or checkpoint changed the route.')
