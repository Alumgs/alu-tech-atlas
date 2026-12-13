import {issuers,recentResult,parseFinancial,type Financial} from '../lib/financial.ts';
import {boundedText} from '../lib/http-safety.ts';
type Filing={data:Financial|null;checked:string;notice?:ReturnType<typeof recentResult>};
const cached=new Map<string,Filing>(),pending=new Map<string,Promise<Filing>>();
let next=0;
async function read(path:string){
 const now=Date.now(),at=Math.max(now,next);if(at-now>6000)throw Error();
 next=at+350;if(at>now)await new Promise(done=>setTimeout(done,at-now));
 const resp=await fetch('https://data.sec.gov/'+path,{headers:{'User-Agent':'Alu Tech Atlas Research https://alu-tech-atlas.alumgs-lab-b74ee9.workers.dev/','Accept-Encoding':'gzip'},redirect:'error',signal:AbortSignal.timeout(18000)});
 if(!resp.ok)throw Error();return JSON.parse(await boundedText(resp,12000000)) as unknown
}
export async function disclosures(request:Request){
 const symbol=new URL(request.url).searchParams.get('symbol')||'';
 if(request.method!=='GET'||!Object.hasOwn(issuers,symbol))return Response.json({}, {status:400});
 const existing=cached.get(symbol);
 if(existing&&Date.now()-Date.parse(existing.checked)<3600000)return Response.json(existing);
 const cik=issuers[symbol],file='CIK'+String(cik).padStart(10,'0')+'.json';
 try{
  let task=pending.get(symbol);
  if(!task){
    task=(async()=>{
     const data=await read('api/xbrl/companyfacts/'+file).then(x=>parseFinancial(symbol,x)).catch(()=>null);
     const notice=await read('submissions/'+file).then(x=>recentResult(x,cik)).catch(()=>undefined);
     if(!data&&!notice)throw Error();
     const result={data,notice,checked:new Date().toISOString()};
     if(data)cached.set(symbol,result);return result;
    })().finally(()=>pending.delete(symbol));pending.set(symbol,task)
  }
  return Response.json(await task)
 }catch{return Response.json({error:'SEC 暂不可用，保留已核对的报告期。'},{status:503})}
}