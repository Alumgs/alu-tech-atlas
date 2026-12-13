'use client';

import {useEffect, useState} from 'react';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from './ui/dialog';
import {ArrowUpRight, FileText,BookOpen} from 'lucide-react';
import {useLanguage} from './language';
import type {ReportTopic, WeeklyReportResponse} from '@/lib/weekly-reports';

const titles = {
  aidc: ['智算中心（AIDC）行业周报', 'AI Data Center Weekly'],
  robot: ['机器人行业周报', 'Robotics Weekly'],
  ml: ['AI 行业周报', 'AI Weekly'],
  world: ['环球周报', 'World Weekly'],
} as const;

const stages = {
  deployed: ['实际落地', 'In production'],
  pilot: ['现场试点', 'Field pilot'],
  released: ['正式发布', 'Released'],
  demo: ['研究或演示', 'Research or demonstration'],
  announced: ['计划或签约', 'Announced or contracted'],
} as const;

export function WeeklyReports({topic}: {topic: ReportTopic}) {
  const {t} = useLanguage();
  const [week, setWeek] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<WeeklyReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({topic});
    if (week) params.set('week', week);
    setLoading(true);
    setError(false);
    void (async () => {
      try {
        const response = await fetch('/api/weekly-reports?' + params, {
          cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (!response.ok) throw Error('Weekly report unavailable');
        const payload = await response.json() as WeeklyReportResponse;
        if (!controller.signal.aborted) setData(payload);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [topic, week, attempt]);

  const [zhTitle, enTitle] = titles[topic];
  const title = t(zhTitle, enTitle);
  const report = data?.report;
  const world = topic === 'world';

  const [file,setFile]=useState<{url:string;filename:string}|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>()=>{if(file)URL.revokeObjectURL(file.url)},[file]);
  useEffect(()=>{setFile(null);setFailed(false)},[week,topic]);
  async function readEdition(){
    if(!report)return;
    const tab=window.open('','_blank');
    if(tab)tab.opener=null;
    try{
      const {weeklyEdition,openEdition}=await import('@/lib/report');
      setFile(openEdition(weeklyEdition(topic,report),tab));
    }catch{tab?.close();setFailed(true)}
  }
  return <Dialog>
    <DialogTrigger asChild><button title={title} className="refresh-button week-open"><FileText size={16}/>{t('往期周报','Weeklies')}</button></DialogTrigger>
    <DialogContent className="atlas-dialog weekly-reports" id="weekly-reports" aria-busy={loading}>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{report?report.weekStart+' — '+report.weekEnd:t('每周归档','Weekly archive')}</DialogDescription>
      <div className="weekly-report-body">
        {loading && <p role="status">{t('正在读取周报…', 'Loading weekly reports…')}</p>}
        {error && <p role="status">{t('暂时无法读取周报。', 'Weekly reports are temporarily unavailable.')} <button type="button" onClick={() => setAttempt(value => value + 1)}>{t('重试', 'Retry')}</button></p>}
        {!loading && !error && !report && <p>{t('首期周报尚未发布。', 'The first issue has yet to be published.')}</p>}
        {!loading&&!error&&report && <>
          <div className="weekly-report-meta">
            <span>{t('发布于', 'Published')} <time dateTime={report.publishedAt}>{new Date(report.publishedAt).toLocaleDateString('zh-CN', {timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'})}</time></span>
            {(data.older || data.newer) && <nav aria-label={t('周报历期', 'Past issues')}>
              <button type="button" disabled={loading || !data.older} onClick={() => setWeek(data.older)}>{t('上一期', 'Older')}</button>
              <button type="button" disabled={loading || !data.newer} onClick={() => setWeek(data.newer)}>{t('下一期', 'Newer')}</button>
              {data.newer && <button type="button" disabled={loading} onClick={() => setWeek(null)}>{t('最新一期', 'Latest')}</button>}
            </nav>}
          </div>
          <div className="week-edition"><button disabled={!report.items.length} onClick={readEdition}><BookOpen size={16}/>{t('阅读期刊 / 保存 PDF','Open edition / PDF')}</button>
          {file&&<><a href={file.url} target="_blank" rel="noreferrer">{t('打开期刊','Open')}</a><a href={file.url} download={file.filename}>{t('下载离线版','Save offline')}</a></>}
          {failed&&<span role="alert">{t('未能生成期刊，请重试。','Please try again.')}</span>}</div>
          <p className="weekly-report-summary">{report.summary}</p>
          {report.items.map(item => <article key={item.title + item.date}>
            <div className="weekly-report-meta"><time dateTime={item.date}>{item.date}</time>{item.stage && <span className={item.stage === 'deployed' ? 'weekly-report-deployed' : ''}>{t(stages[item.stage][0], stages[item.stage][1])}</span>}</div>
            <h3>{item.title}</h3>
            <dl>
              <div><dt>{t(world ? '事件结论' : '进展与证据', world ? 'Outcome' : 'Progress and evidence')}</dt><dd>{item.conclusion}</dd></div>
              <div><dt>{t(world ? '影响' : '成熟度与应用成效', world ? 'Impact' : 'Maturity and results')}</dt><dd>{item.impact}</dd></div>
              <div><dt>{t(world ? '关注风险' : '项目实施参考', world ? 'Risks to watch' : 'Implementation notes')}</dt><dd>{item.watch}</dd></div>
            </dl>
            <ul className="weekly-report-sources" aria-label={t('来源', 'Sources')}>
              {item.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.name} <ArrowUpRight size={13} aria-hidden="true"/></a> <time dateTime={source.date}>{source.date}</time></li>)}
            </ul>
          </article>)}
        </>}
      </div>
    </DialogContent>
  </Dialog>;
}
