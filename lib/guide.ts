import {issuers,metrics,currencies,fmt,pct,change,type Financial} from './financial.ts';
import {word,wordType,safe,base64,type Block} from './publication.ts';
export const special=(r:Financial)=>r.accession==='0001045810-26-000101'&&r.end==='2026-10-25';
const prompts:Record<string,string>={
 '688836.SH':'把库存拆分为原材料、在产品和产成品，再与后续交付、售后备件和应收回款核对。判断在制品增加是否有相应在手订单支持。',
 '9880.HK':'分别观察工业客户试用与正式验收，确认服务收入是否覆盖调试、维修与驻场成本。',
 ANT:'结合客户用量、算力采购承诺和预付安排看成本。购买设备支出不覆盖向外部云厂商租用的算力。',
 NVDA:'把数据中心计算与网络收入拆开。客户若提前采购芯片，下一步还要看整机验证、网络交付和云端可租实例能否同步跟上。',
 VRT:'从新增订单、在手订单到确认收入分三步核查。供电和散热设备的项目周期长，延期验收会让订单增长与当期现金流背离。',
 AVGO:'分别跟踪定制芯片、网络互联和软件订阅。高毛利软件收入占比上升，也可能推高集团毛利率。',
 TSLA:'汽车售价、交付量和能源业务影响集团损益。人形机器人的外部销售和内部试用必须分开验证。',
 SERV:'把披露的机器人总数拆到日活设备、单机日均配送单和每单履约成本。若扩张后单位成本不降，车队规模并不能证明盈利改善。',
 MSFT:'云服务收入通常随使用确认。对照履约义务、云增长与机房折旧，判断新建算力从投入到收费要等多久。',
 GOOGL:'分开观察搜索广告、云业务和集团资本开支。算力既服务内部产品又对外出租，不能将全部资本开支只归给云收入。',
 META:'将广告展示量、单价和基础设施折旧分开。推荐改进只有带来收入增量，并覆盖新增推理和折旧成本，才会转为经营收益。',
 AMD:'区分数据中心、客户端和游戏业务，把加速卡渠道备货与客户正式投产分开，核对收入增长能否转成毛利。',
 DELL:'对照 AI 服务器订单和发货量，关注高价值零件转售对毛利率的稀释，以及客户付款和上游采购之间的时间差。',
 SMCI:'比较机架级系统的交付速度、存货占用和客户回款。高价部件拉高收入时，单位机架的集成毛利可能没有同步改善。',
 BABA:'核对云业务外部客户收入和分部利润，分开看电商投入与云基础设施投入，避免用集团利润率衡量模型服务。',
 BIDU:'将广告、智能云与其他业务分开。集团亏损时需要核对减值和投资损益，再评估云业务的持续贡献。',
 TSM:'工艺节点收入结构、产能利用率和海外新厂折旧共同影响毛利率。先核对量产良率与产能爬坡，再判断节点升级的贡献。'
};
export function guide(name:string,symbol:string,r:Financial){
 const {gm,om,growth,fcf,dso}=metrics(r),unit='百万'+currencies[r.currency],nv=special(r);
 const unitree=symbol==='688836.SH'&&r.end==='2026-09-30'&&r.url==='https://static.cninfo.com.cn/finalpage/2026-10-29/1225637442.PDF'&&r.form==='宇树科技 · 三季报';
 const b:Block[]=[],add=(text:string,kind?:Block['kind'],url?:string)=>{b.push({text,kind,url})};
 const span=r.start?r.start+' 至 '+r.end:'截至 '+r.end;
 const fig=(page:string,label:string)=>{b.push({text:label,kind:'photo',url:unitree?'/filings/unitree-'+page.padStart(2,'0')+'.png':'/filings/page-0'+page+'-annotated.png'});add(label,'note')};
 add(name+'　'+r.quarter+' 财报精读','title');
 add(span+'　｜　'+r.form+'　｜　金额单位为'+unit+(r.filed?'　｜　申报于 '+r.filed:''),'note');
 add('收入 '+fmt(r.revenue)+(growth!=null?'，同比'+(growth>=0?'增长 ':'下降 ')+pct(Math.abs(growth)):'')+(om!=null?'，营业利润率 '+pct(om):'')+'。','key');
 add('财报读报指南 · 五步读懂这份报表','head');
 add('先确认报告期与币种，再拆营业利润，接着核对现金流与资产占用，最后查分部表现和管理层指引。关注各项变化来自价格、销量、产品结构还是会计处理。');
 add('01　收入增长从哪里来','head');
 if(unitree){
  fig('1','图 1 | 三季报第 1 页，金额单位为元。先看单季，再看前三季度累计');
  add('① 第三季度收入同比增长 69.93%，② 同季归母净利润却下降 17.37%。再看右边，前三季度归母净利润同比增长 270.54%。两个增速方向相反，关键在比较期间。','key');
  add('公司在第 3 页说明，上年一次性确认了较大金额的股份支付费用。将累计利润增速直接外推到下一季，会把去年基数的影响也算进去。');
 }else if(nv){
  fig('1','图 1 | 公司业绩公告第 1 页，单位十亿美元，首列为本季');
  add('① 精确收入从上年同期 57,006 增至 115,844。数据中心贡献约 107,600，占本季集团收入约 93%。客户扩产节奏一旦变化，会显著影响公司整体表现。','key');
  add('② 营业利润增速超过收入增速。同期毛利率上升，但环比从 75.0% 降至 74.8%，同比和环比给出了不同信号。','lead');
 }else if(r.prior!=null)add('同一披露中，上年可比期间收入为 '+fmt(r.prior)+'，本期变动 '+fmt(r.revenue-r.prior)+'。这一差额包含销量、价格和业务组合的共同影响。');
 if(r.note)add(r.note);
 add(prompts[symbol]||'核对合同、实际交付、客户验收和回款时间。先确认收入对应的业务范围，再比较产品交付量。');
 add('02　利润表如何连接到净利润','head');
 if(unitree){
  fig('9','图 2 | 三季报第 9 页，两列均为前三季度累计，左侧为本年，右侧为上年');
  add('① 营业收入减 ② 营业成本，得到毛利 981.72 百万元。去年同期毛利率约 59.75%，本期约 54.02%。销售扩大了，平均每百元收入留下的毛利却减少了约 5.73 元。','lead');
 }
 if(nv){fig('4','图 2 | 业绩公告第 4 页，左侧两列为单季，右侧两列为九个月累计');add('① 本季收入减去营业成本 29,168，得到 ② 毛利 86,676。','lead')}
 const bridge=[['收入',r.revenue],['毛利',r.gross],['营业利润',r.op],['净利润',r.net]] as const;
 add(bridge.filter(x=>x[1]!=null).map(x=>x[0]+' '+fmt(x[1])).join('　→　'),'key');
 if(gm!=null)add('每 100 单位收入形成 '+fmt(+gm.toFixed(2))+' 单位毛利。'+(r.op!=null?'毛利与营业利润之间相差 '+fmt(r.gross!-r.op)+'，需要回到研发、销售和管理费用逐项核对。':''),gm<0?'risk':undefined);
 if(r.op!=null&&r.priorOp!=null&&r.prior){
  const delta=om!-100*r.priorOp/r.prior;
  const cause=r.op<0?(delta>0?'单位收入的经营亏损收窄，仍需核对费用增速与现金储备。':'尚未达到经营盈亏平衡，重点复核收入增长能否覆盖新增费用。'):delta<0?'每单位收入留下的营业利润减少，应检查定价和投入节奏。':'营业利润率没有下降，下一步要看现金是否同步流入。';
  add('营业利润率较上年可比期间变化 '+delta.toFixed(2)+' 个百分点。'+cause);
 }
 if(r.net!=null&&r.op!=null)add('净利润与营业利润之差为 '+fmt(r.net-r.op)+'。这里可能同时包括利息、投资损益、所得税和归属口径差异，不能把差额全归为一次性收益。');
 if(nv){fig('8','图 3 | 业绩公告第 8 页，GAAP 与调整后利润调节表');add('① GAAP 净利润 65,287，减去税前调整 881，加回税项影响 464，得到 ② 调整后净利润 64,870。自 2027 财年起，公司调整口径已计入股权激励费用，比较时应使用重列数据。','lead')}
 else if(unitree)add('前三季度扣非归母净利润 348.97 百万元，低于归母净利润约 37.72 百万元。查第 2 页起的非经常性损益明细，再看补助与理财收益对利润的影响。','note');
 else add('未从结构化字段确认完整的非 GAAP 调节表。核对股权激励、并购摊销、减值与税项后再使用调整后利润。','note');
 add('03　现金流能否覆盖投入','head');
 if(unitree){
  fig('12','图 3 | 三季报第 12 页，左列为本年前三季度，右列为上年同期');
  add('① 购买商品、接受劳务支付的现金增加约 728.91 百万元，占同期经营现金流入增量约 86%。叠加职工支出等变化，② 经营现金净流入同比减少 54.69%。','risk');
 }
 if(r.ocf!=null){
  add((r.cashStart||r.start||'期初')+' 至 '+r.end+'，经营现金流 '+fmt(r.ocf)+(r.capex!=null?'，扣除购建资产现金支出 '+fmt(r.capex)+' 后，简化自由现金流为 '+fmt(fcf):'，缺少同期间资本支出，暂不计算自由现金流')+'。',r.ocf<0||(fcf??0)<0?'risk':'lead');
  if(r.cashNet!=null)add('同期净利润 '+fmt(r.cashNet)+'，经营现金流与利润相差 '+fmt(r.ocf-r.cashNet)+'。'+(r.sbc!=null?'其中股权激励费用为 '+fmt(r.sbc)+'，属于非现金项目。':'')+'重点比较应收、存货和应付项目的现金影响。');
 }else add('当前摘录缺少同口径的经营现金流，不能由净利润推算。查现金流量表时要区分单季与年初累计，并核对资本开支的现金支付范围。');
 if(nv)add('公司另扣除了累计 147 的设备及无形资产本金支付，披露的九个月自由现金流为 113,672。若只看第三季度，经营现金流 48,253，扣除 4,422 和 54 后为 43,777。两种算法的差异可在业绩公告第 8 页复算。');
 add('04　资金被哪些项目占用','head');
 if(unitree){
  fig('7','图 4 | 三季报第 7 页，① 存货对比 9 月末和上年末余额');
  add('期末存货约为上年末的 2.77 倍。备料、产线在制品和暂未验收的整机都可能增加库存，单看余额无法认定滞销。','risk');
 }
 if(nv)fig('5','图 4 | 业绩公告第 5 页，比较本季末与上个财年末');
 if(r.ar!=null)add((nv?'① ':'')+'期末应收账款 '+fmt(r.ar)+(r.priorAr!=null?'，对照披露的前期余额 '+fmt(r.priorAr):'')+'。'+(dso!=null?'以期末应收除以期间收入、再乘实际天数，约 '+dso.toFixed(1)+' 天。该近似值受季末集中交付影响，不能替代账龄表。':''),'key');
 if(r.inventory!=null)add((nv?'② ':'')+'存货 '+fmt(r.inventory)+(r.priorStock!=null?'，前期对照值 '+fmt(r.priorStock):'')+'。检查备货是否对应确定订单，再核对跌价准备和采购承诺。','risk');
 if(r.cash!=null)add('现金及现金等价物 '+fmt(r.cash)+(r.debt!=null?'，长期债务非流动部分 '+fmt(r.debt):'')+'。现金不含全部短期投资，长期债务也不覆盖全部短期偿付义务。');
 if(r.ar==null&&r.cash==null&&r.inventory==null)add('当前摘录没有足够的期末余额。应核对前五大客户、应收账龄、合同负债与不可取消采购承诺，避免用订单金额替代可用现金。');
 add('05　下一期的关键观察点','head');
 if(nv)add('管理层预计 2027 财年第四季度收入为 130,000，上下浮动 3%，对应 126,100 至 133,900。毛利率预期为 71% 至 72%。该季多一周，且指引未计入中国数据中心计算收入。核对下一期实际值时，应同时检查周数和产品组合。','lead');
 else if(unitree)add('下一期优先看新增存货能否完成交付、应收账款能否收回。如果库存下降而应收同步上升，应继续跟踪收款日，不能仅凭发货判断资金压力已经缓解。','lead');
 else add('暂未核录可比的前瞻指引。下一期先复核同一业务的收入与毛利，再对照回款和新增资本投入。若收入增加但现金流连续走弱，需要重新检查交付质量。');
 add('核心指标速查','head');
 add('毛利率 = 毛利 ÷ 收入。营业利润率 = 营业利润 ÷ 收入。简化自由现金流 = 经营现金流 − 购建资产现金支出。上市集团合并数据不能直接当成单一产品线业绩。');
 add('原始披露　'+r.form+' ↗','note',r.url);
 if(nv)add('业绩公告与调节表　NVIDIA FY2027 Q3 ↗','note','https://nvidianews.nvidia.com/_gallery/download_pdf/6afcc55b3d633299c104d103/');
 if(r.tags&&issuers[symbol])add('数据明细　SEC Companyfacts · '+symbol+' ↗','note','https://data.sec.gov/api/xbrl/companyfacts/CIK'+String(issuers[symbol]).padStart(10,'0')+'.json');
 return b;
}
export const filename=(name:string,r:Financial)=>name.split(' /')[0].replace(/[^A-Za-z0-9一-鿿]+/g,'')+'_'+(r.quarter.match(/Q[1-4]|H[12]/)?.[0]||(r.quarter.includes('前三')?'9M':'FY'))+'_'+r.end.replaceAll('-','');
export async function exportGuide(name:string,symbol:string,r:Financial,type:'docx'|'html'){
 const blocks=guide(name,symbol,r),stem=filename(name,r);
 const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=810;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#0a2930';ctx.fillRect(0,0,1440,810);
 for(let i=0;i<68;i++){ctx.strokeStyle='hsl('+(165-i*.7)+' 60% '+(36+i*.5)+'%)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-30,660-6*i);ctx.bezierCurveTo(650,1000-i*18,810,-350+i*20,1520,180+6*i);ctx.stroke()}
 ctx.fillStyle='#e6be59';ctx.beginPath();ctx.arc(1090,145,52,0,Math.PI*2);ctx.fill();
 const png=()=>Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),x=>x.charCodeAt(0));
 blocks.unshift({kind:'photo',image:png(),text:name+' · 财报导读'});
 const rows=([['收入',r.revenue],['毛利',r.gross],['营业利润',r.op],['净利润',r.net]] as [string,number|undefined][]).filter((v):v is [string,number]=>v[1]!=null);
 if(rows.length>1){
  ctx.fillStyle='#eff6f1';ctx.fillRect(0,0,1440,810);ctx.fillStyle='#124737';ctx.font='bold 47px sans-serif';ctx.fillText('利润表　/　百万'+currencies[r.currency],80,90);
  const lo=Math.min(0,...rows.map(x=>x[1])),hi=Math.max(...rows.map(x=>x[1])),scale=860/(hi-lo);
  rows.forEach(([key,value],i)=>{const y=193+145*i;ctx.fillStyle=value<0?'#b91c1c':'#1B6B3A';ctx.fillRect(260-lo*scale,y-40,value*scale,42);ctx.font='36px sans-serif';ctx.fillText(key,80,y);ctx.fillText(fmt(value),1150,y,270)});
  blocks.splice(blocks.findIndex(x=>x.text.startsWith('02　'))+1,0,{kind:'photo',image:png(),text:'利润表主要项目对比'});
 }
 for(const b of blocks)if(b.kind==='photo'&&b.url){
  const response=await fetch(b.url);if(!response.ok)throw Error('原图暂未加载，请稍后重试');
  b.image=new Uint8Array(await response.arrayBuffer());
  const img=await createImageBitmap(new Blob([b.image.slice()],{type:'image/png'}));b.ratio=img.width/img.height;img.close()
 }
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+stem+'</title><style>body{max-width:760px;margin:24px auto;padding:0 22px;font:17px/1.85 system-ui;color:#152b32;overflow-wrap:anywhere}img{max-width:100%}h2,.lead{color:#1b6b3a}.risk{color:#b91c1c}.key,a{color:#1d4ed8}.key,.lead,.risk{font-weight:650}small{display:block;color:#5a696f;margin-bottom:10px}</style>'+blocks.map(b=>{
  if(b.image)return '<img alt="'+safe(b.text)+'" src="data:image/png;base64,'+base64(b.image)+'">';
  const tag=b.kind==='title'?'h1':b.kind==='head'?'h2':b.kind==='note'?'small':'p';
  return '<'+tag+' class="'+(b.kind||'')+'">'+(b.url?'<a rel="noreferrer" href="'+safe(b.url)+'">'+safe(b.text)+'</a>':safe(b.text))+'</'+tag+'>'
 }).join('')+'</html>';
 const blob=type==='html'?new Blob([html],{type:'text/html;charset=utf-8'}):new Blob([word(blocks).slice()],{type:wordType});
 if(blob.size>=15e6)throw Error('文件超过 15 MB');
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=stem+(type==='html'?'.html':'_WeChat.docx');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}