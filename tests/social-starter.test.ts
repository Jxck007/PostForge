import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shortStarter} from '../src/lib/socialStarter.ts'
test('short X and Threads offline starters fit their character limits',()=>{
 for(const [platform,limit] of [['x',280],['threads',500]] as const){
  const draft=shortStarter(platform,'A long title about an honest project '.repeat(15),'Reliable testing and measured observations. '.repeat(50),['#Linux','#Testing','#BuildInPublic'])
  assert.ok(Array.from(draft.caption+'\n\n'+draft.hashtags.join(' ')).length<=limit)
  assert.ok(draft.caption.includes('…'))
  assert.deepEqual(draft.hashtags,['#Linux','#Testing'])
 }
})
