import type { MetadataRoute } from 'next'
import { abs } from '@/lib/server/seo'

const PRIVATE = ['/admin', '/api/', '/oauth/', '/mcp', '/invoice/']
/** Crawlers that fetch pages for AI search and answers. Named so the intent is explicit. */
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot']

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      ...AI_BOTS.map((userAgent) => ({ userAgent, allow: '/', disallow: PRIVATE })),
    ],
    sitemap: abs('/sitemap.xml'),
    host: abs('/'),
  }
}
