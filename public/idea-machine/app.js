import {generateIdeas,sampleIdeas,validKey} from './core.js'
const $=id=>document.getElementById(id)
const els=['brief','topic','audience','count','example','connection','key','useKey','disconnect','connectLabel','keyStatus','generate','cancel','sample','status','error','badge','empty','results','titles','description','hashtags','copyAll','download','outputStatus']
const ui=Object.fromEntries(els.map(id=>[id,$(id)]))
const example={
 song:{topic:'An acoustic indie song about returning to your hometown after years away, with warm guitar and a nostalgic mood.',audience:'Indie and acoustic music listeners'},
 film:{topic:'A quiet short film about a night-shift worker who discovers a forgotten letter on an empty train platform.',audience:'Independent film and festival audiences'}
}
let key='',request=null,epoch=0,result=null,resetTimer
const type=()=>new FormData(ui.brief).get('type')
const brief=()=>({type:type(),topic:ui.topic.value,audience:ui.audience.value})
function setError(e){
 clearInterval(resetTimer)
 ui.error.hidden=!e
 if(!e){ui.error.textContent='';return}
 const update=()=>{const remaining=e.retryAt?Math.max(0,Math.ceil((e.retryAt-Date.now())/1000)):null;ui.error.textContent=e.message+(remaining===null?'':remaining?'\nTry after '+remaining+'s.':'\nReset time reached.')}
 update()
 if(e.retryAt)resetTimer=setInterval(()=>{update();if(Date.now()>=e.retryAt)clearInterval(resetTimer)},1000)
}
function state(busy){
 ui.generate.disabled=busy;ui.cancel.hidden=!busy;ui.sample.disabled=busy;ui.example.disabled=busy;ui.useKey.disabled=busy;ui.disconnect.disabled=busy
 ui.generate.textContent=busy?'Generating…':'✳ Generate ideas  ↗'
 document.querySelector('.output').setAttribute('aria-busy',String(busy))
}
function show(resultData){
 result=resultData;ui.empty.hidden=true;ui.results.hidden=false
 ui.badge.textContent=result.mode==='ai'?'AI draft':'Non-AI example';ui.badge.className='badge '+(result.mode==='ai'?'ai':'sample-badge')
 ui.titles.replaceChildren()
 result.titles.forEach((value,index)=>{
  const line=document.createElement('div');line.className='title-line'
  const number=document.createElement('span');number.className='number';number.textContent='0'+(index+1)
  const input=document.createElement('textarea');input.rows=2;input.maxLength=100;input.id='title'+index;input.setAttribute('aria-label','Title '+(index+1));input.value=value
  const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent='Copy';button.setAttribute('aria-label','Copy title '+(index+1));button.addEventListener('click',()=>copy(input.value,'Title copied.'))
  line.append(number,input,button);ui.titles.append(line)
 })
 ui.description.value=result.description;ui.hashtags.value=result.hashtags.join(' ');ui.outputStatus.textContent=''
}
function packageText(){
 if(!result)return ''
 return ['YouTube title angles',...Array.from({length:3},(_,i)=>(i+1)+'. '+$('title'+i).value),'','Description',ui.description.value,'','Hashtags',ui.hashtags.value].join('\n')
}
async function copy(value,message){
 try{await navigator.clipboard.writeText(value);ui.outputStatus.textContent=message}
 catch{ui.outputStatus.textContent='Clipboard unavailable. Select and copy the text, or download it.'}
}
function count(){ui.count.textContent=ui.topic.value.length+' / 300'}
function useExample(){const e=example[type()];ui.topic.value=e.topic;ui.audience.value=e.audience;count()}
ui.topic.addEventListener('input',count)
ui.example.addEventListener('click',useExample)
ui.useKey.addEventListener('click',()=>{
 const v=ui.key.value.trim()
 if(!validKey(v)){setError(new Error('Enter a valid OpenRouter API key without spaces.'));ui.key.focus();return}
 key=v;ui.key.value='';ui.keyStatus.textContent='Connected for this tab';ui.connectLabel.textContent='Your AI key';ui.disconnect.hidden=false;ui.connection.open=false;setError(null);ui.status.textContent='Key ready. It is not saved by this app.'
})
ui.disconnect.addEventListener('click',()=>{key='';ui.key.value='';ui.keyStatus.textContent='Not connected';ui.connectLabel.textContent='Connect your AI key';ui.disconnect.hidden=true;ui.status.textContent='Key cleared from this tab.';setError(null)})
ui.sample.addEventListener('click',()=>{
 setError(null)
 if(!ui.topic.value.trim())useExample()
 try{show(sampleIdeas(brief()));ui.status.textContent='Example only. No model call was made.'}
 catch(e){setError(e)}
})
ui.brief.addEventListener('submit',async event=>{
 event.preventDefault();if(request)return
 if(!ui.topic.value.trim()){ui.topic.focus();return}
 if(!key){setError(new Error('Connect your own OpenRouter key to use AI generation. You can preview an example without a key.'));ui.connection.open=true;ui.key.focus();return}
 const token=++epoch,controller=new AbortController();request=controller
 setError(null);state(true);ui.status.textContent='Sending your idea to the free-only model…'
 try{const draft=await generateIdeas(key,brief(),{signal:controller.signal})
 if(token!==epoch)return;show(draft);ui.status.textContent='Draft ready. Review and edit before sharing.'
 }catch(e){if(token===epoch){setError(e);ui.status.textContent='Your input and any previous package are unchanged.'}}
 finally{if(token===epoch){request=null;state(false)}}
})
ui.cancel.addEventListener('click',()=>{if(request){epoch++;request.abort();request=null;state(false);ui.status.textContent='Generation cancelled. Your brief is unchanged.';setError(null);ui.generate.focus()}})
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',()=>copy($(button.dataset.copy).value,'Copied.')))
ui.copyAll.addEventListener('click',()=>copy(packageText(),'Package copied.'))
ui.download.addEventListener('click',()=>{
 const url=URL.createObjectURL(new Blob([packageText()],{type:'text/plain;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='youtube-release-ideas.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
})
