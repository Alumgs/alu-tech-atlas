'use client';
import {useState,useEffect,useRef} from 'react';
type Run={it:number;flow:number;pue:number;power:number;cash:number;cards:number;stage:number;on:boolean};
const fields=['it','flow','pue','power','cash','cards','stage'] as const;
const f=(n:number)=>n.toLocaleString('zh-CN',{maximumFractionDigits:2});
export default function Lab(){
 const [html,load]=useState(''),[error,setError]=useState(''),[run,update]=useState<Run>(),[base,compare]=useState<Run>(),[done,setDone]=useState(false);
 const ref=useRef<HTMLIFrameElement>(null);
 useEffect(()=>{
  function message(e:MessageEvent){
    if(e.source!==ref.current?.contentWindow||e.origin!=='null'||e.data?.type!=='atlas-preview')return;
    const v=e.data.run as Run;if(!v||!fields.every(k=>Number.isFinite(v[k])))return;
    update(v)
  }
  window.addEventListener('message',message);
  const ctrl=new AbortController();
  fetch('/labs/aidc-v2.txt',{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error();return r.text()}).then(raw=>{
   if(!raw.includes('function forecast('))throw Error();
   // Simulator runs as an opaque-origin document. No account access or saved game from other projects.
   const bridge=`<script>const courseSave={getItem:()=>null,setItem:()=>{}};function publish(r){parent.postMessage({type:'atlas-preview',run:{it:r.it,pue:r.pue,power:r.it*r.pue,flow:r.flowM3h,cash:r.cash,cards:r.gpu,stage:s.test,on:r.on}},'*')};<\/script>`;
   load(raw.replaceAll('localStorage.','courseSave.').replace("<script>'use strict';",bridge+"<script>'use strict';").replace('renderHeader(readout);','renderHeader(readout);publish(readout);').replace("if(loadWarning)say(loadWarning);","startCase('operator');"));
  }).catch(()=>{if(!ctrl.signal.aborted)setError('未能加载教学场景，请确认登录状态后重新载入。')});
  return ()=>{ctrl.abort();window.removeEventListener('message',message)}
 },[]);
 function keep(){
  if(!run?.on)return;
  try{localStorage.setItem('atlas-class-run',JSON.stringify({...run,when:Date.now(),base}));setDone(true)}catch{setError('本机禁止存储，可用模拟器里的存档按钮导出。')}
 }
 return <main className="lab-page">
 <header><a href="/?domain=aidc&view=cases">← 案例研习</a><b>智算中心模拟器 V2 · 384 卡运营局</b>
 <button disabled={!run?.on} onClick={()=>{compare(run);setDone(false)}}>记录基准</button><button disabled={!run?.on} onClick={keep}>{done?'结果已写回本机':'写回研习记录'}</button></header>
 <div className="lab-meter">{run?.on?<><b>投产 {run.cards} 卡</b><span>IT {f(run.it)} kW</span><span>园区 {f(run.power)} kW</span><span>PUE {f(run.pue)}</span><span>流量 {f(run.flow)} m³/h</span><span>预计经营现金流 {f(run.cash)} 元/日</span>{base?<b>较基准 {f(run.cash-base.cash)} 元/日</b>:<span>记录基准后，调整目标利用率或电价再比较。</span>}</>:<span>{error||'实验步骤　依次启动供电、制冷和 IT，记录基准后只调整一个变量。教学局独立运行，离开前可在模拟器中导出存档。'}</span>}</div>
 {html?<iframe ref={ref} title="智算中心模拟器 V2" sandbox="allow-scripts allow-downloads allow-modals" srcDoc={html}/>:<p>{error||'载入园区与机房…'}</p>}</main>
}