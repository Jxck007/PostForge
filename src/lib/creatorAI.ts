import {ProviderError,providerFailure,failureCode,networkFailure} from './providerErrors.ts'
import {providerRequest,type TextConnection} from './providers.ts'
import type {Platform} from './social.ts'
import {makePostPrompt,validateDraft,defaultBrief,type PostBrief,type SourceEvidence} from './postPrompt.ts'
export const GENERATION_TIMEOUT_MS=45000
export async function generateCreatorDraft(connection:TextConnection,title:string,notes:string,platform:Platform,brief:PostBrief=defaultBrief,source?:SourceEvidence,signal?:AbortSignal,timeout=GENERATION_TIMEOUT_MS){
 const controller=new AbortController()
 let timer:ReturnType<typeof setTimeout>|undefined
 let abort:()=>void=()=>{}
 try{
  return await Promise.race([
   new Promise<never>((_,reject)=>{
    abort=()=>{controller.abort();reject(new ProviderError('Generation cancelled','Your brief is unchanged.'))}
    if(signal?.aborted){abort();return}
    signal?.addEventListener('abort',abort,{once:true})
    timer=setTimeout(()=>{controller.abort();reject(new ProviderError('Generation timed out','The provider did not finish within '+Math.ceil(timeout/1000)+' seconds. Your notes are unchanged. No automatic retry was sent.'))},timeout)
   }),
   (async()=>{
    if(signal?.aborted)throw new ProviderError('Generation cancelled','Your brief is unchanged.')
    const prompt=makePostPrompt(title,notes,platform,brief,source)
    const request=providerRequest(connection,prompt.system,prompt.user)
    let res:Response
    try{res=await fetch(request.url,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:request.headers as HeadersInit,body:JSON.stringify(request.body),signal:controller.signal})}
    catch(error){throw networkFailure(error)}
    if(!res.ok)throw providerFailure(res.status,res.headers)
    let data
    try{data=await res.json()}catch{throw new ProviderError('Invalid response','Provider returned an unreadable response. Your notes are unchanged.')}
    const choice=data?.choices?.[0]
    if(data?.error||choice?.error||choice?.finish_reason==='error')throw providerFailure(failureCode(data?.error||choice?.error),res.headers)
    if(choice?.finish_reason==='length'||data?.candidates?.[0]?.finishReason==='MAX_TOKENS')throw new ProviderError('Response incomplete','The model reached its output limit. Shorten your brief or choose a starter. Your notes are unchanged.')
    if(choice?.message?.refusal||choice?.finish_reason==='content_filter'||data?.promptFeedback?.blockReason)throw new ProviderError('Request not completed','The provider declined to generate a draft. Your notes are unchanged.')
    const content=choice?.message?.content
    const raw=connection.provider==='gemini'?(Array.isArray(data?.candidates?.[0]?.content?.parts)?data.candidates[0].content.parts.filter((p:{thought?:boolean})=>!p.thought).map((p:{text?:string})=>p.text||'').join(''):''):
      typeof content==='string'?content:Array.isArray(content)?content.filter((p:{type?:string; text?:unknown})=>p?.type==='text'&&typeof p.text==='string').map((p:{text:string})=>p.text).join(''):''
    if(!raw.trim()||raw.length>30000)throw new ProviderError('Empty response','AI returned no usable draft. Your notes are unchanged. Try again manually or create a starter.')
    let parsed:unknown
    try{parsed=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))}catch{throw new ProviderError('Invalid draft','AI did not return a valid draft. Try a starter or adjust your notes.')}
    try{return validateDraft(parsed,platform)}catch(error){throw new ProviderError('Draft rejected',error instanceof Error?error.message:'AI returned an invalid draft.')}
   })()
  ])
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
export async function generateVideoDraft(apiKey:string,topic:string,audience:string){
 const res=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:'openrouter/free',messages:[{role:'system',content:'Return JSON only: titles (three different strings), description (string), hashtags (array of strings). Use only provided topic and audience. No fabricated claims.'},{role:'user',content:JSON.stringify({topic,audience})}]}),signal:AbortSignal.timeout(60000)})
 if(!res.ok)throw Error('Free AI request failed.')
 const raw=(await res.json())?.choices?.[0]?.message?.content
 if(typeof raw!=='string')throw Error('AI returned no draft.')
 const obj=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))
 if(!Array.isArray(obj.titles)||obj.titles.length!==3||new Set(obj.titles).size!==3||!obj.titles.every((t:unknown)=>typeof t==='string'&&t.trim())||typeof obj.description!=='string'||!obj.description.trim()||!Array.isArray(obj.hashtags))throw Error('Incomplete AI draft.')
 return {mode:'ai' as const,titles:obj.titles.map((t:string)=>t.slice(0,100)),description:obj.description.slice(0,5000),hashtags:obj.hashtags.filter((t:unknown)=>typeof t==='string').slice(0,12).map((t:string)=>t.slice(0,60))}
}
