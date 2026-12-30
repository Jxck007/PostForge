export const endpoint='https://openrouter.ai/api/v1/chat/completions'
export const defaultModel='openrouter/free'
export class IdeaError extends Error{
  constructor(message,retryAt=null){super(message);this.name='IdeaError';this.retryAt=retryAt}
}
const clean=(value,max)=>String(value??'').trim().slice(0,max)
export const validKey=key=>typeof key==='string'&&/^[A-Za-z0-9_.-]{8,512}$/.test(key)
export function validateBrief(brief){
  const topic=clean(brief.topic,300),audience=clean(brief.audience,120)
  if(!topic||!['song','film'].includes(brief.type))throw new IdeaError('Enter a song or short film topic.')
  return {type:brief.type,topic,audience}
}
export function sampleIdeas(brief){
  const {type,topic,audience}=validateBrief(brief)
  const subject=topic.length>65?topic.slice(0,62)+'…':topic
  const words=topic.match(/[\p{L}\p{N}]+/gu)||[]
  const tags=[...new Set(words.filter(w=>w.length>3).slice(0,4).map(w=>'#'+w)),'#'+(type==='song'?'IndieMusic':'ShortFilm')]
  const titles=type==='song'?[subject+' | Song release',subject+' — a listening session','Behind the song: '+subject]:[subject+' | Short film',subject+' — a film introduction','Behind the film: '+subject]
  return {mode:'sample',titles:titles.map(t=>t.slice(0,100)),description:(type==='song'?'Listen to a song':'Watch a short film')+' based on the idea: '+topic+'.'+(audience?' Created for '+audience+'.':'')+'\n\nAdd the real release date, creative credits and links before publishing.',hashtags:tags}
}
export function normalizeIdeas(raw){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.titles)||raw.titles.length!==3||typeof raw.description!=='string'||!Array.isArray(raw.hashtags))throw new IdeaError('The model returned an incomplete package. Try again or use an example.')
  const titles=raw.titles.map(t=>typeof t==='string'?clean(t,100):'')
  if(titles.some(t=>!t)||new Set(titles.map(t=>t.toLowerCase())).size!==3)throw new IdeaError('The model did not return three distinct titles. Try again.')
  const description=clean(raw.description,5000)
  const seen=new Set(),hashtags=[]
  for(const h of raw.hashtags){
    if(typeof h!=='string')continue
    const slug=h.trim().replace(/^#/,'').replace(/[^\p{L}\p{N}_]/gu,'').slice(0,58),tag='#'+slug
    if(slug&&!seen.has(tag.toLowerCase())){seen.add(tag.toLowerCase());hashtags.push(tag)}
    if(hashtags.length>=10)break
  }
  if(!description||!hashtags.length)throw new IdeaError('The generated package is missing a description or hashtags. Try again.')
  return {mode:'ai',titles,description,hashtags}
}
const retryAt=headers=>{
  const v=headers.get('Retry-After')
  if(!v)return null
  const now=Date.now(),time=/^\d+$/.test(v)?now+Number(v)*1000:Date.parse(v)
  return Number.isFinite(time)&&time>now?time:null
}
function responseError(code,headers){
  const c=String(code)
  if(c==='401')return new IdeaError('API key rejected. Check, reconnect or revoke it at OpenRouter.')
  if(c==='402'||c==='403')return new IdeaError('Provider budget or access denied. Check your key and account. No paid fallback was used.')
  if(c==='429')return new IdeaError('Free model rate limit reached. Try again later; no automatic retry.',retryAt(headers))
  if(c==='400'||c==='404')return new IdeaError('The provider rejected the free model route or JSON parameters. No paid fallback was used.')
  return new IdeaError('Provider unavailable. Your brief is unchanged. Try again manually.')
}
export async function generateIdeas(key,brief,{signal,timeout=45000,fetcher=fetch}={}){
  if(!validKey(key))throw new IdeaError('Connect a limited OpenRouter key first.')
  const data=validateBrief(brief),controller=new AbortController()
  let timer,aborted
  try{
    return await Promise.race([
      new Promise((_,reject)=>{
        aborted=()=>{controller.abort();reject(new IdeaError('Generation cancelled. Your brief is unchanged.'))}
        if(signal?.aborted)return aborted()
        signal?.addEventListener('abort',aborted,{once:true})
        timer=setTimeout(()=>{controller.abort();reject(new IdeaError('Generation timed out. Your brief is unchanged; no automatic retry.'))},timeout)
      }),
      (async()=>{
        if(signal?.aborted)throw new IdeaError('Generation cancelled. Your brief is unchanged.')
        const prompt='Create YouTube release copy for a song or short film. Return one JSON object with titles (exactly three distinct, concise title strings), description (plain text, max 1500 characters), hashtags (3-8 relevant tag strings). Use supplied topic and audience only. Do not invent release dates, cast, artists, awards, views, release links or credits. Do not imply that a video or song already exists. Write clean copy for a studio to review, without hype or clickbait.'
        let response
        try{
          response=await fetcher(endpoint,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal,body:JSON.stringify({model:defaultModel,messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify(data)}],stream:false,max_tokens:1500,response_format:{type:'json_object'},provider:{allow_fallbacks:false,require_parameters:true,max_price:{prompt:0,completion:0}}})})
        }catch(error){if(controller.signal.aborted)throw new IdeaError('Generation interrupted. Your brief is unchanged.');throw new IdeaError('Could not reach OpenRouter. Check your connection and browser restrictions.')}
        if(!response.ok)throw responseError(response.status,response.headers)
        let payload
        try{payload=await response.json()}catch{throw new IdeaError('Provider returned an unreadable response. Try again.')}
        const choice=payload?.choices?.[0]
        if(payload?.error||choice?.error||choice?.finish_reason==='error')throw responseError(payload?.error?.code??choice?.error?.code,response.headers)
        if(choice?.finish_reason==='length'||choice?.finish_reason==='content_filter'||choice?.message?.refusal)throw new IdeaError('The provider returned an incomplete or declined draft. Try again manually.')
        const raw=choice?.message?.content
        if(typeof raw!=='string'||!raw.trim()||raw.length>30000)throw new IdeaError('No usable model response. Your brief is unchanged.')
        let parsed
        try{parsed=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))}catch{throw new IdeaError('The model did not return valid JSON. Try again.')}
        return normalizeIdeas(parsed)
      })()
    ])
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',aborted)}
}
