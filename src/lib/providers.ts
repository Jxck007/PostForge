export const providers={
 openrouter:{name:'OpenRouter',host:'openrouter.ai',endpoint:'https://openrouter.ai/api/v1/chat/completions',model:'openrouter/free',keys:'https://openrouter.ai/settings/keys'},
 gemini:{name:'Google Gemini',host:'generativelanguage.googleapis.com',endpoint:'https://generativelanguage.googleapis.com/v1beta/models/',model:'',keys:'https://aistudio.google.com/apikey'},
 groq:{name:'Groq',host:'api.groq.com',endpoint:'https://api.groq.com/openai/v1/chat/completions',model:'openai/gpt-oss-120b',keys:'https://console.groq.com/keys'},
 cerebras:{name:'Cerebras',host:'api.cerebras.ai',endpoint:'https://api.cerebras.ai/v1/chat/completions',model:'',keys:'https://cloud.cerebras.ai/'},
 xai:{name:'xAI Grok',host:'api.x.ai',endpoint:'https://api.x.ai/v1/chat/completions',model:'',keys:'https://console.x.ai/'}
} as const
export type Provider=keyof typeof providers
export type TextConnection={provider:Provider;key:string;model:string}
export const validModel=(model:string)=>/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,150}$/.test(model)&&!model.includes('..')
export function providerRequest(connection:TextConnection,system:string,user:string):{url:string;headers:Record<string,string>;body:object}{
 const {provider,key,model}=connection
 if(!validModel(model))throw Error('Enter an exact model ID from your provider.')
 if(provider==='gemini'){
  // Gemini model names are URL segments, never arbitrary URLs.
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,150}$/.test(model))throw Error('Enter a Gemini model ID without models/ prefix.')
  return {url:providers.gemini.endpoint+encodeURIComponent(model)+':generateContent',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:{systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:3000}}}
 }
 return {url:providers[provider].endpoint,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:{model,messages:[{role:'system',content:system},{role:'user',content:user}],max_tokens:3000,...(provider==='openrouter'?{stream:false,response_format:{type:'json_object'},provider:{allow_fallbacks:false,require_parameters:true,max_price:{prompt:0,completion:0}}}:{})}}
}
