import {useEffect,useState} from 'react'
import {AlertCircle,X} from 'lucide-react'
import {Link} from 'react-router-dom'
import type {ProviderError} from '../lib/providerErrors'
export function ProviderToast({error,onDismiss}:{error:ProviderError|null;onDismiss:()=>void}){
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{if(!error?.retryAt)return;setNow(Date.now());const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[error])
 if(!error)return null
 const seconds=error.retryAt?Math.max(0,Math.ceil((error.retryAt-now)/1000)):null
 const time=seconds===null?'':seconds===0?'Reset time reached. Try again manually.':`Try after ${Math.floor(seconds/60)}m ${String(seconds%60).padStart(2,'0')}s`
 return <aside className="provider-toast" aria-label="AI request notification"><AlertCircle size={22} aria-hidden="true"/><div className="provider-toast-body"><div role="alert"><strong>{error.title}</strong><p>{error.message}</p></div>{time&&<p className="provider-reset">{time}</p>}{['API key rejected','Access blocked','Connect your AI','Credit or budget limit','Model unavailable','Request rejected'].includes(error.title)&&<Link to="/settings">AI settings</Link>}</div><button type="button" aria-label="Dismiss notification" onClick={onDismiss}><X size={20}/></button></aside>
}
