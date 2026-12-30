type Request = { method?: string; body?: unknown }
type Response = { status: (code: number) => Response; json: (value: unknown) => void; setHeader: (key: string, value: string) => void }
const clean = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : ''

export function normalizeIdeas(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const titles = Array.isArray(record.titles) ? [...new Set(record.titles.map(title => clean(title, 100)).filter(Boolean))].slice(0, 3) : []
  const description = clean(record.description, 1500)
  const hashtags = Array.isArray(record.hashtags) ? [...new Set(record.hashtags.map(tag => clean(tag, 60).replace(/[^\p{L}\p{N}_]/gu, '')).filter(Boolean).map(tag => `#${tag}`))].slice(0, 6) : []
  return titles.length === 3 && description && hashtags.length ? { mode: 'ai', titles, description, hashtags } : null
}

export default async function handler(request: Request, response: Response) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  if (request.method !== 'POST') { response.setHeader('Allow', 'POST'); response.status(405).json({ error: 'Use POST.' }); return }
  let body = request.body
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = null } }
  const record = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const topic = clean(record.topic, 300)
  if (!topic) { response.status(400).json({ error: 'Enter a video topic.' }); return }
  response.status(410).json({error:'Server-funded generation is disabled. Connect your own OpenRouter key or use the offline starter.'})
}
