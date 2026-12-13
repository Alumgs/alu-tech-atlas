import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPulse} from '../lib/pulse.ts';
import {excerpt} from '../lib/excerpt.ts';
import {sources,companies} from '../lib/content.ts';
import {parseFeed} from '../lib/feed-parser.ts';
import {parseFinancial,metrics,ticker,recentResult} from '../lib/financial.ts';
import {snapshots} from '../lib/filings.ts';
import {guide,filename} from '../lib/guide.ts';
import {editionWord} from '../lib/publication.ts';
import {issue} from '../lib/editions/2026-12-06.ts';
import {createReport} from '../lib/report.ts';
test('AIHOT markdown parser preserves official price units and filters external model links',()=>{
 const v=readPulse('models','- 更新：2026-12-01\n| 1 | [M](https://aihot.news/leaderboard/m) | Lab | 73.3 | 2026-08 | ¥20 / ¥100（$3 / $15） |\n| 2 | [M](https://example.org) | X | 1 | — | 1 |');
 assert.equal(v.rows.length,1);assert.equal(v.rows[0].output,15);assert.equal(v.stamp,'2026-12-01');
});
test('reference and direct feeds preserve the original registry and public provenance',()=>{
 assert.equal(sources[42].name,'BBC · World');assert.ok(sources.some(s=>s.url.includes('investing.com')&&s.scope==='world'));
 const direct=sources.find(x=>x.name==='英为财情 · 科技与企业')!;
 const [one]=parseFeed('<rss><item><title>银行讨论 AI资本支出周期</title><link>https://cn.investing.com/news/stock-market-news/a</link><pubDate>2026-01-02 22:30:18</pubDate></item></rss>',direct,'2026-01-03');
 assert.equal(one.date,'2026-01-02');assert.equal(one.domain,'aidc');assert.equal(one.feedId,direct.name);
 const src=sources.find(x=>x.name.includes('AIHOT'))!;
 const raw='<rss><item><title>人工智能模型发布</title><link>https://aihot.news/items/a</link><description><![CDATA[<p>模型发布。</p><p>🔗 <a href="https://openai.com/a">阅读原文</a></p>]]></description><pubDate>2026-05-01</pubDate></item></rss>';
 const n=parseFeed(raw,src,'2026-05-02')[0];assert.equal(n.upstream,'https://openai.com/a');assert.equal(n.summary,'模型发布。')
});
test('short notes stop at complete sentences and standalone files embed a Word publication',()=>{
 assert.equal(excerpt('A complete sentence. But […]'),'A complete sentence.');
 assert.equal(excerpt('Federal reserve projections in conjunction with'),'');
 const bytes=editionWord(issue);assert.equal(bytes[0],80);assert.equal(bytes[1],75);
 const xml=new TextDecoder().decode(bytes);assert.ok(xml.includes(issue.articles[0].analysis));assert.ok(xml.includes(issue.outlook.split('\n')[0]));
 assert.match(createReport(issue),/_WeChat.docx/);
});
test('SEC annual and quarterly scopes, cash period, units and accession are checked separately',()=>{
 const x={start:'2026-07-01',end:'2026-09-30',filed:'2026-10-20',accn:'0001045810-26-000001',form:'10-Q',fy:2026,fp:'Q3',val:1000000};
 const y={...x,start:'2026-01-01',val:3400000};
 const unit=(...points:typeof x[])=>({units:{USD:points,CNY:[{...x,val:999000000}]}});
 const fs={Revenues:unit(y,x),GrossProfit:unit({...x,val:500000}),NetCashProvidedByUsedInOperatingActivities:unit(y),PaymentsToAcquirePropertyPlantAndEquipment:unit({...x,val:50000}),OperatingIncomeLoss:unit({...x,accn:'0001045810-26-000002'})};
 const raw={cik:1045810,facts:{'us-gaap':fs}},r=parseFinancial('NVDA',raw)!;
 assert.equal(r.revenue,1);assert.equal(r.ocf,3.4);assert.equal(r.op,undefined);assert.equal(metrics(r).fcf,undefined);assert.equal(metrics(r).gm,50);assert.equal(parseFinancial('MSFT',raw),null);
 assert.equal(recentResult({filings:{recent:{form:['8-K'],items:['2.02,9.01'],filingDate:['2026-10-20'],accessionNumber:[x.accn]}}},1045810)?.form,'8-K')
});
test('filing guide links published periods and keeps provider-specific FCF separate',()=>{
 assert.equal(companies.filter(c=>snapshots[ticker(c.code)]).length,22);
 assert.equal(metrics(snapshots.AVGO).fcf,13344);
 assert.equal(snapshots.ANT.net,-23291);
 assert.equal(snapshots['688836.SH'].cashStart,'2026-01-01');
 const u=snapshots['688836.SH'];
 assert.equal(guide('宇树科技','688836.SH',u).filter(x=>x.kind==='photo').length,4);
 assert.ok(!guide('宇树科技','688836.SH',{...u,end:'2026-12-31'}).some(x=>x.kind==='photo'));
 const n=snapshots.NVDA;assert.equal(filename('NVIDIA',n),'NVIDIA_Q3_20261025');assert.equal(metrics(n).fcf,113819);
 assert.ok(guide('NVIDIA','NVDA',n).some(b=>b.text.includes('113,672')));
 assert.ok(!guide('NVIDIA','NVDA',{...n,accession:'different'}).some(b=>b.kind==='photo'));
});

test('December 13 issue contains all five sourced pieces, figures and a usable publication',async()=>{
 const {issue:latest}=await import('../lib/editions/2026-12-13.ts');
 assert.equal(latest.articles.length,5);
 assert.ok(latest.articles.every(a=>a.refs.length&&a.analysis.length>=100&&a.limits&&a.watch));
 assert.equal(latest.data?.rows.length,5);
 assert.ok(createReport(latest).includes('2026-12-13_WeChat.docx'));
});

test('SEC archive accepts only matching filings and serves the last verified report without another download',async()=>{
 const {saveDisclosures,disclosures}=await import('../worker/disclosures.ts');
 let cache='';
 const kv={get:async()=>cache,put:async(key:string,value:string)=>{assert.equal(key,'sec-disclosures-v1');cache=value}} as unknown as KVNamespace;
 const data=snapshots.NVDA;
 assert.equal(await saveDisclosures(kv,{MSFT:{data},NVDA:{data:{...data,url:'https://example.com'}},other:{data}}),0);
 assert.equal(await saveDisclosures(kv,{NVDA:{data}}),1);
 assert.equal(await saveDisclosures(kv,{NVDA:{data:{...data,end:'2026-10-01',revenue:3}}}),1);
 const r=await disclosures(new Request('https://test.invalid/api/disclosures?symbol=NVDA'),kv);
 const result=await r.json() as {via:string;data:{revenue:number}};
 assert.equal(result.via,'scheduled');assert.equal(result.data.revenue,data.revenue);
});
