import { sql } from 'drizzle-orm'
import { citation, promptRun } from '../db/schema'
import { brandDomainUrlPattern } from './brand-domain'

export function qualifiedBrandMentionCondition(brandDomain: string) {
  const domainPattern = brandDomainUrlPattern(brandDomain)
  return domainPattern ? sql<boolean>`(${promptRun.mentioned} = true and exists (
    select 1 from ${citation} where ${citation.promptRunId} = ${promptRun.id}
    and trim(${citation.url}) ~* ${domainPattern}
  ))` : sql<boolean>`false`
}
