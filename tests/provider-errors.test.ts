import {test} from 'node:test'
import assert from 'node:assert/strict'
import {retryDeadline,providerFailure,failureCode} from '../src/lib/providerErrors.ts'
import {generateCreatorDraft} from '../src/lib/creatorAI.ts'
const now=1798618000000
test('provider reset metadata, no invented countdown',()=>{
 assert.equal(retryDeadline(new Headers({'Retry-After':'42'}),now),now+42000)
 assert.equal(retryDeadline(new Headers({'X-RateLimit-Reset':String(now+60000)}),now),now+60000)
 assert.equal(retryDeadline(new Headers({'X-RateLimit-Reset':String((now+60000)/1000)}),now),now+60000)
 assert.equal(retryDeadline(new Headers({'X-RateLimit-Reset-Requests':'1m30s'}),now),now+90000)
 assert.equal(retryDeadline(new Headers({'X-Should-Retry':'false','Retry-After':'60'}),now),undefined)
 assert.equal(retryDeadline(new Headers(),now),undefined)
 assert.equal(providerFailure(401,new Headers()).title,'API key rejected')
 assert.equal(failureCode({code:'RESOURCE_EXHAUSTED'}),429)
})
test('even nonresponsive fetch or body is bounded and cancelled without retry',async()=>{
 const before=globalThis.fetch;let calls=0
 try{
 globalThis.fetch=async()=>{calls++;return new Promise(()=>{})}
 await assert.rejects(generateCreatorDraft({provider:'openrouter',key:'mock-key',model:'openrouter/free'},'test title','notes','linkedin',undefined,undefined,undefined,20),/within 1 seconds/)
 assert.equal(calls,1)
 const ac=new AbortController();const result=generateCreatorDraft({provider:'openrouter',key:'mock-key',model:'openrouter/free'},'test title','notes','linkedin',undefined,undefined,ac.signal);ac.abort()
 await assert.rejects(result,/brief is unchanged/)
 assert.equal(calls,2)
 globalThis.fetch=async()=>({ok:true,status:200,headers:new Headers(),json:()=>new Promise(()=>{})}) as Response
 await assert.rejects(generateCreatorDraft({provider:'openrouter',key:'mock-key',model:'openrouter/free'},'test title','notes','linkedin',undefined,undefined,undefined,20),/provider did not finish/)
 }finally{globalThis.fetch=before}
})
