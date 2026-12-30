import {ProviderError,providerFailure,failureCode,networkFailure} from './providerErrors.ts'
export type ImageModel={id:string;name:string;free:boolean}
const ROOT='https://openrouter.ai/api/v1/images'
const record=(v:unknown):Record<string,unknown>|null=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:null
const modalities=(v:unknown,name:string)=>Array.isArray(v)&&v.some(x=>x===name||record(x)?.type===name)
export function parseImageModels(value:unknown):ImageModel[]{
 const data=record(value)?.data
 if(!Array.isArray(data))throw Error('Image model list is unavailable.')
 const unique=new Map<string,ImageModel>()
 for(const item of data){
  const row=record(item),arch=record(row?.architecture)
  if(!row||typeof row.id!=='string'||!/^[-\w.]+\/[-\w.:]+$/.test(row.id))continue
  if(!(modalities(arch?.input_modalities,'text')||modalities(row.input_modalities,'text'))||!(modalities(arch?.output_modalities,'image')||modalities(row.output_modalities,'image')))continue
  const refs=record(record(row.supported_parameters)?.input_references)
  const imageInput=Array.isArray(row.input_modalities)?row.input_modalities.map(record).find(v=>v?.type==='image'):null
  const imageRefs=record(record(imageInput?.supported_inputs)?.references)
  if((typeof refs?.min==='number'&&refs.min>0)||(typeof imageRefs?.min==='number'&&imageRefs.min>0))continue
  unique.set(row.id,{id:row.id,name:typeof row.name==='string'?row.name.slice(0,120):row.id,free:row.id.endsWith(':free')})
 }
 return [...unique.values()].sort((a,b)=>Number(b.free)-Number(a.free)||a.name.localeCompare(b.name))
}
export async function getImageModels():Promise<ImageModel[]>{
 const response=await fetch(ROOT+'/models',{signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw Error('Image model list unavailable. Try templates instead.')
 return parseImageModels(await response.json())
}
export function rasterDataUri(value:unknown):string{
 const data=record(value)?.data
 if(!Array.isArray(data)||data.length!==1)throw Error('Image provider did not return one image.')
 const first=record(data[0]),b64=first?.b64_json
 if(typeof b64!=='string'||b64.length>12*1024*1024||b64.length<16||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))throw Error('Image provider returned invalid or oversized image data.')
 let magic:string
 try{magic=atob(b64.slice(0,24))}catch{throw Error('Image provider returned invalid image data.')}
 const mime=magic.startsWith('\x89PNG\r\n\x1a\n')?'image/png':magic.startsWith('\xff\xd8\xff')?'image/jpeg':magic.startsWith('RIFF')&&magic.slice(8,12)==='WEBP'?'image/webp':''
 if(!mime||(typeof first?.media_type==='string'&&first.media_type!==mime))throw Error('Use a PNG, JPEG or WebP image model.')
 return 'data:'+mime+';base64,'+b64
}
export async function requestImage(key:string,modelId:string,models:ImageModel[],prompt:string,paidConsent:boolean){
 if(!key.trim())throw Error('Add your OpenRouter key in Settings.')
 const model=models.find(m=>m.id===modelId)
 if(!model)throw Error('Select a text-to-image model from the live list.')
 if(!model.id.endsWith(':free')&&!paidConsent)throw Error('Confirm potential charges before generating.')
 const clean=prompt.trim().slice(0,3500)
 if(!clean)throw Error('Enter a prompt.')
 let response:Response
 try{response=await fetch(ROOT,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:model.id,prompt:clean,n:1,response_format:'b64_json',provider:{allow_fallbacks:false}}),signal:AbortSignal.timeout(120000)})}catch(e){if(e instanceof Error&&e.name==='TimeoutError')throw new ProviderError('Image timed out','Image provider did not finish within two minutes. No automatic retry was sent.');throw networkFailure(e)}
 if(!response.ok){const failure=providerFailure(response.status,response.headers);throw new ProviderError(failure.title,'Image generation failed ('+response.status+'). '+failure.message,failure.retryAt)}
 const result=await response.json()
 if(record(result)?.error)throw providerFailure(failureCode(record(result)?.error),response.headers)
 const dataUri=rasterDataUri(result)
 return dataUri
}
