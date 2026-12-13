import test from 'node:test';
import assert from 'node:assert/strict';
import {pickStories,weeklyEdition,buildReport,day,type ReportInput} from '../lib/edition.ts';
import {editEdition,parseCopy,supported} from '../worker/edition-editor.ts';
import {createReport} from '../lib/report.ts';
import {issue} from '../lib/editions/2026-12-06.ts';
import type {News} from '../lib/content.ts';
const story=(n:number,changes:Partial<News>={}):News=>({
  title:'大模型知识库应用与引用追踪 '+n,source:'研究所',url:'https://openai.com/news/'+n,
  type:'技术研究',domain:'ml',summary:'研究组记录了载入不同长度的文件时，每次查询引用的原始段落，具体情况见附录。'.repeat(3),
  date:new Date(Date.now()-120000).toISOString(),...changes
});
const input=(items:News[]):ReportInput=>({scope:'all',age:'7',region:'all',items,indicators:null,loading:false,signal:new AbortController().signal});
test('digest balances fields and discards repeated, stale, unsafe and sponsored stories',()=>{
 const stories=[story(1),story(1,{url:story(1).url+'?utm_source=copy'}),story(2),story(3),story(4,{scope:'world',url:'https://news.un.org/a'}),story(5,{domain:'robot',url:'https://bostondynamics.com/b'}),story(6,{domain:'aidc',url:'https://nvidia.com/x'}),story(7,{stale:true}),story(8,{url:'javascript:alert(1)'}),story(9,{title:'赞助推广'})];
 const picks=pickStories(input(stories));
 assert.equal(picks.length,5);assert.deepEqual(new Set(picks.slice(0,4).map(x=>x.primary.scope||x.primary.domain)),new Set(['world','aidc','robot','ml']));
 assert.equal(pickStories({...input(stories),region:'cn'}).length,0);
 assert.equal(day('2026-12-12T16:10:00Z'),'2026-12-13');
});
test('editor requires source excerpt, original numbers and distinct analysis',async()=>{
 const material=story(1);
 const fields={id:0,title:'知识库如何追踪证据',facts:material.summary!.slice(0,37),analysis:'文件变长后，研究人员核对引用就要投入更多时间。可尝试用版本标签降低检查成本。',limits:'材料没有说明是否也使用了存在重复表格的旧版材料，尚无法推断强干扰下的效果。',watch:'复核时逐项对照引文所在的位置与原始记录，检查同一关键数字出现于多份文档时的表现。',quote:material.summary!.slice(0,25)};
 const data=(override={})=>JSON.stringify({items:[{...fields,...override}]});
 assert.equal(parseCopy(data({quote:'a quote which is not in the source'}),[material]).items.length,0);
 assert.equal(parseCopy(data({title:'成本下降20%'}),[material]).items.length,0);
 assert.equal(parseCopy(data({limits:fields.watch}),[material]).items.length,0);
 assert.ok(supported('较前下降 2.5％','变化 2.5%'));
 assert.ok(!supported('增长 2.5%','变化 −2.5%'));
 const draft=await editEdition({run:async()=>({response:data()})},[material]);
 assert.equal(draft.items[0].analysis,fields.analysis);
 assert.equal((await editEdition(undefined,[material])).items.length,0);
});
test('failed enrichment preserves attributed, relevant material without duplicate or fabricated analysis',async()=>{
 const save=globalThis.fetch;
 try{
  globalThis.fetch=async()=>new Response(null,{status:503});
  const inputData=input([story(1,{title:'液冷系统一号方案',domain:'aidc'}),story(2,{title:'CDU 运行与水质监测',domain:'aidc'})]);
  const result=await buildReport(inputData);
  assert.equal(result.articles.filter(x=>x.heading).length,1);
  assert.match(result.title,/导读版/);
  assert.equal(result.outlook,'');
  await assert.rejects(()=>buildReport(input([story(4,{summary:''})])),/只读到标题/);
 }finally{globalThis.fetch=save}
});
test('weekly archive uses the real coverage, article sources and print grid, escaping all fields',()=>{
 const data=weeklyEdition('world',{weekStart:'2026-11-30',weekEnd:'2026-12-06',publishedAt:'2026-12-07',summary:'<script>alert(1)</script>',items:[{date:'2026-12-04',title:'<img onerror=x>',conclusion:'材料原文',impact:'影响',watch:'跟踪',stage:null,sources:[{name:'安全检查',date:'2026-12-04',url:'javascript:alert(1)'}]}]});
 const html=createReport(data);
 assert.match(html,/2026-11-30 — 2026-12-06/);assert.match(html,/600pt 800pt/);
 assert.doesNotMatch(html,/javascript:|<img onerror|<script>alert/);
 assert.match(html,/材料原文/);assert.doesNotMatch(html,/来源台账/);
 const reading=createReport(issue);assert.equal(issue.articles.length,7);
 assert.equal((reading.match(/<article id="story-/g)||[]).length,7);
 for(const a of issue.articles)assert.ok(a.refs.length&&a.analysis&&a.limits&&a.watch);
});
