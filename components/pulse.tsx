'use client';
import {useEffect,useState} from 'react';
import type {Channel,Pulse} from '@/lib/pulse';
const tabs={hot:'热点追踪',models:'模型榜与价格',daily:'日报',weekly:'周报'};
export function PulseBoard(){
 const [tab,choose]=useState<Channel|null>(null),[data,set]=useState<Pulse&{checked:number;stale:boolean}|null>(null),[failed,error]=useState(false),[attempt,retry]=useState(0),[input,change]=useState(20),[output,changeOut]=useState(5);
 useEffect(()=>{if(!tab)return;const ctrl=new AbortController();
 fetch('/api/pulse?view='+tab,{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<Pulse&{checked:number;stale:boolean}>}).then(r=>{if(!ctrl.signal.aborted)set(r)}).catch(()=>{if(!ctrl.signal.aborted)error(true)});
 return ()=>ctrl.abort()},[tab,attempt]);
 return <section className="pulse-board">
 <div className="switchline"><strong>AIHOT</strong>{(Object.keys(tabs) as Channel[]).map(k=><button key={k} aria-expanded={tab===k} onClick={()=>{set(null);error(false);choose(k===tab?null:k)}}>{tabs[k]}</button>)}</div>
 {tab&&(failed?<p role="alert">暂时读取失败。<button onClick={()=>{error(false);retry(x=>x+1)}}>重新读取</button> · <a href="https://aihot.news/" target="_blank" rel="noreferrer">访问 AIHOT ↗</a></p>:!data?<p>正在读取 AIHOT…</p>:<>
 <div className="pulse-caption"><a target="_blank" rel="noreferrer" href={data.url}>AIHOT ↗　{data.stamp}</a>　{data.label}　{data.stale?'上次成功缓存':'采集'} {new Date(data.checked).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})} 北京时间</div>
 {tab==='models'?<><div className="switchline"><b>估算调用成本</b>{[input,output].map((v,i)=><label key={i}>{i?'输出':'输入'} <input type="number" min="0" max="100000" value={v} onChange={e=>(i?changeOut:change)(Math.min(100000,Math.max(0,+e.target.value)))}/> 万 token</label>)}</div><p className="muted">综合分不代表正确率。按榜单标价估算，不含缓存、批量折扣和分档计费。列表为公开数据节选。</p></>:null}
 <ol className="pulse-list">{data.rows.map((r,i)=><li key={i}><span>{String(i+1).padStart(2,'0')}</span><div><a href={r.url} target="_blank" rel="noreferrer">{r.title} ↗</a><small>{tab==='models'?'每百万 token 输入 / 输出 · ':''}{r.detail}</small></div>{r.metric&&<strong>{r.metric} 分<small>{r.input!=null&&r.output!=null?'约 $'+((r.input*input+r.output*output)/100).toFixed(3):'缺单价'}</small></strong>}</li>)}</ol>
 </>)}</section>
}