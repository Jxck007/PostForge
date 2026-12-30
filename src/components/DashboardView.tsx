import { Plus, ArrowUpRight, FolderGit2, FileText } from 'lucide-react'
type Draft={id:string;title:string;cardSubtitle:string;updatedAt:string;status:'draft'|'posted'|'archived'}
type Topic={id:string;title:string;source:string}
type Props={drafts:Draft[];topics:Topic[];onDiscover:()=>void;onStartIdea:()=>void;onStartProject:()=>void;onStartVideo:()=>void;onOpenDraft:(id:string)=>void}
export function DashboardView({drafts,onStartIdea,onStartProject,onOpenDraft}:Props){
 return <section className="home"><div className="home-cover"><div><h1>Your studio.</h1></div><button className="primary-button" onClick={onStartIdea}><Plus size={20}/> New post</button></div><section className="home-drafts"><h2>Recent drafts</h2>{drafts.length?drafts.slice(0,5).map(d=><button className="list-row" key={d.id} onClick={()=>onOpenDraft(d.id)}><FileText size={21}/><span><strong>{d.title}</strong><small>{new Date(d.updatedAt).toLocaleDateString()}</small></span><ArrowUpRight size={17}/></button>):<div className="empty-list">No drafts yet.</div>}</section><div className="other-actions"><button className="list-row" onClick={onStartProject}><FolderGit2 size={22}/><strong>Project update</strong><ArrowUpRight size={19}/></button></div></section>
}
