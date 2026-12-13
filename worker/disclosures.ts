import {issuers,recentResult,parseFinancial,indexUrl,type Financial} from '../lib/financial.ts';
import {boundedText} from '../lib/http-safety.ts';
type Notice=ReturnType<typeof recentResult>;
type Filing={data:Financial|null;checked:string;notice?:Notice;via?:'scheduled'|'live'|'cached';reportChecked?:string};
const cached=new Map<string,Filing>(),pending=new Map<string,Promise<Filing>>();
const registry='sec-disclosures-v1';
let next=0;
async function read(path:string){
 const now=Date.now(),at=Math.max(now,next);if(at-now>6000)throw Error();
 next=at+500;if(at>now)await new Promise(done=>setTimeout(done,at-now));
 const resp=await fetch('https://data.sec.gov/'+path,{headers:{'User-Agent':'Alumgs Tech Atlas public filings reader/4.8 (https://alu-tech-atlas.alumgs-lab-b74ee9.workers.dev/)','Accept':'application/json'},redirect:'error',signal:AbortSignal.timeout(13000)});
 if(!resp.ok)throw Error();return JSON.parse(await boundedText(resp,12000000)) as unknown;
}
async function saved(kv?:KVNamespace){
 const raw=await kv?.get(registry);
 return (raw?JSON.parse(raw):{}) as Record<string,Filing>;
}
const date=(v:unknown):v is string=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&v<=new Date().toISOString().slice(0,10);
const acc=(v:unknown):v is string=>typeof v==='string'&&/^\d{10}-\d{2}-\d{6}$/.test(v);
function safeData(s:string,d:Financial){
 const ccy=s==='BIDU'||s==='BABA'?'CNY':s==='TSM'?'TWD':'USD';
 if(!d||!date(d.start)||!date(d.end)||!date(d.filed)||d.end<=d.start||d.end>d.filed||
    !acc(d.accession)||d.url!==indexUrl(issuers[s],d.accession)||!Number.isFinite(d.revenue)||d.revenue<=0||d.currency!==ccy||
    !/^(10-Q|10-K|20-F)(\/A)?$/.test(d.form)||!/^FY\d{4}( Q[1-4])?$/.test(d.quarter)||d.cashStart!=null&&(!date(d.cashStart)||d.cashStart>d.end))return null;
 const clean:Financial={start:d.start,end:d.end,filed:d.filed,form:d.form,quarter:d.quarter,accession:d.accession,url:d.url,currency:ccy,revenue:d.revenue,cashStart:d.cashStart};
 for(const k of ['prior','op','net','gross','priorOp','priorGross','ocf','capex','cashNet','sbc','ar','priorAr','inventory','priorStock','debt','cash'] as const)if(Number.isFinite(d[k]))clean[k]=d[k];
 if(Array.isArray(d.tags))clean.tags=d.tags.filter(t=>typeof t==='string'&&/^[a-zA-Z0-9]{1,100}$/.test(t)).slice(0,24);
 return clean;
}
function safeNotice(symbol:string,n:Notice){
 const number=typeof n?.url==='string'?n.url.match(/(\d{10}-\d{2}-\d{6})-index\.html$/)?.[1]:undefined;
 if(!n||!number||!date(n.date)||n.url!==indexUrl(issuers[symbol],number)||!['8-K','10-Q','10-K','6-K','20-F'].includes(n.form))return;
 return {date:n.date,form:n.form,url:n.url};
}
function combine(old:Filing|undefined,data:Financial|null,notice:Notice,via:Filing['via']):Filing{
 const checked=new Date().toISOString();
 const useData=data&&(!old?.data||data.end>old.data.end||data.end===old.data.end&&(data.filed||'')>=(old.data.filed||''));
 return {data:useData?data:old?.data||null,notice:notice&&(!old?.notice||notice.date>=old.notice.date)?notice:old?.notice,
  checked,via,reportChecked:useData?checked:old?.reportChecked};
}
export async function saveDisclosures(kv:KVNamespace,records:unknown){
 if(!records||typeof records!=='object'||Array.isArray(records))return 0;
 const rows=await saved(kv);let count=0;
 for(const [symbol,item] of Object.entries(records)){
  if(!Object.hasOwn(issuers,symbol)||!item||typeof item!=='object')continue;
  const data=safeData(symbol,item.data),notice=safeNotice(symbol,item.notice);
  if(!data&&!notice)continue;
  rows[symbol]=combine(rows[symbol],data,notice,'scheduled');count++;
 }
 if(count){await kv.put(registry,JSON.stringify(rows));cached.clear()}
 return count;
}
export async function disclosures(request:Request,kv?:KVNamespace){
 const symbol=new URL(request.url).searchParams.get('symbol')||'';
 if(request.method!=='GET'||!Object.hasOwn(issuers,symbol))return Response.json({}, {status:400});
 const existing=cached.get(symbol);
 if(existing&&Date.now()-Date.parse(existing.checked)<3600000)return Response.json(existing);
 const old=(await saved(kv).catch(()=>undefined))?.[symbol]||existing;
 if(old&&Date.now()-Date.parse(old.checked)<7*3600000&&new URL(request.url).searchParams.get('refresh')!=='1')return Response.json(old);
 const cik=issuers[symbol],file='CIK'+String(cik).padStart(10,'0')+'.json';
 try{
  let task=pending.get(symbol);
  if(!task){
    task=(async()=>{
     const notice=await read('submissions/'+file).then(x=>recentResult(x,cik)).catch(()=>undefined);
     const data=await read('api/xbrl/companyfacts/'+file).then(x=>parseFinancial(symbol,x)).catch(()=>null);
     if(!data&&!notice)throw Error();
     const result=combine(old,data,notice,'live');cached.set(symbol,result);return result;
    })().finally(()=>pending.delete(symbol));pending.set(symbol,task)
  }
  return Response.json(await task);
 }catch{
  if(old)return Response.json({...old,via:'cached'});
  return Response.json({error:'SEC 暂不可用，保留已核对的报告期。'},{status:503});
 }
}
