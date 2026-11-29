import {addDays} from '../lib/calendar/time.ts';
import {reportPayload, reportTopic, weekStart, type WeeklyReportResponse} from '../lib/weekly-reports.ts';

type ReportRow = {
  week_start: string;
  payload: string;
  published_at: string;
  older: string | null;
  newer: string | null;
};

export async function weeklyReportsApi(request: Request, db?: D1Database): Promise<Response> {
  if (request.method !== 'GET') {
    return Response.json({error: '仅支持 GET。'}, {status: 405, headers: {Allow: 'GET'}});
  }

  const params = new URL(request.url).searchParams;
  const topic = reportTopic.safeParse(params.get('topic'));
  const week = weekStart.nullable().safeParse(params.get('week'));
  if (!topic.success || !week.success) {
    return Response.json({error: '周报板块或周起始日期无效。'}, {status: 400});
  }
  if (!db) return Response.json({error: '周报存储未配置。'}, {status: 503});

  try {
    const row = await db.prepare(`
      SELECT week_start, payload, published_at,
        (SELECT max(week_start) FROM weekly_reports WHERE topic = r.topic AND week_start < r.week_start) AS older,
        (SELECT min(week_start) FROM weekly_reports WHERE topic = r.topic AND week_start > r.week_start) AS newer
      FROM weekly_reports AS r
      WHERE topic = ? AND week_start <= ?
      ORDER BY week_start DESC
      LIMIT 1
    `).bind(topic.data, week.data ?? '9999-12-31').first<ReportRow>();

    if (!row || (week.data && row.week_start !== week.data)) {
      return Response.json({report: null, older: null, newer: null} satisfies WeeklyReportResponse,
        {status: week.data ? 404 : 200});
    }
    const start = weekStart.parse(row.week_start);
    const end = addDays(start, 6);
    const payload = reportPayload.parse(JSON.parse(row.payload));
    if (payload.items.some(item =>
      item.date < start || item.date > end || (topic.data === 'world' ? item.stage !== null : item.stage === null)
    )) throw new Error('Invalid weekly report coverage or stage');

    return Response.json({
      report: {...payload, weekStart: start, weekEnd: end, publishedAt: row.published_at},
      older: row.older,
      newer: row.newer,
    } satisfies WeeklyReportResponse);
  } catch (error) {
    console.error('Weekly report read failed', topic.data, week.data, error instanceof Error ? error.name : 'Unknown error');
    return Response.json({error: '暂时无法读取周报，请稍后重试。'}, {status: 503});
  }
}
