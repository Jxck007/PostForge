import {test,expect} from '@playwright/test'
const url='https://openrouter.ai/api/v1/chat/completions'
const content=JSON.stringify({caption:'A topic grounded in supplied notes.',hashtags:['#Linux'],imageTitle:'A local lab',imageSubtitle:'Learning notes'})
test('OAuth, all writing modes and top provider notifications on phone',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.route('https://openrouter.ai/auth**',r=>{const auth=new URL(r.request().url()),cb=new URL(auth.searchParams.get('callback_url')!);cb.search=new URLSearchParams({code:'mock-code',state:auth.searchParams.get('state')!}).toString();return r.fulfill({status:302,headers:{location:cb.href}})})
 await page.route('https://openrouter.ai/api/v1/auth/keys',r=>r.fulfill({json:{key:'mock-ephemeral-key'}}))
 await page.goto('/settings');await page.getByRole('button',{name:'Connect with OpenRouter'}).click();await expect(page.getByText('OpenRouter connected · this tab')).toBeVisible()
 const nav=page.getByRole('navigation',{name:'Mobile navigation'})
 let calls=0
 let reply:{status:number;json:unknown;headers?:Record<string,string>}={status:200,json:{choices:[{message:{content}}]}}
 await page.route(url,async r=>{calls++;const request=r.request().postDataJSON();expect(request.model).toBe('openrouter/free');expect(request.response_format.type).toBe('json_object');expect(request.provider.max_price).toEqual({prompt:0,completion:0});expect(request.provider.allow_fallbacks).toBe(false);expect(r.request().headers().authorization).toBe('Bearer mock-ephemeral-key');await r.fulfill({...reply,headers:{'Access-Control-Allow-Origin':'*',...reply.headers}})})
 for(const mode of ['idea','project','topic']){
  await nav.getByRole('link',{name:'Home'}).click()
  if(mode==='topic'){
   await nav.getByRole('link',{name:'Discover'}).click();await page.getByRole('button',{name:/Linux habits/}).click();await page.getByRole('button',{name:'Use topic'}).click()
  }else{
   await page.getByRole('button',{name:mode==='idea'?'New post':'Project update'}).click();await page.getByLabel(mode==='project'?'Project or update title':'Your topic').fill('Learning Linux locally')
  }
  await page.getByLabel('Notes and evidence').fill('A local lab')
  await page.getByRole('button',{name:'Generate AI draft'}).click()
  await expect(page.getByLabel('Caption')).toHaveValue('A topic grounded in supplied notes.')
 }
 await nav.getByRole('link',{name:'Home'}).click();await page.getByRole('button',{name:'New post'}).click();await page.getByLabel('Your topic').fill('Learning Linux locally');await page.getByLabel('Notes and evidence').fill('Keep these notes')
 for(const [status,expected] of [[401,'API key rejected'],[403,'Access blocked'],[402,'Credit or budget limit'],[429,'Rate limit reached'],[200,'Rate limit reached'],[200,'Empty response'],[503,'Provider unavailable']] as const){
  reply={status,json:status===200?expected==='Empty response'?{choices:[{message:{content:''}}]}:{error:{code:429,message:'Sensitive upstream detail'}}:{error:{message:'Sensitive upstream detail'}},headers:status===429?{'Retry-After':'60','Access-Control-Expose-Headers':'Retry-After'}:{}}
  await page.getByRole('button',{name:'Generate AI draft'}).click()
  await expect(page.getByRole('alert')).toContainText(expected)
  await expect(page.getByRole('alert')).not.toContainText('Sensitive upstream detail')
  if(status===429){await expect(page.getByText(/Try after [01]m/)).toBeVisible();await page.screenshot({path:'../PostStudio-rate-limit-390.png'})}
  if(status===401)await page.screenshot({path:'../PostStudio-auth-error-390.png'})
  await expect(page.getByLabel('Notes and evidence')).toHaveValue('Keep these notes')
  await page.getByRole('button',{name:'Dismiss notification'}).click()
 }
 expect(calls).toBe(10)
 await page.unroute(url)
 // Deliberately leave an outstanding response and prove explicit cancellation restores the same brief.
 await page.route(url,async r=>{await new Promise(resolve=>setTimeout(resolve,1200));await r.abort().catch(()=>{})})
 await page.getByRole('button',{name:'Generate AI draft'}).click()
 await expect(page.getByRole('button',{name:'Cancel generation'})).toBeVisible()
 await page.getByRole('button',{name:'Cancel generation'}).click()
 await expect(page.getByRole('button',{name:'Generate AI draft'})).toBeEnabled()
 await expect(page.getByLabel('Notes and evidence')).toHaveValue('Keep these notes')
 expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toContain('mock-ephemeral-key')
})
test('unbranded export and direct LinkedIn URL despite clipboard denial',async({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'New post'}).click()
 await page.getByLabel('Your topic').fill('Learning Linux locally')
 await page.getByRole('button',{name:'Create starter draft'}).click()
 await page.getByRole('button',{name:'Next: visual'}).click()
 await expect(page.locator('.image-card-preview')).not.toContainText(/PostForge/i)
 await expect(page.getByRole('button',{name:'Generate your own image'})).toBeVisible()
 await page.getByRole('button',{name:'Next: review'}).click()
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('permission denied')}},configurable:true});const original=window.open;window.open=(...args)=>{(window as unknown as {opened:string}).opened=String(args[0]);return null};void original})
 await page.getByRole('button',{name:'Copy & open LinkedIn'}).click()
 await expect(page.getByRole('alert')).toContainText('Clipboard unavailable')
 expect(await page.evaluate(()=>(window as unknown as {opened:string}).opened)).toBe('https://www.linkedin.com/feed/')
 await expect(page.getByRole('link',{name:'Open LinkedIn manually'})).toHaveAttribute('href','https://www.linkedin.com/feed/')
})
