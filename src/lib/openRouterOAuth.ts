// OpenRouter's documented OAuth PKCE flow uses a single-use code to mint a user-funded API key.
// No app-managed token persistence, third-party auth proxy or refresh.
export const CALLBACK_PATH='/oauth/openrouter'
export const PENDING_KEY='postforge.openrouter.pkce'
export const MAX_AGE_MS=10*60*1000
const AUTH_URL='https://openrouter.ai/auth'
const EXCHANGE_URL='https://openrouter.ai/api/v1/auth/keys'
type Pending={state:string;verifier:string;createdAt:number;callback:string}
export type CallbackAttempt={kind:'none'}|{kind:'error';message:string}|{kind:'exchange';code:string;verifier:string}
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>
const base64url=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const random=()=>base64url(crypto.getRandomValues(new Uint8Array(32)))
const validPKCE=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v)
const validCode=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=4096&&/^[!-~]+$/.test(v)
export function validInferenceKey(v:unknown):v is string{return typeof v==='string'&&v.length>=8&&v.length<=512&&/^[A-Za-z0-9_.-]+$/.test(v)}
export function clearPending(storage:StorageLike){try{storage.removeItem(PENDING_KEY)}catch{/* storage can be unavailable */}}
function safeOrigin(origin:string){
 const parsed=new URL(origin)
 if(parsed.origin!==origin||!(parsed.protocol==='https:'||(parsed.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(parsed.hostname))))throw Error('OpenRouter sign-in needs HTTPS or localhost.')
 return parsed.origin
}
function validPending(raw:string|null):Pending|null{
 if(!raw)return null
 try{const p=JSON.parse(raw) as Partial<Pending>;return validPKCE(p.state)&&validPKCE(p.verifier)&&typeof p.createdAt==='number'&&Number.isFinite(p.createdAt)&&typeof p.callback==='string'?p as Pending:null}catch{return null}
}
export async function createAuthorization(origin:string,storage:StorageLike,now=Date.now()):Promise<string>{
 const callback=safeOrigin(origin)+CALLBACK_PATH
 if(!crypto.subtle)throw Error('Secure browser cryptography is unavailable.')
 const state=random(),verifier=random()
 const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
 const auth=new URL(AUTH_URL)
 auth.search=new URLSearchParams({callback_url:callback,code_challenge:challenge,code_challenge_method:'S256',state,key_label:'PostForge studio',expiration:'1-hour',limit:'1.00'}).toString()
 storage.setItem(PENDING_KEY,JSON.stringify({state,verifier,createdAt:now,callback} satisfies Pending))
 return auth.toString()
}
// Consume before validation: success, failure, denial and replay all require a fresh authorization.
export function consumeCallback(url:URL,storage:StorageLike,now=Date.now()):CallbackAttempt{
 const p=url.searchParams
 const looksLikeCallback=url.pathname===CALLBACK_PATH||['code','state','access_token','id_token','key'].some(key=>p.has(key))
 if(!looksLikeCallback){
  try{const previous=validPending(storage.getItem(PENDING_KEY));if(previous&&(now-previous.createdAt>MAX_AGE_MS||now<previous.createdAt))clearPending(storage)}catch{/* best effort */}
  return {kind:'none'}
 }
 let pending:Pending|null=null
 try{pending=validPending(storage.getItem(PENDING_KEY));storage.removeItem(PENDING_KEY)}catch{return {kind:'error',message:'OpenRouter sign-in storage is unavailable. Start again.'}}
 if(url.pathname!==CALLBACK_PATH||url.hash)return {kind:'error',message:'Invalid OpenRouter callback. Start again.'}
 if(p.has('error'))return {kind:'error',message:'OpenRouter sign-in was declined or failed. Try again if you want to connect.'}
 if([...p.keys()].some(key=>!['code','state'].includes(key))||p.getAll('code').length!==1||p.getAll('state').length!==1)return {kind:'error',message:'Invalid OpenRouter callback. Start again.'}
 const state=p.get('state'),code=p.get('code')
 if(!pending||!validPKCE(state)||!validCode(code)||state!==pending.state||pending.callback!==url.origin+CALLBACK_PATH||now<pending.createdAt||now-pending.createdAt>MAX_AGE_MS)return {kind:'error',message:'OpenRouter sign-in expired or could not be verified. Start again.'}
 try{safeOrigin(url.origin)}catch{return {kind:'error',message:'OpenRouter callback requires a secure origin.'}}
 return {kind:'exchange',code,verifier:pending.verifier}
}
export async function exchangeCallback(attempt:Extract<CallbackAttempt,{kind:'exchange'}>,signal?:AbortSignal):Promise<string>{
 // No auth token, account cookie, log output or automatic retry; redirect errors are rejected.
 const res=await fetch(EXCHANGE_URL,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',body:JSON.stringify({code:attempt.code,code_verifier:attempt.verifier,code_challenge_method:'S256'}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(25000)]):AbortSignal.timeout(25000)})
 if(!res.ok)throw Error('OpenRouter could not complete sign-in. Start a fresh connection.')
 let data:unknown
 try{data=await res.json()}catch{throw Error('OpenRouter returned an invalid sign-in response.')}
 const key=data&&typeof data==='object'&&'key'in data?data.key:null
 if(!validInferenceKey(key))throw Error('OpenRouter returned an invalid key.')
 return key
}
// One-shot module bridge strips the callback URL before React/router mounts. The code and
// verifier never appear in React props or persistent storage after consumption.
let prepared:CallbackAttempt={kind:'none'}
export function captureCallback(){
 const url=new URL(window.location.href)
 const looksLikeCallback=url.pathname===CALLBACK_PATH||['code','state','access_token','id_token','key'].some(key=>url.searchParams.has(key))
 if(looksLikeCallback){
  try{window.history.replaceState(null,'','/settings')}catch{prepared={kind:'error',message:'Could not safely clear the callback URL.'};return}
 }
 try{prepared=consumeCallback(url,window.sessionStorage)}catch{if(looksLikeCallback)prepared={kind:'error',message:'OpenRouter sign-in storage is unavailable.'}}
}
export function takeCallback():CallbackAttempt{const current=prepared;prepared={kind:'none'};return current}
