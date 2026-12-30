import {test,expect} from '@playwright/test'
const key='mock-user-limited-key'
const providers=[
 {id:'gemini',name:'Google Gemini',endpoint:'https://generativelanguage.googleapis.com/v1beta/models/mock-model:generateContent'},
 {id:'groq',name:'Groq',endpoint:'https://api.groq.com/openai/v1/chat/completions'},
 {id:'cerebras',name:'Cerebras',endpoint:'https://api.cerebras.ai/v1/chat/completions'},
 {id:'xai',name:'xAI Grok',endpoint:'https://api.x.ai/v1/chat/completions'}
]
test('four direct providers use only user-owned keys and selected platform',async({page})=>{
 await page.goto('/settings')
 let requests=0
 const content=JSON.stringify({caption:'Truthful mock post',hashtags:['#Linux'],imageTitle:'Linux lab',imageSubtitle:'Local practice'})
 for(const provider of providers){
  await page.route(provider.endpoint,async r=>{
   requests++;const req=r.request()
   expect(req.headers()[provider.id==='gemini'?'x-goog-api-key':'authorization']).toBe(provider.id==='gemini'?key:'Bearer '+key)
   expect(req.postData()).toContain('Instagram')
   await r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:provider.id==='gemini'?{candidates:[{content:{parts:[{text:content}]}}]}:{choices:[{message:{content}}]}})
  })
  await page.getByLabel('AI provider').selectOption(provider.id)
  await page.getByLabel('Model ID').fill('mock-model')
  await page.getByLabel(provider.name+' API key').fill(key)
  await page.getByText('Allow direct requests with my key').click()
  await page.getByRole('button',{name:'Use key'}).click()
  await page.getByRole('link',{name:'Home'}).click()
  await page.getByRole('button',{name:'New post'}).click()
  await page.getByLabel('Social platform').selectOption('instagram')
  await page.getByLabel('Your topic').fill('My local Linux lab')
  await page.getByRole('button',{name:'Generate AI draft'}).click()
  await expect(page.getByLabel('Caption')).toHaveValue('Truthful mock post')
  expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toContain(key)
  await page.getByRole('link',{name:'Settings'}).click()
  await page.getByRole('button',{name:'Disconnect '+provider.name}).click()
 }
 expect(requests).toBe(4)
})
test('local image and platform persist, export text and image, no video',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.addInitScript(()=>localStorage.setItem('postforge.layout','astryx'))
 await page.goto('/')
 await expect(page.locator('html')).toHaveAttribute('data-layout','material')
 await page.getByLabel('Appearance').selectOption('dark')
 await page.screenshot({path:'../PostForge-MVP-home-390.png',fullPage:true})
 await page.getByRole('button',{name:'New post'}).click()
 await page.getByLabel('Social platform').selectOption('x')
 await page.getByLabel('Your topic').fill('My local Linux lab')
 await page.getByLabel('Notes and evidence').fill('Practiced SSH in a local lab.')
 await page.screenshot({path:'../PostForge-MVP-create-390.png',fullPage:true})
 await page.getByRole('button',{name:'Create starter draft'}).click()
 const caption=await page.getByLabel('Caption').inputValue();await page.getByText('Hashtags',{exact:true}).click();const tags=await page.getByLabel('Hashtags').inputValue();expect(Array.from(caption+'\n\n'+tags).length).toBeLessThanOrEqual(280)
 await page.getByRole('button',{name:'Next: visual'}).click()
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=16;c.height=16;c.getContext('2d')!.fillRect(0,0,16,16);return c.toDataURL().split(',')[1]})
 await page.getByLabel('Upload visual image').setInputFiles({name:'local.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
 await expect(page.locator('.image-card-preview image')).toHaveCount(1)
 await page.getByRole('button',{name:'Save draft'}).click()
 await expect(page.getByRole('button',{name:/My local Linux lab/})).toBeVisible()
 await page.reload()
 await page.getByRole('button',{name:/My local Linux lab/}).click()
 await expect(page.getByLabel('Social platform')).toHaveValue('x')
 await page.getByRole('button',{name:'Next: visual'}).click()
 await expect(page.locator('.image-card-preview image')).toHaveCount(1)
 await page.getByRole('button',{name:'Next: review'}).click()
 const text=page.waitForEvent('download');await page.getByRole('button',{name:'Download text'}).click();expect((await text).suggestedFilename()).toMatch(/\.txt$/)
 const image=page.waitForEvent('download');await page.getByRole('button',{name:'Download image card'}).click();expect((await image).suggestedFilename()).toMatch(/\.png$/)
 await expect(page.getByRole('button',{name:'Copy & open X'})).toBeVisible()
 await page.getByRole('button',{name:'2 Visual'}).click();await page.getByRole('button',{name:'Remove image'}).click();await page.getByRole('button',{name:'Paper note'}).click();await page.getByRole('button',{name:'Next: review'}).click();await page.evaluate(()=>scrollTo(0,0))
 await page.screenshot({path:'../PostForge-MVP-review-390.png',fullPage:true})
 await page.setViewportSize({width:1366,height:768})
 await page.screenshot({path:'../PostForge-MVP-review-1366.png',fullPage:true})
 await page.getByRole('link',{name:'Settings'}).click()
 await page.screenshot({path:'../PostForge-MVP-settings-1366.png',fullPage:true})
})
