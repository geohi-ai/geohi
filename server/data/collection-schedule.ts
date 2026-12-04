import cronParser from 'cron-parser';
import { z } from 'zod';
import { selectedProvidersSchema } from './collection-schema.js';

const timezoneSchema = z.string().trim().min(1).max(100).refine((timezone) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: timezone });
    return !/^[+-]/.test(timezone);
  } catch {
    return false;
  }
}, 'Use an IANA time zone');

export const scheduleSchema = z.object({
  name: z.string().trim().min(1).max(120),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  weekday: z.enum(['0', '1', '2', '3', '4', '5', '6']).default('1'),
  timezone: timezoneSchema.default('Asia/Shanghai'),
  memberId: z.string().trim().max(200).default(''),
  providerIds: selectedProvidersSchema,
  promptScope: z.enum(['tracked', 'all']),
  enabled: z.boolean().default(true)
});

export type ScheduleInput = z.infer<typeof scheduleSchema>;

export function nextScheduleRun(schedule: Pick<ScheduleInput, 'frequency' | 'time' | 'weekday' | 'timezone'>, now: Date): Date {
  const [hour, minute] = schedule.time.split(':');
  const dayOfMonth = schedule.frequency === 'monthly' ? '1' : '*';
  const dayOfWeek = schedule.frequency === 'weekly' ? schedule.weekday : '*';
  const pattern = `${minute} ${hour} ${dayOfMonth} * ${dayOfWeek}`;
  const interval = cronParser.parseExpression(pattern, { currentDate: now, tz: schedule.timezone });
  const localTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: schedule.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  while (interval.hasNext()) {
    const next = interval.next().toDate();
    // A time skipped by a clock change has no matching slot on that date.
    if (localTime.format(next) === schedule.time) return next;
  }
  throw new Error('Could not calculate the next collection run');
}
