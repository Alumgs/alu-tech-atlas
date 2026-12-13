'use client';
import {BookOpenText,ArrowUpRight} from 'lucide-react';
import {EditionCover} from './edition-cover';
import {useLanguage,Localized} from '@/components/language';
import {useState,useEffect} from 'react';
import {SourceDirectory} from './source-directory';
import {sourceCatalog} from '@/lib/source-catalog';
import {domainNames,frameworks,evidenceTopics} from '@/lib/research-framework';
import type {Domain,News} from '@/lib/content';
import type {UpdateResult} from '@/hooks/use-updates';
import type {Indicators} from '@/lib/indicators';
export function ResearchCenter({domain,items,updates,indicators,metricLoading,onMetrics,onExport,exporting,combined,setCombined,scopeLabel,age,children}:{domain:Domain;items:News[];updates:UpdateResult|null;indicators:Indicators|null;metricLoading:boolean;onMetrics:()=>void;onExport:()=>void;exporting:boolean;combined:boolean;setCombined:(value:boolean)=>void;scopeLabel:string;age:string;children:React.ReactNode}){
 const [sourceQuery,setSourceQuery]=useState(''),[sourceGroup,setSourceGroup]=useState('全部');
 const relevant=sourceCatalog.filter(s=>s.domains.includes(domain));
 const visible=relevant.filter(s=>(sourceGroup==='全部'||s.group===sourceGroup)&&JSON.stringify(s).toLowerCase().includes(sourceQuery.toLowerCase()));
 const counts=Object.entries(items.reduce<Record<string,number>>((a,n)=>(a[n.type]=(a[n.type]||0)+1,a),{}));const max=Math.max(1,...counts.map(x=>x[1]));const f=frameworks[domain];
 const {t}=useLanguage();
 const period=age==='today'?t('日报','Daily'):age==='7'?t('周刊','Weekly'):age==='30'?t('月刊','Monthly'):t('专题','Review');
 const focus=combined?t('科技与环球','World & Technology'):domainNames[domain];
 return <section className="research-center">
 <div className="research-intro">
  <div className="edition-pitch">
   <div className="edition-toggle" role="group" aria-label={t('选稿范围','Selection')}>
    <button aria-pressed={!combined} onClick={()=>setCombined(false)}>{t('本领域','This topic')}</button>
    <button aria-pressed={combined} onClick={()=>setCombined(true)}>{t('全站合刊','All topics')}</button>
   </div>
   <h2>{focus} · {period}</h2>
   <p>{combined?t('从智算中心、机器人、机器学习与环球动态中选稿，串起同一产业链上的关键变化。','Highlights from infrastructure, robotics, machine learning and world news.'):f.thesis}</p>
   <div className="edition-actions"><button className="primary-button" onClick={onExport} disabled={exporting}><BookOpenText size={17}/>{exporting?t('选稿与编排中…','Preparing…'):t('生成精读刊','Create edition')}<ArrowUpRight size={16}/></button>
   <small>{scopeLabel} · {t('预览 · PDF · 公众号 DOCX','Preview · PDF · Word')}</small></div>
  </div>
  <EditionCover scope={combined?'all':domain} period={period}/>
 </div>
 <ArchiveEntry latest/>
 <ArchiveEntry latest={false}/>
 {children}
 <div className="section-heading research-context"><h2>{domainNames[domain]} · {t('研究资料','Research desk')}</h2></div>
 <div className="research-kpis"><div><b>{items.length}</b><span><Localized value={"当前时间窗线索"}/> </span></div><div><b>{items.filter(n=>n.region==='cn').length}</b><span><Localized value={"中国相关线索"}/> </span></div><div><b>{relevant.length}</b><span><Localized value={"相关来源目录项"}/> </span></div><div><b>{items.filter(n=>n.stale).length}</b><span><Localized value={"旧缓存条目"}/> </span></div></div>
 <div className="research-framework">{f.questions.map((q,i)=><article key={q.title}><span className="eyebrow"><Localized value={"研究主线 0"}/> {i+1}</span><h3>{q.title}</h3><p>{q.logic}</p><b><Localized value={"跟踪指标"}/> </b><p>{q.metrics}</p><small>{q.verify}</small></article>)}</div>
 <div className="research-themes"><h3><Localized value={"本期研究线索"}/> </h3><p><Localized value={"按标题与摘要关键词归类，每条可归入多个主题；用于发现待核查证据，不代表阅读全文后的结论。"}/> </p><div className="research-framework">{evidenceTopics(domain,items).map(t=><article key={t.title}><span className="eyebrow">{t.count}<Localized value={"条相关线索"}/> </span><h3>{t.title}</h3>{t.latest.length?t.latest.map(n=><p key={n.url}><a href={n.url} target="_blank" rel="noreferrer"><Localized value={n.title}/></a><small>{n.source} · {new Date(n.date).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'})}<Localized value={n.stale?' · 旧缓存':''}/></small></p>):<p><Localized value={"该主题暂无匹配线索。"}/> </p>}</article>)}</div></div><div className="evidence-bars"><h3><Localized value={"本期证据分布"}/> </h3>{counts.length?counts.map(([k,n])=><div key={k}><span>{k}</span><i style={{width:n/max*100+'%'}}/><b>{n}</b></div>):<p><Localized value={"等待成功采集；暂无可用于统计的条目。"}/> </p>}</div>
 <section className="live-metrics"><div className="section-heading"><h2><Localized value={"宏观背景与模型服务数据"}/> </h2><button onClick={onMetrics} disabled={metricLoading}><Localized value={metricLoading?'正在获取…':'刷新数据'}/></button></div><p><Localized value={"经济数据按原始观察期展示；模型报价为服务目录，不代表能力排名。"}/> <Localized value={indicators?'采集于 '+new Date(indicators.checkedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'进入研报中心时自动获取。'}/></p>
 <div className="live-metric-grid">{indicators?.indicators.map(x=><article key={x.id}><span>{x.name}</span><strong>{x.value.toFixed(2)}<small>{x.unit}</small></strong><b><Localized value={"观察期"}/> {x.period}</b><p>{x.note}</p>{x.history&&<details><summary><Localized value={"历史数值"}/> </summary><table className="data-table"><thead><tr><th><Localized value={"观察期"}/> </th><th>{x.unit}</th></tr></thead><tbody>{x.history.map(h=><tr key={h.period}><td>{h.period}</td><td>{h.value.toFixed(2)}</td></tr>)}</tbody></table></details>}<a href={x.url} target="_blank" rel="noreferrer">{x.source}</a></article>)}</div>
 {indicators?.statuses.map(s=><p className={s.ok?'muted':'feed-error'} key={s.name}>{s.name} · <Localized value={s.ok?'已连接':s.error||'暂不可用'}/></p>)}
 {domain==='ml'&&!!indicators?.models.length&&<><h3><Localized value={"模型目录近期条目"}/> </h3><p><Localized value={"USD / 百万 token；输入输出分别计费，未计缓存折扣、税费和实际路由差异。按目录创建时间选取，"}/> <a href="https://openrouter.ai/rankings" target="_blank" rel="noreferrer"><Localized value={"使用量榜单请查看原站"}/> </a>。</p><div className="table-wrap"><table className="data-table"><thead><tr><th><Localized value={"模型"}/> </th><th><Localized value={"上下文 tokens"}/> </th><th><Localized value={"输入价"}/> </th><th><Localized value={"输出价"}/> </th></tr></thead><tbody>{indicators.models.map(m=><tr key={m.id}><td><a href={m.url} target="_blank" rel="noreferrer">{m.name}</a></td><td>{m.context.toLocaleString()}</td><td><Localized value={m.input===null?'未提供':m.input.toFixed(3)}/></td><td><Localized value={m.output===null?'未提供':m.output.toFixed(3)}/></td></tr>)}</tbody></table></div></>}
 </section>
 <SourceDirectory scope={domain} updates={updates}/></section>;
}

function ArchiveEntry({latest}:{latest:boolean}){
 const {t}=useLanguage();
 const title=latest?t('一度电能买到多少次回答','How many replies per kWh?'):t('数字背后的交付考题','What it takes to deliver');
 const [archive,setArchive]=useState(''),[archiveError,setArchiveError]=useState(false);
 useEffect(()=>()=>{if(archive)URL.revokeObjectURL(archive)},[archive]);
 async function openArchive(){
   const tab=window.open('','_blank');
   if(tab)tab.opener=null;
   setArchiveError(false);
   try{
     const [{issue},{openEdition}]=await Promise.all([latest?import('@/lib/editions/2026-12-13'):import('@/lib/editions/2026-12-06'),import('@/lib/report')]);
     const {url}=openEdition(issue,tab);
     setArchive(url);
   }catch{tab?.close();setArchiveError(true)}
 }
 return <div className="edition-shelf">
  <span>{latest?t('周刊精读','Weekly edition'):t('往期精选','Editors’ archive')}</span>
  {archive?<a className="back-issue" href={archive} target="_blank" rel="noreferrer">{title} <ArrowUpRight size={15}/></a>:<button className="back-issue" onClick={openArchive}>{title} <ArrowUpRight size={15}/></button>}
  <small>{latest?'2026.12.07 – 12.13　·　'+t('5 篇精读','5 stories'):'2026.11.30 – 12.06　·　'+t('7 篇精读','7 stories')}</small>
  {archiveError&&<span role="alert">{t('打开失败，请重试','Try again')}</span>}
 </div>
}
