import { randomUUID } from 'node:crypto';
import { pool } from '../utils/db';
import type { ContentInput, OptimizationContext } from './content-optimization.js';
import { ContentOptimizationError } from './content-optimization.js';

const draftColumns = `id, prompt_id AS "promptId",
  coalesce((SELECT text FROM prompt WHERE prompt.id=content_optimization_draft.prompt_id), 'General content optimization') AS "promptText",
  CASE WHEN prompt_id IS NULL THEN 'general' ELSE 'prompt' END AS mode, title, content, locale,
  created_at AS "createdAt", updated_at AS "updatedAt"`;
export async function listContentOptimization(brandId: string, options: { page?: number; pageSize?: number; locale?: string } = {}) {
  if (options.page === undefined && options.pageSize === undefined && options.locale === undefined) {
    const { rows } = await pool.query(`SELECT ${draftColumns} FROM content_optimization_draft
      WHERE brand_id=$1 ORDER BY created_at DESC, id`, [brandId]);
    return { drafts: rows };
  }
  const pageSize = options.pageSize ?? 20;
  const requestedPage = options.page ?? 1;
  const filters = ['brand_id=$1'];
  const filterParams: unknown[] = [brandId];
  if (options.locale) {
    filters.push(`locale=$${filterParams.length + 1}`);
    filterParams.push(options.locale);
  }
  const where = filters.join(' AND ');
  const [{ rows: countRows }, { rows }] = await Promise.all([
    pool.query(`SELECT count(*)::int AS total FROM content_optimization_draft WHERE ${where}`, filterParams),
    pool.query(`SELECT ${draftColumns} FROM content_optimization_draft
      WHERE ${where} ORDER BY created_at DESC, id LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}`,
    [...filterParams, pageSize, (requestedPage - 1) * pageSize])
  ]);
  const total = Number(countRows[0]?.total ?? 0);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
  if (page !== requestedPage) {
    const { rows: lastPageRows } = await pool.query(`SELECT ${draftColumns} FROM content_optimization_draft
      WHERE ${where} ORDER BY created_at DESC, id LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}`,
    [...filterParams, pageSize, (page - 1) * pageSize]);
    return { drafts: lastPageRows, total, page, pageSize };
  }
  return { drafts: rows, total, page, pageSize };
}

export async function getContentContext(brandId: string, promptId?: string): Promise<OptimizationContext> {
  // is_active controls future collection; historical GEO results remain eligible
  // for content optimization, just as they do in the dashboard.
  let row;
  if (promptId === undefined) {
    const { rows } = await pool.query(`SELECT name, domain, description, locale FROM brand
      WHERE id=$1 AND is_active=true`, [brandId]);
    row = rows[0];
    if (!row) throw new ContentOptimizationError(404, 'CONTENT_BRAND_NOT_FOUND', 'Active brand not found');
  } else {
    const { rows } = await pool.query(`SELECT p.id, p.text, p.category, p.intent,
        pr.name, pr.domain, pr.description, pr.locale
      FROM prompt p JOIN brand pr ON pr.id=p.brand_id
      WHERE p.id=$1 AND p.brand_id=$2 AND pr.is_active=true`, [promptId, brandId]);
    row = rows[0];
    if (!row) throw new ContentOptimizationError(404, 'CONTENT_PROMPT_NOT_FOUND', 'Prompt not found in brand');
    // Match the dashboard: all runs at the prompt's latest observation time must be unmentioned.
    const { rows: latest } = await pool.query(`SELECT id, mentioned FROM (
      SELECT id, mentioned, dense_rank() OVER (ORDER BY ran_at DESC) AS recency
      FROM prompt_run WHERE prompt_id=$1
    ) runs WHERE recency=1`, [promptId]);
    if (!latest.length || latest.some((run) => run.mentioned)) {
      throw new ContentOptimizationError(409, 'CONTENT_PROMPT_NOT_UNMENTIONED', 'Prompt must have GEO results whose latest runs are all unmentioned');
    }
  }
  const [geo, facts, competitors] = await Promise.all([
    promptId === undefined ? Promise.resolve({ rows: [] }) : pool.query(`SELECT r.id, r.provider, r.answer, r.mentioned, r.ran_at AS "ranAt",
      (SELECT coalesce(jsonb_agg(jsonb_build_object('url', c.url, 'title', c.title)), '[]'::jsonb)
       FROM citation c WHERE c.prompt_run_id=r.id AND c.brand_id=$2) AS citations
      FROM prompt_run r WHERE r.prompt_id=$1 ORDER BY r.ran_at DESC LIMIT 30`, [promptId, brandId]),
    pool.query(`SELECT fact_type AS "factType", value, source_url AS "sourceUrl" FROM entity_fact
      WHERE brand_id=$1 AND status='active' ORDER BY confidence DESC LIMIT 30`, [brandId]),
    pool.query(`SELECT name, domain, mention_count AS "mentionCount", average_position AS "averagePosition"
      FROM competitor WHERE brand_id=$1 ORDER BY mention_count DESC LIMIT 20`, [brandId])
  ]);
  return {
    brand: { name: row.name, domain: row.domain, description: row.description, locale: row.locale },
    prompt: promptId === undefined ? null : { id: row.id, text: row.text, category: row.category, intent: row.intent },
    geoResults: geo.rows, facts: facts.rows, competitors: competitors.rows
  };
}

export async function saveContentDraft(brandId: string, input: ContentInput, generated: {
  title: string; content: string; research: unknown; provider: string; model: string
}, locale: string) {
  const { rows } = await pool.query(`INSERT INTO content_optimization_draft
    (id, brand_id, prompt_id, title, content, locale, research)
    VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) RETURNING ${draftColumns}`,
  [randomUUID(), brandId, input.mode === 'general' ? null : input.promptId, generated.title, generated.content, locale,
    JSON.stringify({ research: generated.research, provider: generated.provider, model: generated.model })]);
  return { draft: rows[0] };
}

export async function updateContentDraft(brandId: string, draftId: string, content: string) {
  const { rows } = await pool.query(`UPDATE content_optimization_draft SET content=$3, updated_at=now()
    WHERE id=$1 AND brand_id=$2 RETURNING ${draftColumns}`, [draftId, brandId, content]);
  return rows[0] ? { draft: rows[0] } : null;
}

export async function deleteContentDraft(brandId: string, draftId: string) {
  const { rowCount } = await pool.query(`DELETE FROM content_optimization_draft
    WHERE id=$1 AND brand_id=$2`, [draftId, brandId]);
  return (rowCount ?? 0) > 0;
}
