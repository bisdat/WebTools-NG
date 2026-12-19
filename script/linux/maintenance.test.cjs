const assert = require('node:assert/strict')
const {history,activity,schedule} = require('../../src/components/modules/PMS/Butler/maintenance')
const rows = [
 'Butler: Adding new credits markers for 4201 items',
 'Completed credits detection for item 123 (success: 0, failures: 2)',
 'Butler: Scheduling deep analysis for: Film: A',
 'Do not include arbitrary log entries'
].map(s=>'Dec 19, 2026 06:07:41.123 [1] DEBUG - '+s).join('\n')
const h=history(rows)
assert.equal(h.latest,'Film: A')
assert.equal(h.candidates,4201)
assert.equal(h.events.length,3)
assert.equal(h.events[1].kind,'Failure')
assert.equal(history(rows+'\nDec 19, 2026 06:10:00.123 Butler: Done doing work.').latest,'')
assert.deepEqual(activity({MediaContainer:{size:0}}),[])
assert.throws(()=>activity({}))
assert.equal(activity({MediaContainer:{Activity:[{type:'butler',progress:0},{type:'other'}]}})[0].progress,0)
assert.equal(schedule({ButlerTasks:{ButlerTask:[{name:'DeepMediaAnalysis',enabled:true}]}},
  {MediaContainer:{Setting:[{id:'ButlerStartHour',value:0},{id:'ButlerEndHour',value:5}]}}).window,'00:00 – 05:00')
console.log('Maintenance parser checks passed')
