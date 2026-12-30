import { useEffect, useState, type ReactNode } from 'react'
import { Feather, Settings, Sun, Moon, Monitor, type LucideIcon } from 'lucide-react'
import { NavLink,useLocation } from 'react-router-dom'
export type AppRoute='/dashboard'|'/discover'|'/create'|'/ideas'|'/drafts'|'/settings'
export type NavigationItem={path:AppRoute;label:string;icon:LucideIcon;mobile?:boolean;secondary?:boolean}
type Props={navigation:NavigationItem[];isSidebarExpanded:boolean;onSidebarToggle:()=>void;title:string;breadcrumb?:string;actionLabel:string;onAction:()=>void;actionDisabled?:boolean;isCloudWorkspace:boolean;statusMessage:string;account:ReactNode;children:ReactNode}
type Theme='light'|'dark'|'system'
const key='postforge.theme'
function getTheme():Theme{try{const value=localStorage.getItem(key);return value==='light'||value==='dark'?value:'system'}catch{return 'system'}}
function Navigation({items,label}:{items:NavigationItem[];label:string}){return <nav aria-label={label}>{items.map(item=>{const Icon=item.icon;return <NavLink key={item.path} to={item.path} className={({isActive})=>isActive?'nav-destination selected':'nav-destination'}><span className="nav-icon"><Icon size={23} aria-hidden="true"/></span><span>{item.path==='/dashboard'?'Home':item.path==='/create'?'Create':item.path==='/discover'?'Discover':item.label}</span></NavLink>})}</nav>}
export function AppShell({navigation,title,statusMessage,children}:Props){
 const {pathname}=useLocation(),[theme,setTheme]=useState<Theme>(getTheme),[keyboard,setKeyboard]=useState(false),[layout,setLayout]=useState<'material'|'astryx'>(()=>{try{return localStorage.getItem('postforge.layout.v3')==='astryx'?'astryx':'material'}catch{return 'material'}})
 useEffect(()=>{document.documentElement.dataset.layout=layout;try{localStorage.setItem('postforge.layout.v3',layout)}catch{/* preference optional */}},[layout])
 useEffect(()=>{const mq=matchMedia('(prefers-color-scheme: dark)');const apply=()=>{document.documentElement.dataset.theme=theme==='system'?(mq.matches?'dark':'light'):theme;document.documentElement.style.colorScheme=document.documentElement.dataset.theme};apply();try{localStorage.setItem(key,theme)}catch{/* preference is optional */}mq.addEventListener('change',apply);return()=>mq.removeEventListener('change',apply)},[theme])
 useEffect(()=>{scrollTo({top:0,behavior:'instant'})},[pathname])
 useEffect(()=>{const vv=window.visualViewport;if(!vv)return; const update=()=>setKeyboard(Boolean(document.activeElement?.matches('input,textarea,select')&&innerHeight-vv.height>120));vv.addEventListener('resize',update);document.addEventListener('focusin',update);document.addEventListener('focusout',update);return()=>{vv.removeEventListener('resize',update);document.removeEventListener('focusin',update);document.removeEventListener('focusout',update)}},[])
 const core=navigation.filter(item=>!['/ideas','/settings'].includes(item.path))
 const ThemeIcon=theme==='dark'?Moon:theme==='light'?Sun:Monitor
 return <div className={`m3-shell route-${pathname.slice(1)} ${keyboard?'keyboard-open':''}`}>
 <header className="appbar"><NavLink className="brand" to="/dashboard"><Feather size={25}/><strong>Post Studio</strong></NavLink><div className="desktop-nav"><Navigation items={core} label="Primary navigation"/></div><div className="appbar-actions"><label className="theme-select"><ThemeIcon size={19}/><select aria-label="Appearance" value={theme} onChange={e=>setTheme(e.target.value as Theme)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label><NavLink to="/settings" aria-label="Settings" className="icon-button"><Settings size={23}/></NavLink></div></header>
 <main className="desk-main">{pathname!='/dashboard'&&<header className="page-heading"><h1>{title}</h1></header>}
 {statusMessage&&statusMessage!=='Ready for a reviewed, manual posting workflow.'&&<p className="status" role="status">{statusMessage}</p>}
 {pathname==='/settings'&&<div className="settings-view"><section className="settings-panel appearance-panel"><h2>Interface style</h2><select aria-label="Interface style" value={layout} onChange={e=>setLayout(e.target.value as 'material'|'astryx')}><option value="material">Material 3</option><option value="astryx">Astryx-inspired</option></select><p className="form-note">Same features and brand, different surface and control shapes.</p></section></div>}{children}</main>
 <div className="mobile-nav"><Navigation items={core} label="Mobile navigation"/></div></div>
}
