import type {Ref} from 'react'
export const templates=[
 {id:'forge',name:'Forge',description:'Warm editorial typography with a copper sunrise',bg:'#211914',fg:'#f7f0e6',muted:'#e4a472',font:'Georgia, serif',accent:'#ed6a2c'},
 {id:'paper',name:'Paper note',description:'Cream stationery with fine rule lines and warm ink',bg:'#f0e7d8',fg:'#2e211a',muted:'#6e4c38',font:'Georgia, serif',accent:'#b34c21'},
 {id:'split',name:'Split editorial',description:'Editorial divided composition with a striking orange color field',bg:'#f4e8d9',fg:'#241912',muted:'#76513b',font:'Arial, sans-serif',accent:'#ed6a2c'},
 {id:'terminal',name:'Terminal',description:'Black-brown terminal window with code-inspired geometry',bg:'#14120f',fg:'#f4ede0',muted:'#dda777',font:'monospace',accent:'#ed6a2c'},
 {id:'signal',name:'Signal',description:'High contrast bold orange headline poster',bg:'#ed6a2c',fg:'#1f120a',muted:'#48280f',font:'Arial, sans-serif',accent:'#332015'},
 {id:'field',name:'Field notes',description:'Illustrated technical notebook on sand-colored stock',bg:'#e8d7bd',fg:'#30261d',muted:'#65513d',font:'Georgia, serif',accent:'#ad552b'},
 {id:'quote',name:'Quote',description:'Quiet auburn publication cover with large quotation mark',bg:'#5a2c20',fg:'#fff2df',muted:'#f1b591',font:'Georgia, serif',accent:'#f29a65'},
 {id:'orbit',name:'Orbit',description:'Dark brown astronomical rings and crisp typography',bg:'#201713',fg:'#f7f0e6',muted:'#e1a87c',font:'Arial, sans-serif',accent:'#ed6a2c'},
] as const
export type TemplateId=typeof templates[number]['id']
type Props={template:TemplateId;title:string;subtitle:string;art?:string;imageOnly?:boolean;svgRef?:Ref<SVGSVGElement>;thumbnail?:boolean}
function wrap(text:string,max:number,maxLines:number){
 const words=text.trim().split(/\s+/).flatMap(word=>word.length>max?word.match(new RegExp('.{1,'+max+'}','gu'))||[]:[word])
 const lines:string[]=[];let line=''
 for(const word of words){if(line&&line.length+word.length+1>max){lines.push(line);line=word}else line+=(line?' ':'')+word}
 if(line)lines.push(line)
 if(lines.length>maxLines){lines.length=maxLines;lines[maxLines-1]=lines[maxLines-1].slice(0,max-1)+'…'}
 return lines
}
export function CardArt({template,title,subtitle,art,imageOnly=false,svgRef,thumbnail=false}:Props){
 const t=templates.find(v=>v.id===template)||templates[0], split=template==='split'||template==='field', narrow=split||template==='forge'||template==='orbit'||template==='signal', x=template==='terminal'?86:64, titleWidth=split?650:narrow?760:1072, titleSize=title.length>65?46:64
 const titleLines=wrap(title,narrow?26:38,titleSize===46?4:3), subLines=wrap(subtitle,narrow?42:65,2), titleStart=split?215:template==='quote'?285:template==='terminal'?235:230
 return <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" ref={svgRef} role={thumbnail?'presentation':'img'} aria-label={thumbnail?undefined:title} className={thumbnail?'card-thumbnail':'image-card-preview card-'+template}><rect width="1200" height="630" fill={t.bg}/>
 {art&&imageOnly?<image href={art} x="0" y="0" width="1200" height="630" preserveAspectRatio="xMidYMid slice"/>:<>
 {template==='forge'&&<><circle cx="1060" cy="85" r="300" fill="#6a2f1d"/><circle cx="1040" cy="95" r="224" fill="#ad4e28"/><circle cx="1040" cy="95" r="140" fill="#ed6a2c"/><path d="M0 590H1200" stroke={t.accent} strokeWidth="12"/></>}
 {template==='paper'&&<><path d="M65 108H1135M65 556H1135" stroke={t.accent} strokeWidth="3"/><path d="M1000 55V150M1025 55V150" stroke="#d5b797" strokeWidth="12"/></>}
 {template==='split'&&<><rect x="770" width="430" height="630" fill={t.accent}/><path d="M780 0L1200 390M800 100L1200 490M800 210L1200 600" stroke="#9d3417" strokeWidth="8" opacity=".6"/><circle cx="990" cy="308" r="112" fill="#ffb07c"/></>}
 {template==='terminal'&&<><rect x="44" y="48" width="1112" height="534" rx="22" fill="#1e1a16" stroke="#76513a" strokeWidth="4"/><circle cx="85" cy="90" r="9" fill={t.accent}/><circle cx="114" cy="90" r="9" fill="#e9b748"/><circle cx="143" cy="90" r="9" fill="#7c936a"/><path d="M64 130H1134" stroke="#76513a" strokeWidth="2"/><text x="85" y="186" fill={t.accent} fontFamily="monospace" fontSize="26">&gt;_</text></>}
 {template==='signal'&&<><path d="M975 0h225v630H975l-90-315z" fill="#f6b187"/><path d="M1000 0V630M1032 0V630M1064 0V630" stroke="#2f2016" strokeWidth="5" opacity=".52"/><path d="M64 140h125" stroke={t.fg} strokeWidth="9"/></>}
 {template==='field'&&<><path d="M748 0H1200V630H748Z" fill="#ccb18c"/>{Array.from({length:6},(_,i)=><path key={i} d={'M775 '+(65+i*95)+'H1170'} stroke="#a58d72" strokeWidth="2"/>)}<circle cx="985" cy="285" r="133" fill="none" stroke="#76513a" strokeWidth="4"/><path d="M870 285H1100M985 170V400" stroke="#76513a" strokeWidth="3"/><circle cx="985" cy="285" r="26" fill={t.accent}/></>}
 {template==='quote'&&<><text x="55" y="242" fontFamily="Georgia, serif" fontSize="260" fill={t.accent} opacity=".72">“</text><path d="M64 551h1072" stroke={t.accent} strokeWidth="3"/></>}
 {template==='orbit'&&<><circle cx="1070" cy="155" r="270" fill="none" stroke="#74462f" strokeWidth="4"/><circle cx="1070" cy="155" r="200" fill="none" stroke={t.accent} strokeWidth="4"/><circle cx="1070" cy="155" r="120" fill="#6b311d"/><circle cx="920" cy="23" r="13" fill="#f3bd94"/></>}
 {art&&(split?<image href={art} x="770" width="430" height="630" preserveAspectRatio="xMidYMid slice"/>:<><image href={art} width="1200" height="630" preserveAspectRatio="xMidYMid slice"/><rect width="1200" height="630" fill="#16110e" opacity=".72"/></>)}
 <text x={x} y={template==='terminal'?165:100} fontSize="22" fontFamily="Arial, sans-serif" letterSpacing="3" fontWeight="700" fill={art&&!split?'#f7d2bc':t.accent}>{template==='terminal'?'POST / LOG':'POSTFORGE / STUDIO'}</text>
 <text x={x} y={titleStart} fontFamily={t.font} fontSize={titleSize} fontWeight={template==='forge'||template==='paper'||template==='quote'?'500':'700'} fill={art&&!split?'#fff5ea':t.fg}>{titleLines.map((line,i)=><tspan key={i} x={x} dy={i===0?0:titleSize*1.12} textLength={Math.min(titleWidth, Math.max(1,line.length*titleSize*.48))} lengthAdjust="spacingAndGlyphs">{line}</tspan>)}</text>
 <text x={x} y={Math.min(545,titleStart+Math.max(1,titleLines.length-1)*titleSize*1.12+65)} fontFamily="Arial, sans-serif" fontSize="30" fill={art&&!split?'#f4d4bc':t.muted}>{subLines.map((line,i)=><tspan key={i} x={x} dy={i===0?0:36}>{line}</tspan>)}</text>
 </>}
 </svg>
}
export function promptFromPost(caption:string,title:string,template:TemplateId){const t=templates.find(v=>v.id===template)||templates[0];return ('Create a professional LinkedIn visual, landscape composition, inspired by '+t.description+'. Depict only the real topic and evidence from the post. No invented metrics, credentials, charts, or logos. No text unless explicitly requested. Leave room for a readable title. Topic: '+title.slice(0,180)+'\nPost context: '+caption.slice(0,2200)).slice(0,3500)}
export async function exportCanvas(svg:SVGSVGElement):Promise<string>{
 const markup=new XMLSerializer().serializeToString(svg),url=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml;charset=utf-8'}))
 try{const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error('Could not render card.'));img.src=url})
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable.');ctx.drawImage(img,0,0,1200,630);return canvas.toDataURL('image/png')
 }finally{URL.revokeObjectURL(url)}
}
