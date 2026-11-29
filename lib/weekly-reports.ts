import {z} from 'zod';
import {validDay} from './calendar/time.ts';

export const reportTopic = z.enum(['aidc', 'robot', 'ml', 'world']);
export type ReportTopic = z.infer<typeof reportTopic>;

export const weekStart = z.string().refine(
  day => validDay(day) && new Date(day + 'T00:00:00Z').getUTCDay() === 1,
);

const stage = z.enum(['deployed', 'pilot', 'released', 'demo', 'announced']);
const day = z.string().refine(validDay);
const text = (max: number) => z.string().trim().min(1).max(max);
const source = z.object({
  name: text(100),
  date: day,
  url: z.url({protocol: /^https?$/}).max(2000),
});

export const reportPayload = z.object({
  summary: text(650),
  items: z.array(z.object({
    title: text(160),
    date: day,
    stage: stage.nullable(),
    conclusion: text(750),
    impact: text(650),
    watch: text(650),
    sources: z.array(source).min(1).max(5),
  })).max(8),
});

export type ReportPayload = z.infer<typeof reportPayload>;
export type WeeklyReport = ReportPayload & {
  weekStart: string;
  weekEnd: string;
  publishedAt: string;
};
export type WeeklyReportResponse = {
  report: WeeklyReport | null;
  older: string | null;
  newer: string | null;
};
