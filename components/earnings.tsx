'use client';
import {useEffect,useState} from 'react';
import {snapshots} from '@/lib/filings';
import {issuers,parseFinancial,metrics,pct,fmt,currencies,ticker,type Financial} from '@/lib/financial';
import {exportGuide,guide} from '@/lib/guide';
import type {companies} from '@/lib/content';
import {useReaderPreferences} from './reader-preferences';
type Company=(typeof companies)[number];
type Result={via?:string;reportChecked?:string;data?:Financial;notice?:{date:string;form:string;url:string};checked?:string;error?:string};
export function useReports(list:Company[],selected:Company|null,active:boolean){
 const {preferences}=useReaderPreferences();
 const [reports,set]=useState<Record<string,Result>>({}),[busy,loading]=useState(false),[id,refresh]=useState(0);
 const keys=Array.from(new Set([...(selected?[selected]:[]),...(active?list:[])].map(c=>ticker(c.code)).filter(s=>Object.hasOwn(issuers,s)))).join(',');
 useEffect(()=>{
  if(!keys||!preferences.autoRefresh&&!id){loading(false);return}
  const ctrl=new AbortController();loading(true);
  void (async()=>{for(const key of keys.split(',')){
   if(ctrl.signal.aborted)return;
   try{
    const res=await fetch('/api/disclosures?symbol='+key+(id?'&refresh=1':''),{signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(43000)])});if(!res.ok)throw Error();
    const row=await res.json() as Result;
    if(!ctrl.signal.aborted)set(old=>({...old,[key]:{...row,data:row.data||old[key]?.data}}));
   }catch{if(!ctrl.signal.aborted)set(old=>({...old,[key]:{...old[key],error:'SEC 暂不可用，保留存档'}}))}
   if(ctrl.signal.aborted)return;await new Promise(r=>setTimeout(r,440));
  }if(!ctrl.signal.aborted)loading(false)})();
  return ()=>ctrl.abort()
 },[keys,id,preferences.autoRefresh]);
 const report=(c:Company)=>{
  const k=ticker(c.code),state=reports[k],saved=snapshots[k],live=state?.data;
  const useLive=live&&(!saved||live.end>saved.end||live.end===saved.end&&live.start===saved.start&&(live.filed||'')>=(saved.filed||''));
  const r=useLive?live:saved;
  const latest=state?.notice;
  const checked=state?.reportChecked||state?.checked;
  const label=state?.via==='cached'?'最近成功':state?.via==='scheduled'?'SEC 定时核对':'SEC 核对';
  return {r,latest:latest&&(!r||latest.date>(r.filed||r.end))?latest:undefined,status:state?.error||(useLive&&checked?label+' · '+new Date(checked).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):r?'披露存档':'未取得可比报表')};
 };
 return {report,busy,check:()=>refresh(x=>x+1)}
}
type Props={c:Company;info:ReturnType<ReturnType<typeof useReports>['report']>};
export function Figures({c,info:{r,status,latest}}:Props){
 if(!r)return <><td colSpan={2}>{c.period}<small>暂无可比合并报表</small></td><td><a href={c.ir} target="_blank" rel="noreferrer">核查官网 ↗</a></td></>;
 const m=metrics(r);
 return <><td>{r.quarter}<small>{r.end} · {status}</small>{latest&&<small className="flag">新文件 {latest.form}</small>}</td>
 <td>{fmt(r.revenue)}<small>百万{currencies[r.currency]} {m.growth!=null?' · 同比 '+pct(m.growth):''}</small></td>
 <td>{m.gm!=null?pct(m.gm):m.om!=null?pct(m.om):r.net!=null?pct(100*r.net/r.revenue):'—'}<small>{m.gm!=null?'毛利率':m.om!=null?'营业利润率':r.net!=null?'净利率':'暂无可比项目'}</small></td></>
}
export function Earnings({c,info,check}:Props&{check:()=>void}){
 const key=ticker(c.code),[err,error]=useState(''),[busy,set]=useState(false),[custom,manual]=useState<Financial>();
 const r=custom||info.r,n=info.latest;
 async function save(mode:'docx'|'html'){
  if(!r)return;set(true);error('');
  try{await exportGuide(c.name,key,r,mode)}catch(e){error(e instanceof Error?e.message:'导出失败')}finally{set(false)}
 }
 return <div className="filing">
 <div className="switchline"><strong>财报读报指南</strong><small>{custom?'本地录入':info.status}</small>{issuers[key]&&<button onClick={check}>检查 SEC</button>}</div>
 {n&&<a className="flag" href={n.url} target="_blank" rel="noreferrer">{n.date} · {n.form} 新披露，点击核查原件 ↗　尚未并入下方数据</a>}
 {r?<><div className="financial-head"><span>{r.quarter} · 截至 {r.end}</span><b>{fmt(r.revenue)} 百万{currencies[r.currency]}</b><span>集团收入　{r.prior?'同比 '+pct(metrics(r).growth):r.form}</span></div>
 <div className="switchline"><button className="download-primary" disabled={busy} onClick={()=>void save('docx')}>公众号 DOCX ↓</button><button disabled={busy} onClick={()=>void save('html')}>图文报告 HTML ↓</button><a href={r.url} target="_blank" rel="noreferrer">原始披露 ↗</a></div>
 {err&&<p role="alert">{err}</p>}
 <details className="guide"><summary>展开五步解读与指标速查</summary>{guide(c.name,key,r).map((b,i)=>b.kind==='photo'?<img key={i} src={b.url} alt={b.text}/>:b.url?<a key={i} target="_blank" rel="noreferrer" href={b.url}>{b.text}</a>:b.kind==='head'?<h3 key={i}>{b.text}</h3>:<p key={i} className={b.kind}>{b.text}</p>)}</details></>:<p>{c.note}　可在下方录入已核对的公开报表。</p>}
 <details><summary>补录新财报 · 本地分析</summary>
 {issuers[key]&&<div className="sec-import"><a target="_blank" rel="noreferrer" href={'https://data.sec.gov/api/xbrl/companyfacts/CIK'+String(issuers[key]).padStart(10,'0')+'.json'}>SEC 原始数据 ↗</a><label>导入本公司 Companyfacts JSON<input type="file" accept=".json,application/json" onChange={async e=>{
   const file=e.target.files?.[0];e.target.value='';if(!file)return;
   try{
    if(file.size>12000000)throw Error();
    const found=parseFinancial(key,JSON.parse(await file.text()));
    if(!found)throw Error();
    manual({...found,note:'本地文件提取，须对照原始申报文件。'+(info.r&&found.end<info.r.end?'本文件比本站存档更早。':'')});error('');
   }catch{error('请使用本公司 12 MB 以内、含可比年报或季报的 SEC Companyfacts 文件。')}
  }}/></label><small>仅在本机读取，不上传。请核对文件来源和提取的报告期。</small></div>}
 <form className="manual-finance"  onSubmit={e=>{
  e.preventDefault();const fd=new FormData(e.currentTarget),str=(k:string)=>String(fd.get(k)||'').trim(),num=(k:string)=>str(k)?Number(str(k)):undefined;
  if(!/^https:\/\//.test(str('url'))||!str('start')||str('start')>str('end')){error('核对起止日期和 HTTPS 披露网址');return}
  manual({start:str('start'),end:str('end'),form:'手工录入 · 未经站点复核',quarter:str('quarter'),url:str('url'),revenue:num('revenue')!,currency:str('currency'),prior:num('prior'),op:num('op'),net:num('net'),ocf:num('ocf'),capex:num('capex'),gross:num('gross'),cash:num('cash'),inventory:num('inventory'),ar:num('ar'),note:str('note')});error('');e.currentTarget.closest('details')!.open=false
 }}>
 <p>所有金额填写同一期间、同一币种的百万单位。仅本次打开有效，空白表示未披露。</p>
 <label>报告期<select name="quarter">{['Q1','Q2','Q3','Q4','H1','FY'].map(t=><option key={t}>{t}</option>)}</select></label>
 <label>币种<select name="currency">{Object.keys(currencies).map(t=><option key={t}>{t}</option>)}</select></label>
 <label>开始日期<input type="date" name="start" required/></label><label>期末日期<input type="date" name="end" required/></label>
 {Object.entries({revenue:'营收 *',prior:'上年同期收入',gross:'毛利',op:'营业利润',net:'净利润',ocf:'经营现金流',capex:'资本支出（正数）',ar:'应收账款',inventory:'期末存货',cash:'现金及等价物'}).map(([k,l])=><label key={k}>{l}<input type="number" step="any" min={k==='revenue'?0.000001:k==='capex'?0:undefined} name={k} required={k==='revenue'}/></label>)}
 <label>公告原文<input required type="url" name="url" placeholder="https://"/></label><label>分部与指引摘记<input name="note" maxLength={900}/></label>
 <button>按本次数据分析</button><button type="button" onClick={()=>manual(undefined)}>恢复存档</button></form></details>{!r&&err&&<p role="alert">{err}</p>}
 </div>
}