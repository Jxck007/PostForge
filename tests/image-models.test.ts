import test from 'node:test'
import assert from 'node:assert/strict'
import {parseImageModels,rasterDataUri,requestImage} from '../src/lib/imageModels.ts'
const free={id:'example/image:free',name:'Free',architecture:{input_modalities:['text'],output_modalities:['image']}}
const paid={id:'example/image-paid',name:'Paid',input_modalities:[{type:'text'}],output_modalities:[{type:'image'}]}
const textOnly={id:'example/text',architecture:{input_modalities:['text'],output_modalities:['text']}}
const models=parseImageModels({data:[free,paid,textOnly]})
const b64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ9kAAAAASUVORK5CYII='
test('catalog filters text-only models, requires text input and image output',()=>{assert.deepEqual(models.map(m=>m.id),[free.id,paid.id]);assert.equal(models[0].free,true);assert.equal(models[1].free,false);assert.throws(()=>parseImageModels({}),/unavailable/)})
test('raster validation rejects SVG, malformed base64, unknown remote URLs and mime mismatch',()=>{
 assert.equal(rasterDataUri({data:[{b64_json:b64,media_type:'image/png'}]}),'data:image/png;base64,'+b64)
 assert.throws(()=>rasterDataUri({data:[{b64_json:b64,media_type:'image/svg+xml'}]}),/PNG/)
 assert.throws(()=>rasterDataUri({data:[{url:'https://example.com/private'}]}),/invalid/)
 assert.throws(()=>rasterDataUri({data:[{b64_json:'invalid!'}]}),/invalid/)
})
test('one explicit request; paid and text-only models blocked before network',async t=>{
 const fetchMock=t.mock.method(globalThis,'fetch',async(url,init)=>{
  assert.equal(String(url),'https://openrouter.ai/api/v1/images')
  assert.equal(init.headers.Authorization,'Bearer mock-test-key')
  const body=JSON.parse(init.body)
  assert.equal(body.model,free.id);assert.equal(body.n,1);assert.equal(body.response_format,'b64_json');assert.equal(body.provider.allow_fallbacks,false);assert.equal(body.prompt,'Visual about Linux')
  return new Response(JSON.stringify({data:[{b64_json:b64,media_type:'image/png'}]}))
 })
 await assert.rejects(requestImage('mock-test-key',paid.id,models,'Visual about Linux',false),/charges/)
 await assert.rejects(requestImage('mock-test-key',textOnly.id,models,'Visual',true),/model/)
 assert.equal(fetchMock.mock.callCount(),0)
 assert.match(await requestImage('mock-test-key',free.id,models,'Visual about Linux',false),/^data:image\/png;base64,/)
 assert.equal(fetchMock.mock.callCount(),1)
})
test('unavailable provider never retries or switches to paid',async t=>{
 const fn=t.mock.method(globalThis,'fetch',async()=>new Response('',{status:503}))
 await assert.rejects(requestImage('mock-test-key',free.id,models,'Visual',false),/503/)
 assert.equal(fn.mock.callCount(),1)
})
