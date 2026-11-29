import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {reportPayload} from '../lib/weekly-reports.ts';
import {weeklyReportsApi} from '../worker/weekly-reports.ts';

test('weekly editions are separate by topic and retain exact older and newer weeks', async t => {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(readFileSync(new URL('../migrations/0002_weekly_reports.sql', import.meta.url), 'utf8'));
  const db = {
    prepare(query: string) {
      return {
        bind(...args: string[]) {
          return {async first() { return sql.prepare(query).get(...args) ?? null; }};
        },
      };
    },
  } as unknown as D1Database;
  const read = (params: string) => weeklyReportsApi(new Request('https://atlas.example/api/weekly-reports?' + params), db);
  const insert = sql.prepare('INSERT INTO weekly_reports (topic, week_start, payload) VALUES (?, ?, ?)');
  const emptyEdition = JSON.stringify({summary: '本周无可核验的实质性进展。', items: []});
  assert.deepEqual(await (await read('topic=world')).json(), {report: null, older: null, newer: null});
  insert.run('robot', '2026-11-16', emptyEdition);
  insert.run('robot', '2026-11-30', emptyEdition);
  insert.run('world', '2026-12-07', emptyEdition);
  const latest = await (await read('topic=robot')).json() as {report: {weekStart: string; weekEnd: string; items: []}; older: string; newer: null};
  assert.equal(latest.report.weekStart, '2026-11-30');
  assert.equal(latest.report.weekEnd, '2026-12-06');
  assert.equal(latest.older, '2026-11-16');
  assert.equal(latest.newer, null);
  assert.deepEqual(latest.report.items, []);
  const previous = await (await read('topic=robot&week=2026-11-16')).json() as {newer: string};
  assert.equal(previous.newer, '2026-11-30');
  assert.equal((await read('topic=robot&week=2026-11-23')).status, 404);
  assert.equal((await read('topic=robot&week=2026-11-24')).status, 400);
  assert.equal((await read('topic=unrelated')).status, 400);
});

test('a progress item requires dated evidence links and preserves the deployment stage', () => {
  const source = {name: '示例机构', date: '2026-11-24', url: 'https://example.com/robot-trial'};
  const item = {
    title: '现场试点', date: '2026-11-24', stage: 'pilot', conclusion: '现场开展试点。',
    impact: '未公布生产环境指标。', watch: '关注长期可靠性。', sources: [source],
  };
  assert.equal(reportPayload.parse({summary: '试点进展', items: [item]}).items[0].stage, 'pilot');
  assert.equal(reportPayload.safeParse({summary: '试点进展', items: [{...item, sources: []}]}).success, false);
  assert.equal(reportPayload.safeParse({summary: '试点进展', items: [{...item, sources: [{...source, url: 'javascript:alert(1)'}]}]}).success, false);
});
