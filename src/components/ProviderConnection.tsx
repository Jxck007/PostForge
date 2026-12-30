import {useState,type FormEvent} from 'react'
import type {useOpenRouterConnection} from '../hooks/useOpenRouterConnection'
import {providers,validModel,type Provider,type TextConnection} from '../lib/providers'
import {validInferenceKey} from '../lib/openRouterOAuth'
export function ProviderConnection({connection,other,onOther}:{connection:ReturnType<typeof useOpenRouterConnection>;other:TextConnection|null;onOther:(v:TextConnection|null)=>void}){
 const {method,busy,notice,connect,manual,disconnect}=connection
 const [selected,setSelected]=useState<Provider>(other?.provider||'openrouter')
 const [model,setModel]=useState(providers[other?.provider||'openrouter'].model as string)
 const [message,setMessage]=useState('')
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const form=e.currentTarget, key=String(new FormData(form).get('api_key')||'').trim()
  if(!validInferenceKey(key)){setMessage('Enter a valid temporary key without spaces.');return}
  if(selected==='openrouter'){if(manual(key)){onOther(null);form.reset()}}
  else if(validModel(model)){disconnect();onOther({provider:selected,key,model});form.reset();setMessage('Key set for this tab. It will be used only when you generate.')}
  else setMessage('Enter the exact model ID from your provider.')
 }
 const active=method?'openrouter':other?.provider
 return <section className="settings-panel provider-connection"><h2>AI connection</h2>
 {active?<><p className="connection-state">{method==='oauth'?'OpenRouter connected':method==='manual'?'Manual key set':providers[active].name+' key set'} · this tab</p><button type="button" className="secondary-button" onClick={()=>{disconnect();onOther(null);setMessage('')}}>Disconnect {providers[active].name}</button><p className="form-note">Disconnect clears your key here. Revoke it at the provider if needed.</p></>:<>
 <label><span>Provider</span><select aria-label="AI provider" value={selected} onChange={e=>{const p=e.target.value as Provider;setSelected(p);setModel(providers[p].model);setMessage('')}}>{Object.entries(providers).map(([id,p])=><option value={id} key={id}>{p.name}</option>)}</select></label>
 {selected==='openrouter'?<><button type="button" className="primary-button" disabled={busy} onClick={connect}>{busy?'Connecting…':'Connect with OpenRouter'}</button>
 {busy&&<button type="button" className="secondary-button" onClick={disconnect}>Cancel connection</button>}
 <p className="form-note">Sign in at OpenRouter. Suggested $1 cap, 1-hour expiry; review there. Save drafts first.</p></>:<p className="form-note">This provider uses a manual key. No account sign-in is configured.</p>}
 <form className="manual-key-form" onSubmit={submit} key={selected}>
 <div className="password-manager-account"><label>Provider account<input type="text" name="username" autoComplete="username" value={providers[selected].host} readOnly tabIndex={-1}/></label></div>
 {selected!=='openrouter'&&<label><span>Model ID</span><input required value={model} onChange={e=>setModel(e.target.value)} placeholder="Exact provider model ID"/></label>}
 <label><span>{providers[selected].name} API key</span><input type="password" name="api_key" autoComplete="current-password" spellCheck={false} required placeholder="Your temporary inference key"/></label>
 {selected!=='openrouter'&&<label className="inline-option"><input type="checkbox" required/> Allow direct requests with my key; usage may cost money.</label>}
 <button type="submit" className="secondary-button" disabled={busy}>Use key</button>
 </form>
 <p className="form-note">Browser password managers may save or autofill your key if you opt in. PostForge never stores it. Provider keys in browser memory are exposed to scripts and extensions; use limited, disposable keys. Reload to clear.</p>
 </>}
 {(notice||message)&&<p role="status" className="form-note">{message||notice}</p>}
 <a href={providers[active||selected].keys} target="_blank" rel="noreferrer" className="secondary-button">Manage provider keys</a>
 <p className="form-note">OpenRouter offers free text models and optional image generation. Other providers may charge per request. No owner-funded requests or fallback.</p>
 <details><summary>More ways to use AI</summary><p>Copy your brief into ChatGPT or Claude and paste the result into your draft. Hosted ChatGPT plan sign-in requires platform approval; it is not connected here. No Claude account connection.</p></details>
 </section>
}
