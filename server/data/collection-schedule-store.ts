import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool } from '../utils/db';
import { nextScheduleRun, type ScheduleInput } from './collection-schedule.js';
import type { BrandCollectionRequest } from './types.js';

const scheduleFields = `s.id, s.name, s.frequency, s.run_time AS time, s.weekday, s.timezone,
  s.member_id AS "memberId", s.provider_ids AS "providerIds", s.prompt_scope AS "promptScope",
  s.enabled, s.next_run AS "nextRun"`;

type Schedule = ScheduleInput & { id: string; nextRun: Date | null };
type StoredSchedule = Schedule & { lastRun: Date | null; lastStatus: 'success' | 'pending' | 'failed' };

export async function listCollectionSchedules(brandId: string, id?: string) {
  const { rows } = await pool.query<StoredSchedule>(`
    SELECT ${scheduleFields},
      c.created_at AS "lastRun",
      CASE c.status WHEN 'completed' THEN 'success' WHEN 'failed' THEN 'failed' ELSE 'pending' END AS "lastStatus"
    FROM collection_schedule s LEFT JOIN captures c ON c.id = s.last_job_id
    WHERE s.brand_id = $1 AND ($2::text IS NULL OR s.id = $2)
    ORDER BY s.created_at DESC, s.id
  `, [brandId, id ?? null]);
  return rows;
}

export async function createCollectionSchedule(brandId: string, input: ScheduleInput) {
  const nextRun = input.enabled ? nextScheduleRun(input, new Date()) : null;
  const { rows } = await pool.query<Schedule>(`
    INSERT INTO collection_schedule AS s
      (id, brand_id, name, frequency, run_time, weekday, timezone, member_id, provider_ids, prompt_scope, enabled, next_run)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING ${scheduleFields}
  `, [randomUUID(), brandId, input.name, input.frequency, input.time, input.weekday, input.timezone,
    input.memberId, input.providerIds, input.promptScope, input.enabled, nextRun]);
  return { ...rows[0], lastRun: null, lastStatus: 'pending' };
}

export async function setCollectionScheduleEnabled(brandId: string, id: string, enabled: boolean) {
  const [current] = await listCollectionSchedules(brandId, id);
  if (!current) return null;
  const nextRun = enabled ? nextScheduleRun(current, new Date()) : null;
  const result = await pool.query(`
    UPDATE collection_schedule SET enabled = $3,
      next_run = CASE WHEN enabled = $3 THEN next_run ELSE $4 END
    WHERE brand_id = $1 AND id = $2
  `, [brandId, id, enabled, nextRun]);
  if (!result.rowCount) return null;
  const [updated] = await listCollectionSchedules(brandId, id);
  return updated ?? null;
}

export async function deleteCollectionSchedule(brandId: string, id: string) {
  const result = await pool.query('DELETE FROM collection_schedule WHERE brand_id = $1 AND id = $2', [brandId, id]);
  return Boolean(result.rowCount);
}

async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function prepareDueCollections() {
  await transaction(async (client) => {
    const { rows } = await client.query<Schedule & { brandId: string; now: Date }>(`
      SELECT ${scheduleFields}, s.brand_id AS "brandId", now() AS now
      FROM collection_schedule s
      WHERE s.enabled AND s.next_run <= now()
        AND EXISTS (SELECT 1 FROM brand p WHERE p.id = s.brand_id AND p.is_active)
      ORDER BY s.next_run, s.id LIMIT 50 FOR UPDATE OF s SKIP LOCKED
    `);
    for (const schedule of rows) {
      const id = randomUUID();
      const request: BrandCollectionRequest = {
        kind: 'brand-collection',
        brandId: schedule.brandId,
        providers: schedule.providerIds,
        schedule: { id: schedule.id, memberId: schedule.memberId, promptScope: schedule.promptScope }
      };
      await client.query(`
        INSERT INTO captures (id, provider, query, request, status, dispatch_pending)
        VALUES ($1, 'brand-collection', $2, $3, 'queued', true)
      `, [id, schedule.brandId, JSON.stringify(request)]);
      await client.query('UPDATE collection_schedule SET next_run = $2, last_job_id = $3 WHERE id = $1',
        [schedule.id, nextScheduleRun(schedule, schedule.now), id]);
    }
  });
}
