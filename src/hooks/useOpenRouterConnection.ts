import {useEffect,useRef,useState} from 'react'
import {clearPending,createAuthorization,exchangeCallback,takeCallback,validInferenceKey} from '../lib/openRouterOAuth'
type Method='manual'|'oauth'|null
export function useOpenRouterConnection(){
 const [apiKey,setApiKey]=useState(''),[method,setMethod]=useState<Method>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const operation=useRef(0),controller=useRef<AbortController|null>(null),starting=useRef(false)
 function cancel(){operation.current++;controller.current?.abort();controller.current=null}
 useEffect(()=>{
  const attempt=takeCallback()
  if(attempt.kind==='none')return
  if(attempt.kind==='error'){setNotice(attempt.message);return}
  const token=++operation.current,abort=new AbortController();controller.current=abort;setBusy(true);setNotice('Connecting your OpenRouter key…')
  void exchangeCallback(attempt,abort.signal).then(key=>{
   if(operation.current!==token)return
   setApiKey(key);setMethod('oauth');setNotice('OpenRouter connected for this tab.')
  }).catch(()=>{if(operation.current===token)setNotice('Could not complete OpenRouter sign-in. Start a fresh connection.')}).finally(()=>{
   if(operation.current===token){setBusy(false);controller.current=null}
  })
  // StrictMode intentionally replays effects: the pending attempt was consumed once above.
 },[])
 async function connect(){
  if(busy||starting.current)return
  starting.current=true
  cancel();const token=operation.current;setBusy(true);setNotice('')
  try{
   const url=await createAuthorization(window.location.origin,window.sessionStorage)
   if(operation.current!==token){clearPending(window.sessionStorage);return}
   window.location.assign(url)
  }catch{if(operation.current===token){setBusy(false);setNotice('Could not start OpenRouter sign-in. Use HTTPS or localhost with session storage enabled.');try{clearPending(window.sessionStorage)}catch{/* unavailable */}}}
  finally{starting.current=false}
 }
 function manual(key:string){
  const cleaned=key.trim()
  if(!validInferenceKey(cleaned)){setNotice('Enter a valid limited OpenRouter inference key without spaces.');return false}
  cancel();try{clearPending(window.sessionStorage)}catch{/* unavailable */}
  setApiKey(cleaned);setMethod('manual');setBusy(false);setNotice('Manual key set for this tab.');return true
 }
 function disconnect(){
  cancel();try{clearPending(window.sessionStorage)}catch{/* unavailable */}
  setApiKey('');setMethod(null);setBusy(false);setNotice('OpenRouter disconnected from this tab. Revoke the key separately in OpenRouter if needed.')
 }
 return {apiKey,method,busy,notice,connect,manual,disconnect}
}
