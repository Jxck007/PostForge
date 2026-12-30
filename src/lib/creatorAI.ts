import {providerRequest,type TextConnection} from './providers'
import type {Platform} from './social'
import {makePostPrompt,validateDraft,defaultBrief,type PostBrief,type SourceEvidence} from './postPrompt'
export async function generateCreatorDraft(connection:TextConnection,title:string,notes:string,platform:Platform,brief:PostBrief=defaultBrief,source?:SourceEvidence){
 const prompt=makePostPrompt(title,notes,platform,brief,source)
 const request=providerRequest(connection,prompt.system,prompt.user)
 const res=await fetch(request.url,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:request.headers as HeadersInit,body:JSON.stringify(request.body),signal:AbortSignal.timeout(60000)})
 if(!res.ok)throw Error('Provider request failed. Check key, model, quota and availability.')
 let data
 try{data=await res.json()}catch{throw Error('Provider returned an unreadable response. Your notes are unchanged.')}
 const raw=connection.provider==='gemini'?data?.candidates?.[0]?.content?.parts?.map((p:{text?:string})=>p.text||'').join(''):data?.choices?.[0]?.message?.content
 if(typeof raw!=='string'||raw.length>30000)throw Error('AI returned no usable draft.')
 let parsed:unknown
 try{parsed=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''))}catch{throw Error('AI did not return a valid draft. Try a starter or adjust your notes.')}
 return validateDraft(parsed,platform)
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
