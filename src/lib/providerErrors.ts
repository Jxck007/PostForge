export class ProviderError extends Error {
 title:string
 retryAt?:number
 constructor(title:string,message:string,retryAt?:number){super(message);this.name='ProviderError';this.title=title;this.retryAt=retryAt}
}
const noRetry=' No automatic retry was sent.'
const duration=(value:string|null):number|undefined=>{
 if(!value||!/^\d+(?:\.\d+)?(?:ms|s|m|h)(?:\d+(?:\.\d+)?(?:ms|s|m|h))*$/.test(value))return undefined
 const units:Record<string,number>={ms:1,s:1000,m:60000,h:3600000}
 return [...value.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h)/g)].reduce((total,m)=>total+Number(m[1])*units[m[2]],0)
}
export function retryDeadline(headers:Headers,now=Date.now()):number|undefined{
 if(headers.get('X-Should-Retry')==='false')return undefined
 const retry=headers.get('Retry-After')
 if(retry){
  const result=/^\d+(?:\.\d+)?$/.test(retry)?now+Number(retry)*1000:Date.parse(retry)
  if(Number.isFinite(result)&&result>now)return result
 }
 const reset=headers.get('X-RateLimit-Reset')
 if(reset&&/^\d+$/.test(reset)){
  const stamp=Number(reset),ms=stamp>=1e12?stamp:stamp>=1e9?stamp*1000:0
  if(ms>now&&Number.isFinite(ms))return ms
 }
 const waits=['X-RateLimit-Reset-Requests','X-RateLimit-Reset-Tokens'].map(h=>duration(headers.get(h))||0)
 const wait=Math.max(...waits)
 return wait>0&&Number.isFinite(wait)?now+wait:undefined
}
export function providerFailure(status:number,headers:Headers):ProviderError{
 switch(status){
 case 401:return new ProviderError('API key rejected','Your key may have expired or been revoked. Reconnect in Settings.'+noRetry)
 case 403:return new ProviderError('Access blocked','Your provider rejected access, permissions, or a budget limit. Check your key and account settings.'+noRetry)
 case 402:return new ProviderError('Credit or budget limit','Your provider reports a credit or spending limit. Check your account; The app will not switch to paid inference.'+noRetry,retryDeadline(headers))
 case 429:return new ProviderError('Rate limit reached','Your provider is limiting requests. '+(retryDeadline(headers)?'Wait until the indicated reset before trying again.':'No reset time was supplied to the browser. Check your provider quota.')+noRetry,retryDeadline(headers))
 case 400:return new ProviderError('Request rejected','The provider rejected the request or model parameters. Check the model in Settings.'+noRetry)
 case 404:return new ProviderError('Model unavailable','The requested model or route is not available. Check the model ID.'+noRetry)
 default:return new ProviderError('Provider unavailable','Provider request failed. Your notes are unchanged.'+noRetry,status===503?retryDeadline(headers):undefined)
 }
}
export function failureCode(raw:unknown):number{
 if(!raw||typeof raw!=='object')return 502
 const e=raw as Record<string,unknown>
 const code=typeof e.code==='number'?e.code:typeof e.status==='number'?e.status:typeof e.code==='string'&&/^\d{3}$/.test(e.code)?Number(e.code):0
 if(code>=400&&code<=599)return code
 const name=String(e.code||e.type||e.status||'').toLowerCase()
 if(['unauthenticated','invalid_api_key','authentication_error'].includes(name))return 401
 if(['resource_exhausted','rate_limit_exceeded','rate_limit_error'].includes(name))return 429
 if(['permission_denied','permission_error'].includes(name))return 403
 if(['payment_required','insufficient_quota'].includes(name))return 402
 return 502
}
export function networkFailure(error:unknown):ProviderError{
 return error instanceof ProviderError?error:new ProviderError('Connection failed','Could not reach your provider. Check your network or browser restrictions (CORS), then try again.'+noRetry)
}
