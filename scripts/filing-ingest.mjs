// Reuse the site's scheduled refresh and authenticated admin channel.
// Only the two public SEC JSON feeds are read. Never forward a session to a publisher.
import {issuers,parseFinancial,recentResult} from '../lib/financial.ts';
import {boundedText} from '../lib/http-safety.ts';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function refreshFilings(origin,cookie,password){
 const headers={'User-Agent':'Alumgs Tech Atlas public filings reader/4.8 (https://alu-tech-atlas.alumgs-lab-b74ee9.workers.dev/)','Accept':'application/json'};
 const records={},errors={};let stop=false;
 async function read(path,parse){
  if(stop)return;
  await sleep(480);
  try{
   const response=await fetch('https://data.sec.gov/'+path,{headers,redirect:'error',signal:AbortSignal.timeout(14000)});
   if(!response.ok){
    if(response.status===429||response.status===403)stop=true;
    errors[response.status]=(errors[response.status]||0)+1;
    await response.body?.cancel();return
   }
   return parse(JSON.parse(await boundedText(response,12000000)))
  }catch{errors.other=(errors.other||0)+1}
 }
 for(const [symbol,cik] of Object.entries(issuers)){
  if(stop)break;
  const file='CIK'+String(cik).padStart(10,'0')+'.json';
  const notice=await read('submissions/'+file,x=>Number(x.cik)===cik?recentResult(x,cik):undefined);
  const data=await read('api/xbrl/companyfacts/'+file,x=>parseFinancial(symbol,x));
  if(data||notice)records[symbol]={data,notice};
 }
 console.log('EDGAR refresh',JSON.stringify({reports:Object.values(records).filter(x=>x.data).length,notices:Object.values(records).filter(x=>x.notice).length,errors}));
 if(!Object.keys(records).length)return;
 const r=await fetch(new URL('/api/admin/disclosures',origin),{method:'POST',redirect:'error',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({currentPassword:password,records}),signal:AbortSignal.timeout(22000)});
 if(!r.ok)throw Error('Report sync HTTP '+r.status);
 const result=await r.json();console.log('EDGAR sync saved',Number(result.count));
}
