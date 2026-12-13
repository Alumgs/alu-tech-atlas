'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import type {Domain} from '@/lib/content';
const cases=[
 ['a01 a02 a03 a09 a13','1 MW 可以交付多少机柜？','园区入口功率上限 1,200 kW，PUE 为 1.25。先扣除配套系统的用电，得到 960 kW 的 IT 上限。再留 15% 的 IT 余量，按 40 kW 一柜计算，816 ÷ 40 向下取整为 20 柜。','若制冷侧只支持 720 kW IT，能承诺几柜？',['18 柜','20 柜','24 柜'],0,'720 ÷ 40 为 18，低于供电侧的 20。这里假定 720 kW 已扣除制冷冗余，若未扣除还要重算。','a03'],
 ['a04 a05 a11 a14','为什么增大流量不一定节电？','以清水近似，冷量 kW ≈ 1.163 × 流量 m³/h × 温差 K。把 800 kW 热量交给水侧，温差 8 K 时需约 86 m³/h。保持热量不变，缩小温差会增加所需流量，泵功率也可能上升。','若温差降至 4 K，理论流量如何变化？',['不变','约 172 m³/h','约 43 m³/h'],1,'分母减半，流量翻倍。真实回路要使用介质密度和比热，另查泵曲线、压差和换热器能力。','a04'],
 ['a06 a07 a08','算力翻倍，训练吞吐为什么没翻倍？','每步串行计算 80 毫秒、通信 20 毫秒。扩容后计算减半，通信因集合操作增至 35 毫秒。固定全局批量，端到端步时从 100 降为 75 毫秒。','新吞吐是原来的多少？',['2 倍','0.75 倍','约 1.33 倍'],2,'同一批量除以步时，100 ÷ 75 ≈ 1.33。若通信与计算重叠，应读关键路径，避免重复计时。','a07'],
 ['a10 a12 m07','把告警变成可核对的工单','假设一天有 2,000 个测点窗口，共 10 个异常。检测器找出 8 个，也把 12 个正常窗口报成异常。排班看总复核工作量，模型复盘还要看漏报。','值班员看到的告警，有多少是真的？',['40%','80%','99%'],0,'精确率为 8 ÷ 20，召回率为 8 ÷ 10。建议把告警、复核、关单时间分开记录，重复窗口合并到同一事件。','m07'],
 ['r01 r02 r03 r04 r05 r06','末端误差如何传到抓取点？','假设末端到转轴 0.6 米，单关节角误差 1 度。小角度下切向误差约等于半径乘弧度，即 0.6 × π ÷ 180 米。还要叠加相机标定和负载挠曲。','仅此关节带来约多少偏移？',['0.6 毫米','10.5 毫米','60 毫米'],1,'角度代入公式前先转换为弧度。试验时固定工装、改变臂展再测，检查误差是否随半径增大。','r04'],
 ['r10 r11 r12 r14','机房巡检如何验收？','100 次巡检中，92 次走完路线，其中 7 次缺照片，5 次依赖人工接管，两类有 2 次重合。验收要求独立完成路线且证据齐全。','符合条件的任务有多少次？',['80','82','92'],1,'92 − 7 − 5 + 2 = 82。按任务编号去重，单独统计接管原因和补拍工时。','r14'],
 ['r07 r08 r09 r13 w01 w02 w03','仿真成功率能否预测现场表现？','将测试集按场景分组。仿真里常规与遮挡场景分别成功 98% 和 60%。现场常规占七成，遮挡占三成。先按现场频率重加权，再用独立现场样本核验。','加权成功率估计是多少？',['79%','98%','86.6%'],2,'0.7 × 98% + 0.3 × 60% = 86.6%。估计成立还要求同类场景难度一致，不能把这个值直接当成交付结果。','r09'],
 ['m01 m03 m08 m09','长上下文占多少显存？','一个请求有 32 层、8 个 KV 头、头维 128，以每元素 2 字节保存 K 与 V。每个 token 需要 2 × 32 × 8 × 128 × 2 字节，即 128 KiB。','8,192 个 token 的 KV 缓存是多少？',['1 GiB','128 MiB','8 GiB'],0,'128 KiB × 8,192 = 1 GiB。并发请求通常需要分别计算，权重、工作区和碎片另计。','m03'],
 ['m02 m04 m05 m06','知识问答错在检索还是生成？','抽取 100 道可回答的问题。检索器为 80 道题找到正确证据，生成器在这些题中给出 68 个引用与答案都正确的结果。','已有正确证据时，生成成功率是多少？',['68%','80%','85%'],2,'条件成功率为 68 ÷ 80 = 85%。端到端成功率是 68%，复盘时把漏检样本与引用错误样本拆开。','m06']
] as const;
const n=(x:number)=>x.toLocaleString('zh-CN',{maximumFractionDigits:2});
export function Lesson({id}:{id:string}){
 const item=cases.find(x=>x[0].split(' ').includes(id));
 const [pick,choose]=useState(-1);
 if(!item)return null;
 const [,title,body,question,options,answer,why,link]=item;
 return <section className="lesson"><small>推演练习　/　教学假设</small><h2>{title}</h2><p>{body}</p><b>{question}</b>
 <div className="switchline">{options.map((label,i)=><button key={i} aria-pressed={i===pick} onClick={()=>choose(i)}>{label}</button>)}</div>
 {pick>=0&&<p role="status">{pick===answer?'回答正确。':'再看一次计算口径。'}{why}</p>}
 {link!==id&&<Link prefetch={false} href={'/read/'+link}>延伸阅读 ↗　</Link>}
 {id.startsWith('a')&&<a href="/lab" target="_blank" rel="noreferrer">在 384 卡园区做实验 ↗</a>}</section>
}
export function Classroom({domain,library}:{domain:Domain;library:boolean}){
 const [load,set]=useState(70),[delta,temp]=useState(8),[price,rate]=useState(.65);
 const [record,restore]=useState<{it:number;pue:number;flow:number;cash:number;when:number;base?:{cash:number}}>();
 useEffect(()=>{function read(){try{const r=JSON.parse(localStorage.getItem('atlas-class-run')||'null');if(r&&[r.it,r.pue,r.flow,r.cash,r.when].every(Number.isFinite))restore(r)}catch{}}
 read();window.addEventListener('storage',read);return ()=>window.removeEventListener('storage',read)},[]);
 const aidc=domain==='aidc',track=aidc?'从一柜到一座园区':domain==='robot'?'从感知标定到巡检验收':'从显存预算到应用评测';
 const lessons=aidc?['a01','a04','a07','a10']:domain==='robot'?['r04','r09','r14']:['m03','m06','m07'];
 const server=12*(32*.7+6)*(.35+.65*load/100),it=server+22,liquid=server*.9,aux=it*.022+(.1*server+22)*.05,facility=(it+aux)*1.2+it*.055+20;
 return <section className="classroom"><div className="switchline"><strong>{track}</strong>{aidc&&<a className="lab-link" target="_blank" rel="noreferrer" href="/lab">启动智算中心模拟器 V2 ↗</a>}</div>
 <div className="study-route">{lessons.map((id,i)=><Link prefetch={false} key={id} href={'/read/'+id+'#practice'}>0{i+1}　{cases.find(v=>v[0].split(' ').includes(id))?.[1]}</Link>)}</div>
 {aidc&&<details open={!library}><summary>实验课　384 卡园区的功率、流量与电费</summary>
 <p>先预测利用率上升后 PUE 和总电费的变化，再到模拟器依次启动供电、制冷、IT。记录基准，每次只调整一个参数，比较园区功率与每日现金流。</p>
 <div className="lab-fields">{[{a:'目标利用率',x:load,min:10,max:100,inc:5,set,unit:'%'},{a:'水侧温差',x:delta,min:4,max:14,inc:1,set:temp,unit:' K'},{a:'电价',x:price,min:.3,max:1.5,inc:.05,set:rate,unit:' 元/kWh'}].map(t=><label key={t.a}>{t.a}　<b>{t.x}{t.unit}</b><input type="range" value={t.x} min={t.min} max={t.max} step={t.inc} onChange={e=>t.set(+e.target.value)}/></label>)}</div>
 <div className="lab-readout">{[['IT 负载',n(it)+' kW'],['园区功率',n(facility)+' kW'],['PUE',n(facility/it)],['水流量',n(liquid/(1.163*delta))+' m³/h'],['全天电费',n(facility*24*price)+' 元']].map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
 <p>假设 12 柜，每柜 32 张 700 W 卡和 6 kW 配套设备。服务器满载功率乘以（0.35 + 0.65 × 利用率），再加 22 kW 网络负载得到 IT 功率。PUE 等于园区功率除以 IT 功率。固定用电被摊薄时，PUE 可以下降，电费却仍上涨。</p>
 <small>本页为敏感性算例，按 COP 5、九成服务器热量进水侧计算。流量 = 液冷热量 ÷（1.163 × 温差）。模拟器按实际选卡、需求和设备容量运行，水侧温差固定为 8 K。</small>
 {record&&<p className="record">上次实验　{new Date(record.when).toLocaleString('zh-CN')} · IT {n(record.it)} kW · PUE {n(record.pue)} · {n(record.flow)} m³/h · 预计经营现金流 {n(record.cash)} 元/日 {record.base&&Number.isFinite(record.base.cash)?' · 较基准变化 '+n(record.cash-record.base.cash)+' 元/日':''}</p>}</details>}
 {!aidc&&!library&&<Lesson key={domain} id={lessons.at(-1)!}/>}</section>
}