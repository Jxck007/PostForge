import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createAuthorization,consumeCallback,exchangeCallback,PENDING_KEY,CALLBACK_PATH,MAX_AGE_MS,clearPending} from '../src/lib/openRouterOAuth.ts'
class MemoryStorage{
 map=new Map<string,string>()
 getItem(k:string){return this.map.get(k)??null}
 setItem(k:string,v:string){this.map.set(k,v)}
 removeItem(k:string){this.map.delete(k)}
}
const origin='https://postforge.example', now=1800000000000
async function pending(){
 const store=new MemoryStorage(),auth=new URL(await createAuthorization(origin,store,now))
 const saved=JSON.parse(store.getItem(PENDING_KEY)!)
 return {store,auth,saved,url:new URL(origin+CALLBACK_PATH+'?code=mock-code&state='+saved.state)}
}
test('PKCE secure state, S256 and limited user-controlled defaults',async()=>{
 const {auth,saved,store}=await pending()
 assert.equal(auth.origin,'https://openrouter.ai')
 assert.equal(auth.pathname,'/auth')
 assert.equal(auth.searchParams.get('callback_url'),origin+CALLBACK_PATH)
 assert.equal(auth.searchParams.get('code_challenge_method'),'S256')
 assert.equal(auth.searchParams.get('state'),saved.state)
 assert.equal(auth.searchParams.get('code_challenge'),createHash('sha256').update(saved.verifier).digest('base64url'))
 assert.equal(auth.searchParams.get('expiration'),'1-hour')
 assert.equal(auth.searchParams.get('limit'),'1.00')
 assert.match(saved.state,/^[A-Za-z0-9_-]{43}$/)
 assert.match(saved.verifier,/^[A-Za-z0-9_-]{43}$/)
 assert.notEqual(saved.verifier,saved.state)
 assert.equal(auth.href.includes(saved.verifier),false)
 assert.equal(store.map.size,1)
 const next=await pending();assert.notEqual(next.saved.state,saved.state)
 await assert.rejects(createAuthorization('http://insecure.example',store,now),/HTTPS/)
})
test('callback accepts only matching state then consumes attempt and rejects replay',async()=>{
 const {store,url,saved}=await pending()
 assert.deepEqual(consumeCallback(url,store,now+1),{kind:'exchange',code:'mock-code',verifier:saved.verifier})
 assert.equal(store.getItem(PENDING_KEY),null)
 assert.equal(consumeCallback(url,store,now+2).kind,'error')
})
test('callback rejects missing stale mismatched duplicated state, denied and wrong path',async()=>{
 for(const mode of ['missing','stale','mismatch','duplicate','denied','wrong-path','token','fragment','future','missing-code']){
  const {store,url}=await pending()
  if(mode==='missing')url.searchParams.delete('state')
  if(mode==='mismatch')url.searchParams.set('state','a'.repeat(43))
  if(mode==='duplicate')url.searchParams.append('state',url.searchParams.get('state')!)
  if(mode==='denied'){url.search='?error=access_denied'}
  if(mode==='wrong-path')url.pathname='/dashboard'
  if(mode==='token')url.searchParams.set('access_token','invalid')
  if(mode==='fragment')url.hash='unexpected'
  if(mode==='missing-code')url.searchParams.delete('code')
  const at=mode==='stale'?now+MAX_AGE_MS+1:mode==='future'?now-1:now+1
  assert.equal(consumeCallback(url,store,at).kind,'error',mode)
  assert.equal(store.getItem(PENDING_KEY),null,mode)
 }
 const {store}=await pending();clearPending(store);assert.equal(store.getItem(PENDING_KEY),null)
})
test('exchange is once, direct to provider, no cookies or token storage',async t=>{
 const {store,url}=await pending(),attempt=consumeCallback(url,store,now+1)
 assert.equal(attempt.kind,'exchange');if(attempt.kind!=='exchange')throw Error()
 const mocked=t.mock.method(globalThis,'fetch',async(endpoint,init)=>{
  assert.equal(String(endpoint),'https://openrouter.ai/api/v1/auth/keys')
  assert.equal(init.credentials,'omit');assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');assert.equal(init.referrerPolicy,'no-referrer')
  assert.deepEqual(JSON.parse(init.body),{code:'mock-code',code_verifier:attempt.verifier,code_challenge_method:'S256'})
  assert.equal(init.headers.Authorization,undefined)
  return new Response(JSON.stringify({key:'mock-issued-inference-key'}))
 })
 assert.equal(await exchangeCallback(attempt),'mock-issued-inference-key')
 assert.equal(mocked.mock.callCount(),1);assert.equal(store.map.size,0)
})
test('exchange failure and malformed result do not retry',async t=>{
 const attempt={kind:'exchange' as const,code:'mock-code',verifier:'a'.repeat(43)}
 const mocked=t.mock.method(globalThis,'fetch',async()=>new Response('unavailable',{status:403}))
 await assert.rejects(exchangeCallback(attempt),/complete sign-in/)
 assert.equal(mocked.mock.callCount(),1)
 mocked.mock.mockImplementation(async()=>new Response(JSON.stringify({key:'not a valid key'})))
 await assert.rejects(exchangeCallback(attempt),/invalid key/)
 assert.equal(mocked.mock.callCount(),2)
})
