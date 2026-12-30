export type VideoIdeas = { mode: 'starter' | 'ai'; titles: string[]; description: string; hashtags: string[] }

export function buildVideoStarter(topic: string, audience: string): VideoIdeas {
  const subject = topic.trim().slice(0, 160)
  const forWhom = audience.trim().slice(0, 120)
  const keywords = subject.normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? []
  const stopWords = new Set(['how', 'the', 'a', 'an', 'to', 'of', 'in', 'and', 'i', 'my', 'into', 'for', 'with', 'what', 'is'])
  const tags = [...new Set(keywords.filter(word => word.length > 2 && !stopWords.has(word.toLowerCase())).map(word => `#${word}`))].slice(0, 4)
  return { mode: 'starter', titles: [subject, `${subject}: a practical walkthrough`, `What to know about ${subject}`].map(title => title.slice(0, 100)), description: `A video exploring ${subject}${forWhom ? ` for ${forWhom}` : ''}. Add the steps, examples and lessons you plan to cover, then check every claim before publishing.`, hashtags: [...tags, '#Learning'] }
}
