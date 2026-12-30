import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildVideoStarter } from '../src/lib/videoIdeas.ts'
import handler, { normalizeIdeas } from '../api/generate-ideas.ts'
import postHandler from '../api/generate-post.ts'

test('starter output is labeled and grounded in user input', () => {
  const result = buildVideoStarter('Linux homelab basics', 'students')
  assert.equal(result.mode, 'starter')
  assert.equal(result.titles.length, 3)
  assert.match(result.description, /Linux homelab basics for students/)
  assert.ok(result.hashtags.includes('#Linux'))
  assert.ok(result.titles.every(title => title.length <= 100))
})

test('AI result validation rejects incomplete or duplicated title output', () => {
  assert.equal(normalizeIdeas({ titles: ['one', 'one', 'two'], description: 'test', hashtags: ['#topic'] }), null)
  assert.equal(normalizeIdeas({ titles: ['1','2','3'], description: '', hashtags: ['#topic'] }), null)
  assert.deepEqual(normalizeIdeas({ titles: ['1','2','3'], description: 'test', hashtags: ['#linux', 'linux', 3] }), { mode: 'ai', titles: ['1','2','3'], description: 'test', hashtags: ['#linux'] })
})

test('handler rejects unsupported methods and input, blocks all server-funded generation even when an owner key is configured', async () => {
  let code = 0; let data: unknown
  const response = { status(value: number) { code = value; return this }, json(value: unknown) { data = value }, setHeader() {} }
  await handler({ method: 'GET' }, response); assert.equal(code, 405)
  await handler({ method: 'POST', body: '{bad json' }, response); assert.equal(code, 400)
  const original = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY='fake-owner-key-for-regression-only'
  try { await handler({ method: 'POST', body: { topic: 'Linux' } }, response); assert.equal(code, 410); assert.match(JSON.stringify(data), /disabled/);postHandler({method:'POST'},response);assert.equal(code,410) }
  finally { if (original !== undefined) process.env.GEMINI_API_KEY = original;else delete process.env.GEMINI_API_KEY }
})
