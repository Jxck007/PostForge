import { useState } from 'react'
import { ArrowUpRight, Copy, Film, LoaderCircle, Sparkles } from 'lucide-react'
import { buildVideoStarter, type VideoIdeas } from '../lib/videoIdeas'

export function IdeaMachine() {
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
      const response = await fetch('/api/generate-ideas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic, audience }) })
      const data = await response.json() as VideoIdeas & { error?: string }
      if (!response.ok || data.mode !== 'ai' || !Array.isArray(data.titles) || !data.description || !Array.isArray(data.hashtags)) throw new Error(data.error || 'AI generation is not available in this preview.')
      setResult(data)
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
        <h3>Creative brief</h3>
        <label><span>Video topic</span><textarea rows={4} required maxLength={300} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="e.g. How I turned an old phone into a Linux homelab" /></label>
        <label><span>Audience (optional)</span><input maxLength={120} value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="e.g. Computer science students" /></label>
        <div className="button-row"><button className="primary-button" type="submit" disabled={!topic.trim() || busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Sparkles size={16} />} {busy ? 'Generating…' : 'Generate with Gemini'}</button><button className="secondary-button" type="button" disabled={!topic.trim() || busy} onClick={() => void generate(false)}>Try starter template</button></div>
        <p className="form-note">The starter runs locally without AI; Gemini requires server configuration.</p><p className="idea-status" role="status">{status}</p>
      </form>
      <section className="idea-results" aria-label="Generated video ideas" aria-busy={busy}>
        {!result ? <div className="idea-empty"><Film size={36} strokeWidth={1.4} /><h3>A blank slate, not a blank page.</h3><p>Your title options, description and hashtags will appear here.</p></div> : <><div className="idea-result-header"><h3>Your video package</h3><span className="result-mode">{result.mode === 'ai' ? 'Gemini draft' : 'Starter template · not AI'}</span></div><ol className="idea-titles">{result.titles.map((title, i) => <li key={i}><span>0{i + 1}</span><strong>{title}</strong><button type="button" aria-label={`Copy title ${i + 1}`} onClick={() => void copy(title)}><Copy size={16}/></button></li>)}</ol><div className="idea-output"><div><h4>Description</h4><button type="button" onClick={() => void copy(result.description)} aria-label="Copy description"><Copy size={16}/></button></div><p>{result.description}</p></div><div className="idea-output"><div><h4>Hashtags</h4><button type="button" onClick={() => void copy(result.hashtags.join(' '))} aria-label="Copy hashtags"><Copy size={16}/></button></div><div className="idea-tags">{result.hashtags.map((tag, i) => <span key={`${tag}-${i}`}>{tag}</span>)}</div></div><button className="secondary-button" type="button" onClick={() => void copy(`${result.titles.join('\n')}\n\n${result.description}\n\n${result.hashtags.join(' ')}`)}>Copy complete package <ArrowUpRight size={16}/></button></>}
      </section>
    </div>
  </div>
}
