import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Compass,
  Copy,
  Download,
  ExternalLink,
  LayoutDashboard,
  PenSquare,
  Settings,
  Sparkles,
} from 'lucide-react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import './MaterialStudio.css'
import { generateCreatorDraft } from './lib/creatorAI'
import {ProviderError,networkFailure} from './lib/providerErrors'
import {ProviderToast} from './components/ProviderToast'
import { CardArt,templates,promptFromPost,exportCanvas,type TemplateId } from './components/CardArt'
import { ImageStudio } from './components/ImageStudio'
import { useOpenRouterConnection } from './hooks/useOpenRouterConnection'
import { ProviderConnection } from './components/ProviderConnection'
import { AppShell, type AppRoute, type NavigationItem } from './components/AppShell'
import { DashboardView } from './components/DashboardView'
import { LibraryView, SettingsView, StudioView } from './components/views'
import {DiscoverDesk,ComposeDesk} from './components/EditorialDesk'
import {countCaption,defaultBrief,type PostBrief} from './lib/postPrompt'
import './EditorialDesk.css'
import {platforms,validPlatform,type Platform} from './lib/social'
import {shortStarter} from './lib/socialStarter'
import type {TextConnection} from './lib/providers'
import {saveArt,loadArt} from './lib/localArt'

type Topic = {
  id: string
  title: string
  summary: string
  source: string
  url: string
  matchedKeywords: string[]
  score: number
  publishedAt: string
  interest?: string
  format?: string
}

type GeneratedPost = {
  title: string
  caption: string
  hashtags: string[]
  cardTitle: string
  cardSubtitle: string
  topicId: string
  topicTitle: string
  sourceCredit: string
  sourceUrl: string
  sourceName: string
  postType: string
  tone: string
}

type Draft = GeneratedPost & {
  templateId?:TemplateId
  platform?:Platform
  hasArt?:boolean
  imageOnly?:boolean
  id: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'posted' | 'archived'
}

const INTERESTS_KEY = 'postforge.interests'
const DRAFTS_KEY = 'postforge.drafts'

const defaultInterests = ['AI', 'Python', 'Linux', 'Cloud', 'React', 'Hackathons']

const baseTopics: Topic[] = [
  {
    id: 'agent-workflows',
    title: 'What shipping an AI workflow taught me about real product constraints',
    summary: 'Share practical lessons from building with AI under strict guardrails.',
    source: 'Starter topic',
    url: '',
    matchedKeywords: ['AI'],
    score: 10,
    publishedAt: '',
    interest: 'AI',
    format: 'Story post',
  },
  {
    id: 'linux-focus',
    title: '3 Linux habits that made my student projects more reliable',
    summary: 'Turn daily command-line routines into a concise learning post.',
    source: 'Starter topic',
    url: '',
    matchedKeywords: ['Linux'],
    score: 10,
    publishedAt: '',
    interest: 'Linux',
    format: 'List post',
  },
  {
    id: 'react-preview',
    title: 'Why preview-driven UI building saves time in frontend projects',
    summary: 'Connect component previews to shipping confidence and iteration speed.',
    source: 'Starter topic',
    url: '',
    matchedKeywords: ['React'],
    score: 10,
    publishedAt: '',
    interest: 'React',
    format: 'Insight post',
  },
  {
    id: 'hackathon-retro',
    title: 'A hackathon retrospective: what I would keep and what I would cut',
    summary: 'Frame a candid post around tradeoffs, speed, and learning.',
    source: 'Starter topic',
    url: '',
    matchedKeywords: ['Hackathons'],
    score: 10,
    publishedAt: '',
    interest: 'Hackathons',
    format: 'Retrospective',
  },
]

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const stored = window.localStorage.getItem(key)
    return stored ? (JSON.parse(stored) as T) : fallback
  } catch {
    return fallback
  }
}

function buildStarterPost(topic:Topic,platform:Platform,brief:PostBrief=defaultBrief,notes=''):GeneratedPost{
 const interest=topic.matchedKeywords[0]||topic.interest||'Technology'
 const hashtags=[`#${interest.replace(/\s+/g,'')}`]
 const isPrompt=!topic.url&&topic.source==='Starter topic'
 const title=isPrompt?`Topic to explore: ${topic.title}`:topic.title
 const evidence=[topic.summary,notes&&notes!==topic.summary?notes:''].filter(Boolean).join('\n\n')
 const body=[title,evidence,topic.url?`Source: ${topic.source}`:''].filter(Boolean).join('\n\n')
 const short=platform==='x'||platform==='threads'?shortStarter(platform,title,evidence,hashtags):null
 return {title:topic.title,topicId:topic.id,topicTitle:topic.title,caption:short?.caption??body,hashtags:short?.hashtags??hashtags,cardTitle:topic.title,cardSubtitle:topic.url?'Source: '+topic.source:brief.intent==='teach'?'Learning notes':'Notes for your post',sourceCredit:topic.url?'Source: '+topic.source:'',sourceUrl:topic.url,sourceName:topic.source,postType:brief.intent,tone:brief.tone}
}

function safeExternalUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : ''
  } catch {
    return ''
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}

function exportDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const requestedMode=new URLSearchParams(location.search).get('mode')
  const [lastMode,setLastMode]=useState<'idea'|'project'|'topic'>('idea')
  const creationMode=location.pathname==='/create'&&(requestedMode==='idea'||requestedMode==='project'||requestedMode==='topic')?requestedMode:lastMode
  useEffect(()=>{if(location.pathname==='/create'&&(requestedMode==='idea'||requestedMode==='project'||requestedMode==='topic'))setLastMode(requestedMode)},[location.pathname,requestedMode])
  const isCustomMode = location.pathname === '/create' && (creationMode === 'idea' || creationMode === 'project')
  const [stage,setStage] = useState<'write'|'visual'|'review'>('write')
  const [style,setStyle] = useState<TemplateId>('forge')
  const [art,setArt] = useState('')
  const openRouterConnection=useOpenRouterConnection()
  const {apiKey}=openRouterConnection
  const [otherConnection,setOtherConnection]=useState<TextConnection|null>(null)
  const connection=apiKey?{provider:'openrouter' as const,key:apiKey,model:'openrouter/free'}:otherConnection
  const [platform,setPlatform]=useState<Platform>('linkedin')
  const [draftId,setDraftId]=useState<string|null>(null)
  const draftLoad=useRef(0)
  const [imageOnly,setImageOnly] = useState(false)
  const [brief,setBrief]=useState<PostBrief>(defaultBrief)
  const generationEpoch=useRef(0)
  const generationAbort=useRef<AbortController|null>(null)
  const [providerError,setProviderError]=useState<ProviderError|null>(null)
  const [customTitle, setCustomTitle] = useState('')
  const [customSummary, setCustomSummary] = useState('')
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true)
  const [interests, setInterests] = useState<string[]>(() => readLocalStorage(INTERESTS_KEY, defaultInterests))
  const [drafts, setDrafts] = useState<Draft[]>(() => readLocalStorage(DRAFTS_KEY, []))
  const [interestInput, setInterestInput] = useState('')
  const [rssTopics, setRssTopics] = useState<Topic[]>([])
  const [selectedTopicId, setSelectedTopicId] = useState(baseTopics[0].id)
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null)
  const [statusMessage, setStatusMessage] = useState('Ready for a reviewed, manual posting workflow.')
  const [isFetchingTopics, setIsFetchingTopics] = useState(false)
  const [topicError, setTopicError] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const imageCardRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    try{localStorage.setItem(INTERESTS_KEY,JSON.stringify(interests))}catch{/* optional */}
  },[interests])

  const starterTopics = useMemo(() => {
    const lowered = interests.map((interest) => interest.toLowerCase())
    const matching = baseTopics.filter((topic) =>
      topic.matchedKeywords.some((keyword) => lowered.includes(keyword.toLowerCase())),
    )
    return matching.length > 0 ? matching : baseTopics
  }, [interests])

  const topicPool = [...rssTopics,...starterTopics]
  const selectedTopic = topicPool.find((topic) => topic.id === selectedTopicId) ?? topicPool[0]

  useEffect(() => {
    if (selectedTopic && selectedTopic.id !== selectedTopicId) {
      setSelectedTopicId(selectedTopic.id)
    }
  }, [selectedTopic, selectedTopicId])

  function addInterest() {
    const cleaned = interestInput.trim()
    if (!cleaned) return
    if (interests.some((interest) => interest.toLowerCase() === cleaned.toLowerCase())) {
      setStatusMessage(`Interest "${cleaned}" already exists.`)
      return
    }
    setInterests((current) => [...current, cleaned])
    setInterestInput('')
    setStatusMessage(`Added interest "${cleaned}".`)
  }

  async function fetchTopics() {
    setIsFetchingTopics(true)
    setTopicError('')
    try {
      const tags=interests.filter(v=>/^[a-z0-9]+$/i.test(v)).slice(0,5)
      if(!tags.length)throw Error('Add an interest such as Python or Linux.')
      const results=await Promise.allSettled(tags.map(async tag=>{const response=await fetch('https://dev.to/api/articles?per_page=5&tag='+encodeURIComponent(tag.toLowerCase()),{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Article source unavailable.');return await response.json() as Array<{id:number;title:string;description:string;url:string;published_at:string}>}))
      const articles=results.flatMap(r=>r.status==='fulfilled'&&Array.isArray(r.value)?r.value:[])
      if(results.every(r=>r.status==='rejected'))throw Error('DEV articles are unavailable. Your prompts are still here.')
      const topics=[...new Map(articles.filter(a=>a&&Number.isSafeInteger(a.id)&&typeof a.title==='string'&&a.title.trim()&&typeof a.url==='string'&&a.url.startsWith('https://dev.to/')).map(a=>[a.id,{id:'dev-'+a.id,title:a.title.slice(0,300),summary:String(a.description||'').slice(0,800),source:'DEV',url:a.url,matchedKeywords:[],score:0,publishedAt:typeof a.published_at==='string'?a.published_at:''}])).values()].sort((a,b)=>(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0)) as Topic[]
      if(results.some(r=>r.status==='rejected'))setTopicError('Some DEV topics could not be refreshed. Showing the articles that loaded.')
      const result={topics}
      setRssTopics(result.topics)
      if (result.topics[0]) setSelectedTopicId(result.topics[0].id)
      setStatusMessage(result.topics.length ? `Found ${result.topics.length} public DEV articles.` : 'No RSS topics matched yet. Starter topics remain available.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not fetch topics.'
      setTopicError(message)
      setStatusMessage(message)
    } finally {
      setIsFetchingTopics(false)
    }
  }

  const customTopic: Topic | undefined = customTitle.trim().length >= 8 ? { id: `personal-${customTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}`, title: customTitle.trim(), summary: customSummary.trim(), source: '', url: '', matchedKeywords: [], score: 0, publishedAt: '', format: creationMode === 'project' ? 'Project update' : 'Personal idea' } : undefined
  const draftSource = isCustomMode ? customTopic : selectedTopic

  function createStarterDraft() {
    if (!draftSource) return
    setStage('write')
    setDraftId(null);setArt('');setImageOnly(false)
    setGeneratedPost(buildStarterPost(draftSource,platform,brief,isCustomMode?'':customSummary))
    navigate(`/create${isCustomMode ? location.search : ''}`)
    setStatusMessage('Starter draft ready.')
  }

  function cancelGeneration(){generationEpoch.current++;generationAbort.current?.abort();generationAbort.current=null;setIsGenerating(false)}
  useEffect(()=>{if(location.pathname!=='/create'&&generationAbort.current){generationEpoch.current++;generationAbort.current.abort();generationAbort.current=null;setIsGenerating(false)}},[location.pathname])
  async function generateWithKey() {
    if(!draftSource || generationAbort.current)return
    if(!connection){setProviderError(new ProviderError('Connect your AI','Connect your own AI key in Settings. Your brief stays here.'));setStatusMessage('');navigate('/settings');return}
    const token=++generationEpoch.current
    const abort=new AbortController();generationAbort.current=abort;setProviderError(null);setStatusMessage('');setIsGenerating(true)
    const source=!isCustomMode?{title:draftSource.title,summary:draftSource.summary,url:draftSource.url,publishedAt:draftSource.publishedAt,name:draftSource.source}:undefined
    try{const result=await generateCreatorDraft(connection,draftSource.title,isCustomMode?draftSource.summary:customSummary,platform,brief,source,abort.signal)
      if(token!==generationEpoch.current)return
      setDraftId(null);setArt('');setImageOnly(false);setGeneratedPost({...buildStarterPost(draftSource,platform,brief),caption:result.caption,hashtags:result.hashtags,cardTitle:result.imageTitle,cardSubtitle:result.imageSubtitle})
      setStage('write');navigate('/create'+location.search);setStatusMessage('AI draft ready. Check claims before sharing.')
    }catch(error){if(token===generationEpoch.current)setProviderError(networkFailure(error))}finally{if(token===generationEpoch.current){generationAbort.current=null;setIsGenerating(false)}}
  }
  function chooseTopicForPost(id:string){
    cancelGeneration();draftLoad.current++;setLastMode('topic');setSelectedTopicId(id);setDraftId(null);setGeneratedPost(null);setArt('');setImageOnly(false);setCustomSummary('');setBrief(defaultBrief);setStage('write');setStatusMessage('');navigate('/create?mode=topic')
  }
  async function handoffSocial(){
    if(!generatedPost)return
    // Direct, synchronous URL navigation under the click gesture; never open a blank placeholder.
    const destination=platforms[platform]
    window.open(destination.url,'_blank','noopener,noreferrer')
    try{await navigator.clipboard.writeText(generatedPost.caption+'\n\n'+generatedPost.hashtags.join(' '));setStatusMessage('Caption copied. Paste it in '+destination.name+'. If the new tab was blocked, use the Open link below.')}
    catch{setProviderError(new ProviderError('Clipboard unavailable','The social site was requested. Copy your caption manually, or download it. If the new tab was blocked, use the Open link below.'))}
  }
  async function copyCaption() {
    if (!generatedPost) return
    try {
      await navigator.clipboard.writeText(`${generatedPost.caption}\n\n${generatedPost.hashtags.join(' ')}`)
      setStatusMessage('Caption copied to clipboard.')
    } catch {
      setStatusMessage('Clipboard access failed. Copy manually from the editor.')
    }
  }

  async function downloadImage() {
    if (!imageCardRef.current || !generatedPost) return
    setIsExporting(true)
    try {
      const dataUrl = await exportCanvas(imageCardRef.current)
      const link = document.createElement('a')
      link.download = `post-card-${exportDate()}.png`
      link.href = dataUrl
      link.click()
      setStatusMessage('Downloaded a 1200 × 630 PNG card.')
    } catch {
      setStatusMessage('Could not export the image card. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  async function saveDraft() {
    if (!generatedPost) return
    const timestamp=new Date().toISOString(),id=draftId||crypto.randomUUID()
    const previous=drafts.find(d=>d.id===id)
    const next:Draft={...generatedPost,templateId:style,platform,hasArt:Boolean(art),imageOnly,id,createdAt:previous?.createdAt||timestamp,updatedAt:timestamp,status:'draft'}
    try{
      await saveArt(id,art)
      const updated=[next,...drafts.filter(d=>d.id!==id)]
      localStorage.setItem(DRAFTS_KEY,JSON.stringify(updated))
      setDrafts(updated);setDraftId(id)
      setStatusMessage('Draft saved on this device.')
      navigate('/drafts')
    }catch{setStatusMessage('Could not save draft. Download your caption and image before leaving.')}
  }
  function downloadCaption(){
    if(!generatedPost)return
    const blob=new Blob([generatedPost.caption+'\n\n'+generatedPost.hashtags.join(' ')],{type:'text/plain;charset=utf-8'})
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='post-'+platform+'-'+exportDate()+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function openDraft(draft:Draft){
    const token=++draftLoad.current
    cancelGeneration();setDraftId(draft.id);setStyle(templates.some(t=>t.id===draft.templateId)?draft.templateId!:'forge')
    setPlatform(validPlatform(draft.platform)?draft.platform:'linkedin')
    setImageOnly(Boolean(draft.imageOnly));setStage('write');setArt('')
    setGeneratedPost(draft);navigate('/create');setStatusMessage('Draft opened.')
    if(draft.hasArt)void loadArt(draft.id).then(v=>{if(token===draftLoad.current)setArt(v)}).catch(()=>setStatusMessage('Saved image unavailable. Your text is intact.'))
  }

  function openDraftById(draftId: string) {
    const draft = drafts.find((item) => item.id === draftId)
    if (draft) openDraft(draft)
  }

  function startCreation(mode: 'topic' | 'idea' | 'project') {
    draftLoad.current++;cancelGeneration();setLastMode(mode);setDraftId(null)
    if (mode === 'topic') {
      navigate('/discover?mode=topic')
      return
    }
    setStage('write')
    setArt('')
    setImageOnly(false)
    setGeneratedPost(null)
    setCustomTitle('')
    setCustomSummary('');setBrief(defaultBrief);setStatusMessage('')
    navigate(`/create?mode=${mode}`)
  }

  const navItems: NavigationItem[] = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, mobile: true },
    { path: '/discover', label: 'Discover Topics', icon: Compass, mobile: true },
    { path: '/create', label: 'Create Post', icon: PenSquare, mobile: true },
    { path: '/drafts', label: 'Drafts', icon: Sparkles, mobile: true },
    { path: '/settings', label: 'Settings', icon: Settings, secondary: true },
  ]

  const route = (location.pathname as AppRoute)
  const createPageTitle = generatedPost ? 'Edit post' : 'New post'
  const topbar = {
    '/dashboard': { title: 'Dashboard', breadcrumb: 'Workspace overview', actionLabel: 'Create Post', onAction: () => startCreation('idea'), disabled: false },
    '/discover': { title: 'Discover', breadcrumb: '', actionLabel: 'Use topic', onAction: () => {if(selectedTopic)chooseTopicForPost(selectedTopic.id)}, disabled: !selectedTopic },
    '/create': { title: createPageTitle, breadcrumb: 'Write and review', actionLabel: generatedPost ? 'Save draft' : 'Create draft', onAction: generatedPost ? saveDraft : createStarterDraft, disabled: isGenerating || (!generatedPost && !draftSource) },
    '/ideas': {title:'Home',breadcrumb:'',actionLabel:'New post',onAction:()=>startCreation('idea'),disabled:false},
    '/drafts': {title:'Drafts',breadcrumb:'Saved posts',actionLabel:'New post',onAction:()=>startCreation('idea'),disabled:false},
    '/settings': {title:'Settings',breadcrumb:'Preferences',actionLabel:'Home',onAction:()=>navigate('/dashboard'),disabled:false},
  }[route] ?? {title:'Home',breadcrumb:'',actionLabel:'New post',onAction:()=>startCreation('idea'),disabled:false}

  return <AppShell navigation={navItems} isSidebarExpanded={isSidebarExpanded} onSidebarToggle={() => setIsSidebarExpanded((current) => !current)} title={topbar.title} breadcrumb={topbar.breadcrumb} actionLabel={topbar.actionLabel} onAction={topbar.onAction} actionDisabled={topbar.disabled} isCloudWorkspace={false} statusMessage={statusMessage} account={null}>
    <ProviderToast error={providerError} onDismiss={()=>setProviderError(null)}/>
    <Routes>
      <Route path="/dashboard" element={<DashboardView drafts={drafts} topics={topicPool} onDiscover={() => startCreation('topic')} onStartIdea={() => startCreation('idea')} onStartProject={() => startCreation('project')} onStartVideo={()=>{}} onOpenDraft={openDraftById} />} />
      <Route path="/discover" element={<DiscoverDesk topics={rssTopics} starters={starterTopics} selectedId={selectedTopicId} interests={interests} newInterest={interestInput} onInterestInput={setInterestInput} onAdd={addInterest} onRemove={i=>setInterests(v=>v.filter(x=>x!==i))} onSelect={setSelectedTopicId} onUse={chooseTopicForPost} onRefresh={fetchTopics} busy={isFetchingTopics} error={topicError}/>}/>
      <Route path="/ideas" element={<Navigate to="/dashboard" replace/>}/>
      <Route path="/create" element={<StudioView>{!generatedPost?<ComposeDesk platform={platform} onPlatform={setPlatform} title={customTitle} onTitle={setCustomTitle} notes={customSummary} onNotes={setCustomSummary} topic={selectedTopic} custom={isCustomMode} mode={creationMode} brief={brief} onBrief={setBrief} isGenerating={isGenerating} connected={Boolean(connection)} valid={Boolean(draftSource)} onStarter={createStarterDraft} onGenerate={generateWithKey} onCancel={()=>{cancelGeneration();setStatusMessage('Generation cancelled. Your brief is unchanged.')}}/>:<><div className="editor-toolbar"><label className="platform-picker"><span>Post for</span><select aria-label="Social platform" value={platform} onChange={e=>setPlatform(e.target.value as Platform)}>{Object.entries(platforms).map(([id,p])=><option key={id} value={id}>{p.name}</option>)}</select></label><div className="editor-progress" aria-label="Editing steps">{(['write','visual','review'] as const).map((step,index)=><button className={stage===step?'selected':''} aria-pressed={stage===step} key={step} onClick={()=>{setStage(step);scrollTo({top:0,behavior:'instant'})}}>{index+1} {step[0].toUpperCase()+step.slice(1)}</button>)}</div></div><section className={`studio-layout stage-${stage}`}>
      {stage==='write'&&<article className="editor-pane editor-stack writing-page"><div className="writing-title"><div><h2>Caption</h2><p>Make the words yours.</p></div><span className={countCaption(generatedPost.caption,generatedPost.hashtags)>platforms[platform].limit?'caption-count over':'caption-count'}>{countCaption(generatedPost.caption,generatedPost.hashtags)}/{platforms[platform].limit}</span></div><label><span className="sr-only">Caption</span><textarea className="caption-input" rows={11} value={generatedPost.caption} onChange={e=>setGeneratedPost(v=>v?{...v,caption:e.target.value}:v)}/></label><details><summary>Hashtags</summary><input aria-label="Hashtags" value={generatedPost.hashtags.join(' ')} onChange={e=>setGeneratedPost(v=>v?{...v,hashtags:e.target.value.split(' ').filter(Boolean)}:v)}/></details><div className="dock"><button className="secondary-button" onClick={saveDraft}>Save draft</button><button className="primary-button" onClick={()=>{setStage('visual');scrollTo(0,0)}}>Next: visual</button></div></article>}
      <CardArt template={style} title={generatedPost.cardTitle} subtitle={generatedPost.cardSubtitle} art={art} imageOnly={imageOnly} svgRef={imageCardRef}/>
      {stage==='visual'&&<div className="visual-pane editor-stack"><ImageStudio apiKey={apiKey} textProvider={connection?.provider} onError={setProviderError} autoPrompt={promptFromPost(generatedPost.caption,generatedPost.cardTitle,style)} onImage={v=>{setArt(v);setImageOnly(false)}} hasArt={Boolean(art)} onRemove={()=>{setArt('');setImageOnly(false)}} imageOnly={imageOnly} onImageOnly={setImageOnly}/><div className="field-title">Templates <small>8 layouts</small></div><div className="template-gallery">{templates.map(t=><button key={t.id} aria-label={t.name} aria-pressed={style===t.id} className={style===t.id?'gallery-item selected':'gallery-item'} onClick={()=>setStyle(t.id)}><CardArt template={t.id} title={generatedPost.cardTitle} subtitle={generatedPost.cardSubtitle} thumbnail/><span>{t.name}</span></button>)}</div><label><span>Card title</span><input value={generatedPost.cardTitle} onChange={e=>setGeneratedPost(v=>v?{...v,cardTitle:e.target.value}:v)} maxLength={180}/></label><details><summary>Card subtitle</summary><input aria-label="Card subtitle" value={generatedPost.cardSubtitle} onChange={e=>setGeneratedPost(v=>v?{...v,cardSubtitle:e.target.value}:v)} maxLength={180}/></details><div className="dock"><button className="secondary-button" onClick={saveDraft}>Save draft</button><button className="primary-button" onClick={()=>{setStage('review');scrollTo(0,0)}}>Next: review</button></div></div>}
      {stage==='review'&&<><div className="linkedin-preview"><h2>Post preview</h2><p className="form-note">{platforms[platform].name} · {countCaption(generatedPost.caption,generatedPost.hashtags)}/{platforms[platform].limit} approximate characters. Review in the social app before posting.</p><p className="preview-caption">{generatedPost.caption}</p><div className="hashtag-row">{generatedPost.hashtags.join(' ')}</div>{safeExternalUrl(generatedPost.sourceUrl)&&<a href={safeExternalUrl(generatedPost.sourceUrl)} target="_blank" rel="noreferrer">View source</a>}</div><div className="review-actions"><button className="secondary-button" onClick={downloadImage} disabled={isExporting}><Download size={17}/>Download image card</button><button className="secondary-button" onClick={downloadCaption}><Download size={17}/>Download text</button><button className="secondary-button" onClick={copyCaption}><Copy size={17}/>Copy caption</button><button className="secondary-button" onClick={saveDraft}>Save draft</button><button className="primary-button handoff" onClick={handoffSocial}>Copy &amp; open {platforms[platform].name} <ExternalLink size={17}/></button><a className="manual-link" href={platforms[platform].url} target="_blank" rel="noreferrer">Open {platforms[platform].name} manually</a><small>Paste your caption and attach the image yourself.</small></div></>}
      </section></>}</StudioView>}/>
      <Route path="/drafts" element={<LibraryView><section className="draft-list">{drafts.length?drafts.map(d=><button className="list-row" key={d.id} onClick={()=>openDraft(d)}><span><strong>{d.title}</strong><small>{platforms[validPlatform(d.platform)?d.platform:'linkedin'].name} · {formatDate(d.updatedAt)}</small></span></button>):<div className="empty-list">No drafts yet.</div>}</section></LibraryView>}/>
      <Route path="/settings" element={<SettingsView><ProviderConnection connection={openRouterConnection} other={otherConnection} onOther={setOtherConnection}/><section className="settings-panel"><h2>Local workspace</h2><p>Drafts and saved images stay in this browser. No account or cloud sync. Clearing site data removes them; download important work.</p></section></SettingsView>}/>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </AppShell>
}

export default App
