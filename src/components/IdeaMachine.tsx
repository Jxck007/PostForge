import { useState } from 'react'
import { generateVideoDraft } from '../lib/creatorAI'
import { ArrowUpRight, Copy, Film, LoaderCircle, Sparkles } from 'lucide-react'
import { buildVideoStarter, type VideoIdeas } from '../lib/videoIdeas'

export function IdeaMachine({apiKey}:{apiKey:string}) {
  const [topic, setTopic] = useState('')
  const [audience, setAudience] = useState('')
  const [result, setResult] = useState<VideoIdeas | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  async function generate(useAI: boolean) {
    if (!topic.trim() || busy) return
    setStatus('')
    if (!useAI) { setResult(buildVideoStarter(topic, audience)); return }
    setBusy(true)
    try {
      if(!apiKey){setStatus('Connect your own OpenRouter key in Settings. The starter works offline.');return}
      setResult(await generateVideoDraft(apiKey,topic,audience))
    } catch (error) { setStatus(error instanceof SyntaxError ? 'AI generation is not available in this preview. Try the starter template.' : error instanceof Error ? error.message : 'Could not generate ideas. Try the starter template.') }
    finally { setBusy(false) }
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); setStatus('Copied to clipboard.') }
    catch { setStatus('Clipboard unavailable. Select and copy the text manually.') }
  }

  return <div className="idea-machine">
    <header className="idea-heading"><div><span className="editorial-kicker"><Film size={16} /> VIDEO WORKBENCH</span><h2>Turn a topic into<br />something worth watching.</h2><p>Draft three title angles, a description and hashtags. Review everything before you publish.</p></div><div className="idea-index" aria-hidden="true">02<span>/ FORMAT</span></div></header>
    <div className="idea-layout">
      <form className="idea-form" onSubmit={(event) => { event.preventDefault(); void generate(true) }}>
        <h3>Video details</h3>
        <label><span>Video topic</span><textarea rows={4} required maxLength={300} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. How I turned an old phone into a Linux homelab" /></label>
        <label><span>Audience (optional)</span><input maxLength={120} value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="e.g. Computer science students" /></label>
        <div className="button-row"><button className="primary-button" type="submit" disabled={!topic.trim() || busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Sparkles size={16} />} {busy ? 'Generating…' : 'Generate AI draft'}</button><button className="secondary-button" type="button" disabled={!topic.trim() || busy} onClick={() => void generate(false)}>Try starter template</button></div>
        <p className="form-note">Starter works offline. AI uses your connected OpenRouter key.</p><p className="idea-status" role="status">{status}</p>
      </form>
      <section className="idea-results" aria-label="Generated video ideas" aria-busy={busy}>
        {!result ? <div className="idea-empty"><Film size={36} strokeWidth={1.4} /><h3>No video draft yet.</h3></div> : <><div className="idea-result-header"><h3>Your video package</h3><span className="result-mode">{result.mode === 'ai' ? 'AI draft' : 'Starter template · not AI'}</span></div><ol className="idea-titles">{result.titles.map((title, i) => <li key={i}><span>0{i + 1}</span><strong>{title}</strong><button type="button" aria-label={`Copy title ${i + 1}`} onClick={() => void copy(title)}><Copy size={16}/></button></li>)}</ol><div className="idea-output"><div><h4>Description</h4><button type="button" onClick={() => void copy(result.description)} aria-label="Copy description"><Copy size={16}/></button></div><p>{result.description}</p></div><div className="idea-output"><div><h4>Hashtags</h4><button type="button" onClick={() => void copy(result.hashtags.join(' '))} aria-label="Copy hashtags"><Copy size={16}/></button></div><div className="idea-tags">{result.hashtags.map((tag, i) => <span key={`${tag}-${i}`}>{tag}</span>)}</div></div><button className="secondary-button" type="button" onClick={() => void copy(`${result.titles.join('\n')}\n\n${result.description}\n\n${result.hashtags.join(' ')}`)}>Copy complete package <ArrowUpRight size={16}/></button></>}
      </section>
    </div>
  </div>
}
