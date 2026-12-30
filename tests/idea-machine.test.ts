import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generateIdeas, normalizeIdeas, sampleIdeas } from '../public/idea-machine/core.js'
const brief={type:'film',topic:'A midnight train',audience:'Film enthusiasts'}
test('sample is labelled and distinguishes song and film',()=>{
  const f=sampleIdeas(brief)
  const s=sampleIdeas({...brief,type:'song'})
  assert.equal(f.mode,'sample')
  assert.match(f.titles[0],/Short film/)
  assert.match(s.titles[0],/Song release/)
  assert.throws(()=>sampleIdeas({...brief,topic:''}),/Enter a song/)
})
test('validate structured result, reject missing/duplicate titles and normalize hashtags',()=>{
  assert.throws(()=>normalizeIdeas({titles:['a','A','c'],description:'desc',hashtags:['#tag']}),/distinct/)
  assert.throws(()=>normalizeIdeas({titles:['a','b','c'],description:'desc',hashtags:[]}),/missing/)
  assert.deepEqual(normalizeIdeas({titles:['a','b','c'],description:'desc',hashtags:['#Film','film','indie film']}),{mode:'ai',titles:['a','b','c'],description:'desc',hashtags:['#Film','#indiefilm']})
})
test('timeout even when response body stalls, no retry',async()=>{
  let calls=0
  const fetcher=async()=>{calls++;return {ok:true,json:()=>new Promise(()=>{})}}
  await assert.rejects(generateIdeas('test-fake-key',brief,{timeout:30,fetcher}),/timed out/)
  assert.equal(calls,1)
})
