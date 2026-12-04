import { and, desc, eq } from 'drizzle-orm'
import { createError } from 'h3'
import { apiKey, endpoint } from '../data/chatgpt'
import { config } from '../data/config'
import { generatePromptSuggestions } from '../data/prompt-suggestions'
import { brand, competitor, entityFact, prompt } from '../db/schema'
import { db } from './db'

export async function getBrandPromptSuggestions(item: typeof brand.$inferSelect, mode: 'full' | 'supplement') {
  if (!item.isActive) throw createError({ statusCode: 404, statusMessage: 'Active brand not found' })
  if (config.MOCK_PROVIDERS || !apiKey || !endpoint) {
    throw createError({ statusCode: 503, statusMessage: 'Prompt generation is not configured' })
  }
  const [facts, competitors, existingPrompts] = await Promise.all([
    db.select({ factType: entityFact.factType, value: entityFact.value }).from(entityFact)
      .where(and(eq(entityFact.brandId, item.id), eq(entityFact.status, 'active')))
      .orderBy(desc(entityFact.confidence)).limit(30),
    db.select({ name: competitor.name, domain: competitor.domain }).from(competitor)
      .where(eq(competitor.brandId, item.id)).orderBy(desc(competitor.mentionCount)).limit(20),
    mode === 'supplement'
      ? db.select({ text: prompt.text, category: prompt.category, intent: prompt.intent }).from(prompt)
        .where(eq(prompt.brandId, item.id)).limit(500)
      : Promise.resolve([])
  ])
  try {
    const result = await generatePromptSuggestions({ ...item, facts, competitors }, { mode, existingPrompts })
    return {
      ...(mode === 'supplement' ? { mode } : {}),
      brandId: item.id,
      generatedFrom: { ...result.analysis, domain: item.domain },
      suggestions: result.suggestions
    }
  } catch (error) {
    console.error('[prompt suggestions]', { brandId: item.id, error })
    throw createError({ statusCode: 502, statusMessage: 'Unable to generate brand prompt suggestions' })
  }
}
