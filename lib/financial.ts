export const issuers:Record<string,number>={GOOGL:1652044,MSFT:789019,NVDA:1045810,META:1326801,AVGO:1730168,TSLA:1318605,AMD:2488,BABA:1577552,DELL:1571996,VRT:1674101,BIDU:1329099,SMCI:1375365,SERV:1832483,TSM:1046179,ANT:2130357};
export const ticker=(code:string)=>code.split(' ')[0]==='9888.HK'?'BIDU':code.split(' ')[0];
export type Financial={
 end:string;start?:string;quarter:string;currency:string;revenue:number;prior?:number;gross?:number;op?:number;net?:number;ocf?:number;capex?:number;cashStart?:string;cashNet?:number;cash?:number;debt?:number;ar?:number;inventory?:number;sbc?:number;priorOp?:number;priorGross?:number;priorAr?:number;priorStock?:number;
 form:string;filed?:string;url:string;tags?:string[];note?:string;accession?:string;
};
type Fact={val:number;start?:string;end:string;filed:string;accn:string;form:string;fy:number;fp:string};
export function indexUrl(cik:number,accn:string){
 return 'https://www.sec.gov/Archives/edgar/data/'+cik+'/'+accn.replace(/-/g,'')+'/'+accn+'-index.html';
}
const diff=(a?:string,b?:string)=>(Date.parse(b||'')-Date.parse(a||''))/86400000;
export function parseFinancial(symbol:string,raw:unknown):Financial|null{
 const root=raw as {cik:number;facts:Record<string,Record<string,{units:Record<string,Fact[]>}>>};
 const cik=issuers[symbol];
 if(!cik||root.cik!==cik)return null;
 const fs=root.facts['us-gaap']||root.facts['ifrs-full'];
 if(!fs)return null;
 const currency=['BABA','BIDU'].includes(symbol)?'CNY':symbol==='TSM'?'TWD':'USD';
 const rows=(tag:string)=>fs[tag]?.units[currency]||[];
 const revenueTags=['Revenues','RevenueFromContractWithCustomerExcludingAssessedTax','SalesRevenueNet','Revenue'];
 const newest=revenueTags.flatMap(tag=>rows(tag).filter(f=>f.start&&f.val>0&&/^(10-Q|10-K|20-F)(\/A)?$/.test(f.form)&&/^\d{10}-\d{2}-\d{6}$/.test(f.accn)&&f.filed>=f.end&&f.filed<=new Date().toISOString().slice(0,10)&&
 (f.form.startsWith('10-Q')?Math.abs(diff(f.start,f.end)-91)<12:Math.abs(diff(f.start,f.end)-365)<15)).map(f=>({tag,...f}))).sort((a,b)=>b.end.localeCompare(a.end)||b.filed.localeCompare(a.filed))[0];
 if(!newest)return null;
 const {start,end,accn,form,filed,fy,fp,tag}=newest;
 const same=(f:Fact)=>f.accn===accn&&Number.isFinite(f.val);
 const tags=[tag];
 const find=(keys:string,test:(f:Fact)=>boolean)=>{
  for(const k of keys.split(' ')){const f=rows(k).find(x=>same(x)&&test(x));if(f){if(!tags.includes(k))tags.push(k);return f}}
 };
 const val=(f?:Fact)=>f?f.val/1e6:undefined;
 const exact=(f:Fact)=>f.start===start&&f.end===end;
 const last=(f:Fact)=>Math.abs(diff(f.end,end)-365)<12&&Math.abs(diff(f.start,start)-365)<12;
 const atEnd=(f:Fact)=>!f.start&&f.end===end;
 const before=(f:Fact)=>!f.start&&f.end<end&&diff(f.end,end)<=380;
 const op='OperatingIncomeLoss ProfitLossFromOperatingActivities',net='NetIncomeLoss ProfitLoss',ar='AccountsReceivableNetCurrent CurrentTradeReceivables',stock='InventoryNet Inventories';
 const gross=(test:(f:Fact)=>boolean)=>{
  const g=val(find('GrossProfit',test));if(g!=null)return g;
  const sales=val(find(tag,test)),cost=val(find('CostOfRevenue CostOfGoodsAndServicesSold CostOfSales',test));
  return sales!=null&&cost!=null?sales-cost:undefined
 };
 const cf=find('NetCashProvidedByUsedInOperatingActivities CashFlowsFromUsedInOperatingActivities',f=>!!f.start&&f.end===end&&diff(f.start,f.end)>75);
 const span=(f:Fact)=>!!cf&&f.start===cf.start&&f.end===end;
 const capex=val(find('PaymentsToAcquirePropertyPlantAndEquipment PaymentsToAcquireProductiveAssets PurchaseOfPropertyPlantAndEquipment',span));
 return {end,start,quarter:'FY'+fy+(fp&&fp!=='FY'?' '+fp:''),currency,revenue:newest.val/1e6,prior:val(find(tag,last)),gross:gross(exact),op:val(find(op,exact)),net:val(find(net,exact)),priorOp:val(find(op,last)),priorGross:gross(last),
 ocf:val(cf),cashStart:cf?.start,capex,cashNet:val(find(net,span)),sbc:val(find('ShareBasedCompensation',span)),
 ar:val(find(ar,atEnd)),inventory:val(find(stock,atEnd)),priorAr:val(find(ar,before)),priorStock:val(find(stock,before)),cash:val(find('CashAndCashEquivalentsAtCarryingValue CashAndCashEquivalents',atEnd)),debt:val(find('LongTermDebtNoncurrent',atEnd)),
 form,filed,url:indexUrl(cik,accn),accession:accn,tags}
}
export function recentResult(raw:unknown,cik:number){
 const r=(raw as {filings?:{recent?:Record<string,string[]>}})?.filings?.recent;
 const i=r?.form.findIndex((v,j)=>['10-Q','10-K','20-F','6-K'].includes(v)||v==='8-K'&&r.items[j]?.includes('2.02'))??-1;
 if(!r||i<0||!/^\d{10}-\d{2}-\d{6}$/.test(r.accessionNumber[i]))return;
 return {date:r.filingDate[i],form:r.form[i],url:indexUrl(cik,r.accessionNumber[i])}
}
export const change=(a?:number,b?:number)=>a!=null&&b!=null&&b>0?100*(a/b-1):undefined;
export const pct=(v?:number)=>v!=null?v.toFixed(1)+'%':'—';
export const fmt=(v?:number)=>v==null?'—':v.toLocaleString('zh-CN',{maximumFractionDigits:3});
export const currencies:Record<string,string>={USD:'美元',CNY:'人民币',TWD:'新台币',JPY:'日元',EUR:'欧元',HKD:'港元'};
export const money=(v:number|undefined,c:string)=>v==null?'未提供':fmt(v)+' 百万'+currencies[c];
export function metrics(r:Financial){
 return {growth:change(r.revenue,r.prior),gm:r.gross!=null?r.gross/r.revenue*100:undefined,om:r.op!=null?r.op/r.revenue*100:undefined,
 fcf:r.ocf!=null&&r.capex!=null?r.ocf-r.capex:undefined,
 dso:r.ar!=null&&r.start&&Number.isFinite(diff(r.start,r.end))?r.ar/r.revenue*(1+diff(r.start,r.end)):undefined};
}
