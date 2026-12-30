import { test, expect } from '@playwright/test'
const path = '/idea-machine/index.html'
const endpoint = 'https://openrouter.ai/api/v1/chat/completions'

for (const width of [320, 390, 1280]) {
  test('release idea workbench works without a key at '+width+'px', async ({ page }) => {
    await page.setViewportSize({width,height:844})
    let calls=0
    await page.route(endpoint, async route=>{calls++;await route.abort()})
    await page.goto(path)
    await expect(page.getByRole('heading',{name:'Good work. Better release copy.'})).toBeVisible()
    await page.locator('.segments label').filter({hasText:'Short film'}).click()
    await page.getByRole('button',{name:'Preview a non-AI example'}).click()
    await expect(page.getByText('Non-AI example',{exact:true})).toBeVisible()
    await expect(page.getByRole('textbox',{name:'Title 1'})).toHaveValue(/Short film/)
    await expect(page.getByRole('textbox',{name:'Description'})).toHaveValue(/night-shift worker/)
    await expect(page.getByRole('textbox',{name:'Hashtags'})).toHaveValue(/#ShortFilm/)
    expect(calls).toBe(0)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBeTruthy()
    await page.getByRole('textbox',{name:'Title 1'}).fill('Edited film title')
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download .txt/}).click()])
    expect(download.suggestedFilename()).toBe('youtube-release-ideas.txt')
    await page.screenshot({path:'test-results/idea-machine-'+width+'.png',fullPage:true})
  })
}
test('own-key AI output, free-only request, errors and no persistence',async({page})=>{
  let calls=0
  let responseCode=200
  const body={titles:['One Night Only','A Letter on the Last Train','A Quiet Encounter'],description:'A short film idea set at a quiet station.',hashtags:['#ShortFilm','#IndieFilm']}
  await page.route(endpoint,async route=>{
    calls++
    expect(route.request().headers().authorization).toBe('Bearer test-key-not-real')
    const request=route.request().postDataJSON()
    expect(request.model).toBe('openrouter/free')
    expect(request.provider.max_price).toEqual({prompt:0,completion:0})
    expect(request.provider.allow_fallbacks).toBe(false)
    expect(JSON.parse(request.messages[1].content).type).toBe('film')
    await route.fulfill({status:responseCode,headers:{'Content-Type':'application/json','Retry-After':'60','Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'Retry-After'},body:JSON.stringify({choices:[{message:{content:JSON.stringify(body)}}]})})
  })
  await page.goto(path)
  await page.locator('.segments label').filter({hasText:'Short film'}).click()
  await page.getByRole('button',{name:'Use an example'}).click()
  await page.getByRole('button',{name:/Generate ideas/}).click()
  await expect(page.getByRole('alert')).toContainText('Connect your own')
  await page.getByLabel('OpenRouter API key').fill('test-key-not-real')
  await page.getByRole('button',{name:'Connect',exact:true}).click()
  await page.getByRole('button',{name:/Generate ideas/}).click()
  await expect(page.getByText('AI draft',{exact:true})).toBeVisible()
  await expect(page.getByRole('textbox',{name:'Title 2'})).toHaveValue('A Letter on the Last Train')
  await expect(page.getByRole('textbox',{name:'Description'})).toHaveValue(body.description)
  await expect(page.getByRole('textbox',{name:'Hashtags'})).toHaveValue('#ShortFilm #IndieFilm')
  expect(calls).toBe(1)
  responseCode=429
  await page.getByRole('button',{name:/Generate ideas/}).click()
  await expect(page.getByRole('alert')).toContainText('Rate limit',{ignoreCase:true})
  await expect(page.getByRole('alert')).toContainText('Try after')
  await expect(page.getByRole('textbox',{name:'Title 2'})).toHaveValue('A Letter on the Last Train')
  expect(calls).toBe(2)
  responseCode=401
  await page.getByRole('button',{name:/Generate ideas/}).click()
  await expect(page.getByRole('alert')).toContainText('API key rejected')
  expect(calls).toBe(3)
  expect(await page.evaluate(()=>JSON.stringify(localStorage)+JSON.stringify(sessionStorage))).not.toContain('test-key-not-real')
  await page.reload()
  await expect(page.getByText('Not connected',{exact:true})).toBeVisible()
  await expect(page.getByText('No draft',{exact:true})).toBeVisible()
})
test('cancel a pending model request and retain the brief',async({page})=>{
  await page.route(endpoint,async route=>{await new Promise(resolve=>setTimeout(resolve,1000));await route.abort().catch(()=>{})})
  await page.goto(path)
  await page.getByRole('button',{name:'Use an example'}).click()
  await page.getByText('Connect your AI key',{exact:true}).click()
  await page.getByLabel('OpenRouter API key').fill('test-key-not-real')
  await page.getByRole('button',{name:'Connect',exact:true}).click()
  const topic=await page.locator('#topic').inputValue()
  await page.getByRole('button',{name:/Generate ideas/}).click()
  await page.getByRole('button',{name:'Cancel',exact:true}).click()
  await expect(page.getByText('Generation cancelled. Your brief is unchanged.',{exact:true})).toBeVisible()
  await expect(page.locator('#topic')).toHaveValue(topic)
  await expect(page.getByRole('button',{name:/Generate ideas/})).toBeEnabled()
})
