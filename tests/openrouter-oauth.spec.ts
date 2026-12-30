import {test,expect} from '@playwright/test'
import {createHash} from 'node:crypto'
const PENDING='postforge.openrouter.pkce'
const mockKey='mock-issued-inference-key'
for(const width of [390,1366]){
 test(`OAuth success, user-funded mock inference and disconnect at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:768})
  let auth:URL|null=null,exchanges=0,requests=0
  const logs:string[]=[];page.on('console',message=>logs.push(message.text()))
  await page.route('https://openrouter.ai/auth**',async route=>{
   auth=new URL(route.request().url())
   const callback=new URL(auth.searchParams.get('callback_url')!)
   callback.search=new URLSearchParams({code:'mock-code',state:auth.searchParams.get('state')!}).toString()
   await route.fulfill({status:302,headers:{location:callback.href},body:''})
  })
  await page.route('https://openrouter.ai/api/v1/auth/keys',async route=>{
   exchanges++
   const body=route.request().postDataJSON()
   expect(body.code).toBe('mock-code')
   expect(body.code_challenge_method).toBe('S256')
   expect(createHash('sha256').update(body.code_verifier).digest('base64url')).toBe(auth!.searchParams.get('code_challenge'))
   await route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{key:mockKey}})
  })
  await page.route('https://openrouter.ai/api/v1/chat/completions',async route=>{
   requests++
   expect(route.request().headers().authorization).toBe('Bearer '+mockKey)
   expect(route.request().postDataJSON().model).toBe('openrouter/free')
   await route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{choices:[{message:{content:JSON.stringify({caption:'Truthful mock OAuth draft',hashtags:['#Linux'],imageTitle:'Linux lab',imageSubtitle:'Local practice'})}}]}})
  })
  await page.route('https://openrouter.ai/api/v1/images/models',r=>r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{data:[{id:'mock/image:free',name:'Free image',architecture:{input_modalities:['text'],output_modalities:['image']}}]}}))
  const b64=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=10;canvas.height=10;const c=canvas.getContext('2d')!;c.fillStyle='#a44219';c.fillRect(0,0,10,10);return canvas.toDataURL().split(',')[1]})
  await page.route('https://openrouter.ai/api/v1/images',async route=>{
   expect(route.request().headers().authorization).toBe('Bearer '+mockKey)
   expect(route.request().postDataJSON().model).toBe('mock/image:free')
   await route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{data:[{b64_json:b64,media_type:'image/png'}]}})
  })
  await page.goto('/settings')
  await expect(page.getByLabel('Interface style')).toHaveValue('material')
  if(width===1366){await page.getByLabel('Interface style').selectOption('material');await page.reload();await expect(page.getByLabel('Interface style')).toHaveValue('material')}
  await page.getByRole('button',{name:'Connect with OpenRouter'}).click()
  await expect(page.getByText('OpenRouter connected · this tab')).toBeVisible()
  expect(exchanges).toBe(1)
  const current=new URL(page.url());expect(current.pathname).toBe('/settings');expect(current.search).toBe('');expect(current.hash).toBe('')
  expect(auth!.searchParams.get('limit')).toBe('1.00')
  const storage=await page.evaluate(k=>({pending:sessionStorage.getItem(k),local:JSON.stringify(localStorage),session:JSON.stringify(sessionStorage)}),PENDING)
  expect(storage.pending).toBeNull();expect(storage.local).not.toContain(mockKey);expect(storage.session).not.toContain(mockKey)
  await page.getByRole('navigation',{name:width<768?'Mobile navigation':'Primary navigation'}).getByRole('link',{name:'Home'}).click()
  await page.getByRole('button',{name:'New post'}).click()
  await page.getByLabel('Your topic').fill('Linux homelab basics')
  await page.getByRole('button',{name:'Generate AI draft'}).click()
  await expect(page.getByLabel('Caption')).toHaveValue('Truthful mock OAuth draft');expect(requests).toBe(1)
  await page.getByRole('button',{name:'Next: visual'}).click()
  await page.getByRole('button',{name:'Generate your own image'}).click()
  await page.getByRole('button',{name:'Load image models'}).click()
  await page.getByLabel('Image model').selectOption('mock/image:free')
  await page.getByRole('button',{name:'Generate one image'}).click()
  await expect(page.getByText('Image ready. Review before sharing.')).toBeVisible()
  expect(logs.join(' ')).not.toContain(mockKey)
  await page.getByRole('link',{name:'Settings'}).click()
  await page.getByRole('button',{name:'Disconnect OpenRouter'}).click()
  await expect(page.getByLabel('OpenRouter API key')).toHaveValue('')
  await page.goto('/oauth/openrouter?code=mock-code&state='+auth!.searchParams.get('state')!)
  await expect(page.getByText(/expired or could not be verified/)).toBeVisible()
  expect(exchanges).toBe(1);expect(new URL(page.url()).search).toBe('')
  await expect(page.getByLabel('OpenRouter API key')).toHaveValue('')
 })
}
test('invalid OAuth callback and provider errors are stripped, not exchanged or retained',async({page})=>{
 let exchanges=0
 await page.route('https://openrouter.ai/api/v1/auth/keys',r=>{exchanges++;return r.fulfill({status:403,headers:{'Access-Control-Allow-Origin':'*'},body:'private rejected response'})})
 await page.goto('/settings')
 const origin=new URL(page.url()).origin,state='b'.repeat(43),verifier='v'.repeat(43)
 for(const mode of ['missing','stale','mismatched','denied','provider-error']){
  await page.evaluate(({key,origin,state,verifier,mode})=>{sessionStorage.setItem(key,JSON.stringify({state,verifier,createdAt:Date.now()-(mode==='stale'?1000000:0),callback:origin+'/oauth/openrouter'}))},{key:PENDING,origin,state,verifier,mode})
  const query=mode==='missing'?'?code=mock':mode==='denied'?'?error=access_denied':'?code=mock&state='+(mode==='mismatched'?'c'.repeat(43):state)
  await page.goto('/oauth/openrouter'+query)
  await expect(page.getByRole('button',{name:'Connect with OpenRouter'})).toBeVisible()
  await expect(page.getByText(mode==='denied'?/declined or failed/:mode==='missing'?/Invalid OpenRouter callback/:mode==='provider-error'?/Could not complete OpenRouter sign-in/:/expired or could not be verified/)).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/settings')
  expect(new URL(page.url()).search).toBe('')
  expect(await page.evaluate(key=>sessionStorage.getItem(key),PENDING)).toBeNull()
  await expect(page.getByLabel('OpenRouter API key')).toHaveValue('')
 }
 expect(exchanges).toBe(1)
})
test('video is not exposed and legacy routes never called',async({page})=>{
 let calls=0
 await page.route('**/api/generate-*',r=>{calls++;return r.fulfill({status:500})})
 await page.goto('/ideas')
 await expect(page).toHaveURL(/dashboard/)
 await page.getByRole('link',{name:'Settings'}).click()
 await expect(page.getByText('YouTube video ideas')).toHaveCount(0)
 expect(calls).toBe(0)
})
