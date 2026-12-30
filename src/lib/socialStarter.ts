import {platforms,type Platform} from './social.ts'
// Only the generated offline starter is shortened. Never modify a user-edited caption.
function shorten(text:string,limit:number){
 const cleaned=text.trim().replace(/\s+/g,' ')
 const chars=Array.from(cleaned)
 if(chars.length<=limit)return cleaned
 const prefix=chars.slice(0,Math.max(0,limit-1)).join('')
 const boundary=prefix.lastIndexOf(' ')
 return (boundary>Math.floor(limit*.65)?prefix.slice(0,boundary):prefix).trimEnd()+'…'
}
export function shortStarter(platform:Platform,title:string,notes:string,tags:string[]){
 const limit=platforms[platform].limit
 const hashtags=tags.slice(0,2).filter(t=>Array.from(t).length<35)
 const textBudget=limit-Array.from(hashtags.join(' ')).length-2
 const lead=shorten(title,Math.min(100,Math.floor(textBudget*.45)))
 const body=shorten(notes,Math.max(0,textBudget-Array.from(lead).length-2))
 return {caption:[lead,body].filter(Boolean).join('\n\n'),hashtags}
}
