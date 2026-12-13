import {excerpt} from './excerpt.ts';
import {readingNote} from './reading-notes.ts';
import type {News} from './content.ts';
import type {Indicators} from './indicators.ts';
import type {ReportTopic,WeeklyReport} from './weekly-reports.ts';
import {canonicalUrl,publicUrl} from './url-safety.ts';
import {clusterStories,sourceTier,type NewsEvent} from './editorial.ts';
import {worldTopic} from './relevance.ts';
import {allowedArticleUrl} from './source-policy.ts';

export type Scope=ReportTopic|'all';
export type Reference={name:string;url:string;date:string};
export type Article={title:string;original?:string;heading?:string;section:string;date:string;basis:string;facts:string;analysis:string;limits:string;watch:string;refs:Reference[]};
export type Edition={scope:Scope;title:string;headline:string;period:string;editionDate:string;intro:string;outlook:string;articles:Article[];note:string;indicators?:Indicators|null;data?:{title:string;rows:[string,string,string][];note:string}};
export type ReportInput={scope:Scope;items:News[];region:string;age:string;loading:boolean;checkedAt?:string;indicators:Indicators|null;signal:AbortSignal};
export const names={aidc:'智算中心',robot:'机器人与具身智能',ml:'机器学习',world:'环球观察',all:'科技与环球'};
const topic=(n:News)=>n.scope||n.domain;
const tag=(n:News)=>n.scope==='world'?worldTopic(n)||'环球观察':names[n.domain];
const compact=(s:string)=>s.replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim();
const body=(n:News)=>compact(n.summary||'');
export const day=(d:Date|string)=>new Date(d).toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});
export function pickStories(input:ReportInput,now=Date.now()){
  const source=input.items.filter(n=>(input.scope==='all'||topic(n)===input.scope)&&(input.region!=='cn'||n.region==='cn')&&
    !n.stale&&(!n.historical||input.age==='archive')&&n.type!=='社区热议'&&n.sourceKind!=='社区讨论'&&publicUrl(n.url)&&
    (body(n).length>=35||allowedArticleUrl(n.url))&&!/赞助推广|有奖转发|优惠券|sponsored post/i.test(n.title));
  const ranked=clusterStories(source,now).map(e=>{
    const n=e.primary;
    return {e,weight:e.score+(/[一-鿿]/.test(n.title)&&body(n).length>65?9:0)+(excerpt(body(n)).length>80?6:0)+Math.min(10,(e.sourceCount-1)*4)+(body(n).length>110?12:0)+(allowedArticleUrl(n.url)?5:0)+(body(n).length<35?-18:0)};
  }).sort((a,b)=>b.weight-a.weight);
  const chosen:NewsEvent[]=[],publishers=new Map<string,number>(),subjects=new Set<string>(),seen=new Set<string>();
  const take=(distinct:boolean)=>{
    for(const {e} of ranked){
      if(chosen.length>=6)break;
      const n=e.primary,key=canonicalUrl(n.url),label=input.scope==='all'?topic(n):n.scope?tag(n):n.type;
      const host=sourceTier(n)==='aggregate'?n.source:new URL(key).hostname.replace(/^www\./,'');
      if(seen.has(key)||(distinct&&subjects.has(label))||(publishers.get(host)||0)>=2)continue;
      seen.add(key);subjects.add(label);publishers.set(host,(publishers.get(host)||0)+1);chosen.push(e);
    }
  };
  take(true);take(false);
  return chosen;
}
type Enrichment={headline?:string;intro?:string;outlook?:string;items:{url:string;title:string;basis:string;facts:string;analysis:string;limits:string;watch:string}[];briefs?:{url:string;description?:string}[]};
export async function buildReport(input:ReportInput):Promise<Edition>{
  const now=new Date(),picked=pickStories(input,now.getTime());
  if(!picked.length)throw Error('当前范围缺少可供精读的材料。请刷新资讯、扩大时间范围或阅读往期周报。');
  let copy:Enrichment={items:[]};
  try{
    const r=await fetch('/api/editorial/enrich',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([input.signal,AbortSignal.timeout(82000)]),
      body:JSON.stringify({format:'digest',items:picked.map(({primary:n})=>({url:n.url,title:n.title.slice(0,200),summary:body(n).slice(0,520),source:n.source.slice(0,85),type:n.type,date:n.date}))})});
    if(r.ok)copy=await r.json() as Enrichment;
  }catch{input.signal.throwIfAborted()}
  const articles:Article[]=[],used=new Set<string>();
  const original=new Map<string,string>(),translations=new Map<string,string>();
  for(const {primary:n} of picked){
    const key=canonicalUrl(n.url);
    if(copy.items.some(a=>a.url===key))continue;
    const best=[excerpt(body(n)),excerpt(compact(copy.briefs?.find(x=>x.url===key)?.description||''))].filter(v=>v!==n.title).sort((a,b)=>b.length-a.length)[0]||'';
    original.set(key,best);
  }
  const foreign=[...original].filter(([,v])=>v.length>=35&&!/[一-鿿]/.test(v));
  if(foreign.length){
   try{
    const res=await fetch('/api/translate',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([input.signal,AbortSignal.timeout(17000)]),body:JSON.stringify({target:'zh',texts:foreign.map(([,v])=>v)})});
    if(res.ok){
     const answer=await res.json() as {items:{translation?:string}[]};
     answer.items.forEach((a,i)=>{const v=excerpt(a.translation||'');if(foreign[i]&&v.length>=18&&/[一-鿿]/.test(v))translations.set(foreign[i][0],v)});
    }
   }catch{input.signal.throwIfAborted()}
  }
  for(const e of picked){
    const n=e.primary,key=canonicalUrl(n.url),a=copy.items.find(x=>x.url===key);
    const description=compact(copy.briefs?.find(x=>x.url===key)?.description||'');
    const text=translations.get(key)||original.get(key)||'';
    const background=a?undefined:readingNote(n,text,used);
    if(!a&&(text.length<(translations.has(key)?18:35)||text===n.title||text.startsWith(n.title)&&text.length-n.title.length<30))continue;
    const refs=[n,...e.reports.filter(x=>x.url!==n.url)].filter((x,i,all)=>all.findIndex(o=>o.source===x.source)===i).slice(0,3).map(x=>({name:x.source,url:x.url,date:day(x.date)}));
    if(n.upstream&&publicUrl(n.upstream)&&!refs.some(r=>r.url===n.upstream))refs.push({name:'上游原文',url:n.upstream,date:''});
    const foreignTitle=!/[一-鿿]/.test(n.title)&&translations.has(key);
    const headline=foreignTitle?text.split(/[，。；！]/)[0].slice(0,32):n.title;
    articles.push({section:tag(n)+' · '+n.type,date:day(n.date),title:a?.title||headline,original:a&&n.title!==a.title?n.title:undefined,basis:a?.basis||(translations.has(key)?'摘录机译':text===excerpt(description)?'页面摘录':'订阅摘录'),
      facts:a?.facts||text,heading:background?.heading,analysis:a?.analysis||background?.analysis||'',limits:a?.limits||'',watch:a?.watch||background?.watch||'',refs});
  }
  if(!articles.length)throw Error('当前只读到标题，未生成空刊。请尝试扩大时间范围或阅读往期周报。');
  articles.sort((a,b)=>Number(!!b.analysis)-Number(!!a.analysis));
  const deep=articles.filter(a=>a.analysis&&!a.heading).length,first=articles[0];
  const short=articles.some(a=>!a.analysis);
  const label=({today:'日报','7':'周刊','30':'月刊','90':'季度选读',archive:'资料选读'} as Record<string,string>)[input.age]||'专题';
  const editionDate=day(now),period=input.age==='archive'?'资料库选读 · '+editionDate:input.age==='today'?editionDate:day(new Date(now.getTime()-Number(input.age)*86400000))+' — '+editionDate+' · 滚动 '+input.age+' 天';
  const bound=[input.region==='cn'?'中国相关':'全球',input.loading?'刷新中的部分结果':'',input.checkedAt?'采集于 '+new Date(input.checkedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})+' 北京时间':'',short?'短讯沿用来源摘要。':'',used.size?'手册延伸为站内技术背景，未经对应产品现场验证。':'',deep?'精读基于可读原文片段或摘要，由 AI 辅助整理，未逐篇核验全文。':''].filter(Boolean).join(' · ');
  return {scope:input.scope,title:names[input.scope]+label+(deep?'':used.size?' · 导读版':' · 快讯版'),period,editionDate,
    headline:copy.headline||(first.title.length<=20?first.title:names[input.scope]+label),
    intro:copy.intro||'',outlook:copy.outlook||'',articles,note:bound,
    indicators:input.scope==='ml'||(input.scope==='all'&&articles.some(x=>x.section.startsWith('机器学习')))?input.indicators:null};
}
export function weeklyEdition(scope:ReportTopic,w:WeeklyReport):Edition{
  const labels={announced:'计划或签约',pilot:'试点与预览',released:'正式发布',deployed:'实际落地',demo:'研究与演示'};
  return {scope,title:names[scope]+'周刊',period:w.weekStart+' — '+w.weekEnd,editionDate:w.weekEnd,
    headline:names[scope]+'\n一周精读',intro:w.summary,outlook:'',note:'知域已发布周报 · 发布于 '+day(w.publishedAt),
    articles:w.items.map(n=>({title:n.title,date:n.date,section:n.stage?labels[n.stage]:'环球动态',basis:'周报原稿',facts:n.conclusion,analysis:n.impact,limits:'',watch:n.watch,refs:n.sources}))};
}
