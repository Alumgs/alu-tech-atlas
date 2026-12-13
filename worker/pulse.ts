import {feeds,readPulse,type Channel,type Pulse} from '../lib/pulse.ts';
import {boundedText} from '../lib/http-safety.ts';
const cache=new Map<Channel,{at:number;payload:Pulse}>();
export async function pulse(request:Request){
 const key=new URL(request.url).searchParams.get('view') as Channel;
 if(request.method!=='GET'||!Object.hasOwn(feeds,key))return Response.json({}, {status:400});
 const old=cache.get(key),reply=(v:{at:number;payload:Pulse},stale=false)=>Response.json({...v.payload,checked:v.at,stale});
 if(old&&Date.now()-old.at<900000)return reply(old);
 try{
  const res=await fetch('https://aihot.news/'+feeds[key],{headers:{'Accept-Encoding':'gzip, br',Accept:'text/markdown'},signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error();
  const payload=readPulse(key,await boundedText(res,500000));
  if(!payload.rows.length)throw Error();
  const v={at:Date.now(),payload};cache.set(key,v);return reply(v);
 }catch{return old?reply(old,true):Response.json({error:'AIHOT 暂未返回有效记录'},{status:503})}
}