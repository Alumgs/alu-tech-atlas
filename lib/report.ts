import {base64,editionWord,wordType} from './publication.ts';
import {signature,coverArt} from './cover-art.ts';
import {publicUrl} from './url-safety.ts';
import {type Article,type Edition} from './edition.ts';
import {printStyle} from './edition-style.ts';
export {buildReport,weeklyEdition} from './edition.ts';

const esc=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const seq=(n:number)=>String(n).padStart(2,'0');
const link=(url:string,name:string)=>publicUrl(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`:esc(name);
const paragraphs=(s:string)=>s.split(/\n+/).filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('');
const size=(a:Article)=>[a.facts,a.analysis,a.limits,a.watch,a.original||''].join('').length;
function story(a:Article,i:number){
 const titleSize=a.title.length>36?'long':a.title.length>22?'medium':'';
 return `<article id="story-${i}"><div class="kicker">${seq(i+1)}　${esc(a.section)}</div>
 <h2 class="${titleSize}">${esc(a.title)}</h2>
 <div class="credit">${esc(a.date)}　/　${esc(a.basis)}　/　${esc(a.refs[0]?.name)}</div>
 ${a.original?'<small class="original">'+esc(a.original)+'</small>':''}
 <div class="copy">${paragraphs(a.facts)}
 ${a.analysis?'<h4>'+esc(a.heading||'知域观察')+'</h4>'+paragraphs(a.analysis):''}
 ${a.limits?paragraphs(a.limits):''}</div>
 ${a.watch?'<blockquote>'+esc(a.watch)+'</blockquote>':''}
 <footer>${a.refs.map(r=>link(r.url,r.name)+' '+esc(r.date)).join('　')}</footer></article>`;
}
type Sheet={label:string;content:string;layout:string};
function sections(issue:Edition){
 const sheets:Sheet[]=[],list=issue.articles;
 const add=(label:string,content:string,layout:string)=>sheets.push({label,content,layout});
 const long=list.findIndex(a=>!a.analysis||size(a)<240);
 const feature=(long<0?list.length:long)%2===1&&size(list[0])>255&&!!list[0].analysis;
 let start=0;
 if(feature){
   add('封面专题',story(list[0],0),'feature');start++;
 }
 for(let i=start;i<list.length;){
   const a=list[i],b=list[i+1],short=!a.analysis||size(a)<245||b&&(!b.analysis||size(b)<245);
   const slots=b?2:1;
   const style=short?'stack':!b?'feature':'pair';
   const line=list.slice(i,i+slots).map((n,idx)=>story(n,i+idx)).join('');
   add(a.heading?'技术导读':a.analysis?'重点精读':'本期短讯',line,style);
   i+=slots;
 }
 if(issue.data?.rows.length){
  const d=issue.data;
  add('数据解读',`<div class="kicker">本期数据</div><h2>${esc(d.title)}</h2><div class="facts">${d.rows.map(([k,v,n])=>`<div><b>${esc(v)}</b><p><strong>${esc(k)}</strong>${esc(n)}</p></div>`).join('')}</div><blockquote>${esc(d.note)}</blockquote>`,'numbers');
 }
 const models=issue.indicators?.models.filter(m=>m.input!=null||m.output!=null).slice(0,7);
 if(models?.length){
  const price=(v:number|null)=>v===null?'—':String(v);
  add('服务报价',`<div class="kicker">模型服务　/　目录快照</div><h2>同样的调用量，费用如何变化？</h2><p>固定输入与输出的长度，分别按两列单价计费。长文阅读通常要先处理大量输入，生成长报告时则要单独估算输出成本。单看输入价会低估后者。</p>
  <table><caption>美元 / 百万 token　·　上下文单位为 token</caption><thead><tr><th>模型</th><th>上下文</th><th>输入</th><th>输出</th></tr></thead>
  <tbody>${models.map(m=>`<tr><td>${link(m.url,m.name)}</td><td>${esc(m.context.toLocaleString('en-US'))}</td><td>${esc(price(m.input))}</td><td>${esc(price(m.output))}</td></tr>`).join('')}</tbody></table>
  <blockquote>估算单次费用时，分别将输入和输出的 token 数乘以对应单价，相加后除以一百万。重试和人工复核还会增加实际交付成本。</blockquote>
  <footer>来源　OpenRouter 模型目录　·　${esc(issue.indicators?.checkedAt)}<br>按目录顺序节选，未提供的价格标为“—”。未计缓存折扣、税费与路由差异。报价为采集时快照，与新闻时间范围分开。</footer>`,'numbers');
 }
 if(issue.outlook){
   add('本期观察',`<div class="kicker">知域观察　/　编后记</div><h2>${esc(issue.headline)}</h2><div class="closing">${paragraphs(issue.outlook)}</div><div class="signature">${signature}</div>`,'end');
 }
 return sheets;
}
export function createReport(issue:Edition){
 const {articles,headline,period,title,note}=issue;
 if(!articles.length)throw Error('当前没有可供排版的正文。');
 const sheets=sections(issue);
 const name='世界观察_'+title+'_'+issue.editionDate;
 const download='data:'+wordType+';base64,'+base64(editionWord(issue));
 const folio=(s:Sheet,n:number)=>`<section class="paper ${s.layout}" id="p${n}" data-label="${esc(s.label)}">
 <header><a href="#p2">世界观察</a>　${esc(title)}<span>${esc(s.label)}</span></header>
 <div class="page-body">${s.content}</div>
 <div class="folio"><a href="#p2">知域　/　ATLAS</a><span>${esc(period)}　　 <b>${seq(n)}</b></span></div></section>`;
 const contents:Sheet={label:'本期目录',layout:'contents',content:`
 <div class="kicker">本期目录</div><h2>这一期，读什么？</h2>
 ${issue.intro?'<p class="intro">'+esc(issue.intro)+'</p>':''}
 <nav>${articles.map((a,i)=>`<a href="#story-${i}"><em>${esc(a.section.split(' · ')[0])}</em><b>${esc(a.title)}</b><strong></strong></a>`).join('')}
 ${sheets.map((p,i)=>['numbers','end'].includes(p.layout)?`<a href="#p${i+3}"><em>专题</em><b>${esc(p.label)}</b><strong></strong></a>`:'').join('')}</nav>
 <footer>非官方中文摘要与分析　｜　底本为知域所收录的公开资料及周报，各篇附出处。<br>${esc(note)}</footer>`};
 const cover=`<section class="paper cover" id="p1"><div class="mast">世界观察<span>知域 ATLAS　/　${esc(title)}</span></div>
 <div class="gold">${esc(period)}</div><div class="art">${coverArt(issue.scope)}</div>
 <h1 class="${headline.length>16?'small':''}">${esc(headline)}</h1><div class="signature">${signature}</div>
 <div class="guides">${articles.slice(0,3).map((a,i)=>`<a href="#story-${i}"><b>${seq(i+1)}</b><span>${esc(a.title)}</span></a>`).join('')}</div></section>`;
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>${esc(name)}</title><style>${printStyle}</style></head><body>
 <aside><a href="#p2">目录</a><span>${esc(title)}</span><a class="word" download="${esc(name)}_WeChat.docx" href="${download}">公众号 DOCX</a><button id="save">离线版</button><button id="pdf">打印 / 保存 PDF</button></aside>
 <main>${cover}${[contents,...sheets].map((s,i)=>folio(s,i+2)).join('')}</main>
 <script>
 const main=document.querySelector('main');
 const all=(sel,root=document)=>[...root.querySelectorAll(sel)];
 const pages=()=>all('.paper');
 const over=node=>node.scrollHeight>node.clientHeight+1||node.scrollWidth>node.clientWidth+1;
 function overflow(page){return over(page.querySelector('.page-body'))||all('article',page).some(over)}
 function paginate(){
  main.classList.add('measure');
  // Reuse real, measured text heights. Short items flow in reading order across the full width.
  const stack=all('.paper.stack');
  if(stack.length){
    const entries=stack.flatMap(p=>all('article',p));
    const template=stack[0];const marker=document.createComment('briefs');
    template.before(marker);stack.forEach(p=>p.remove());
    const create=()=>{const next=template.cloneNode(true);next.querySelector('.page-body').replaceChildren();marker.before(next);return next};
    let current=create();
    for(const item of entries){
      current.querySelector('.page-body').append(item);
      if(overflow(current)&&all('article',current).length>1){
        current.classList.add('tight');
        if(overflow(current)){
          item.remove();current.classList.remove('tight');
          if(overflow(current))current.classList.add('tight');
          current=create();current.querySelector('.page-body').append(item);
        }
      }
    }
    const stacks=all('.paper.stack'),prev=stacks.at(-2);
    if(prev&&current.querySelectorAll('article').length===1&&prev.querySelectorAll('article').length>=3){
      const item=all('article',prev).at(-1);
      current.querySelector('.page-body').prepend(item);
      if(overflow(current))prev.querySelector('.page-body').append(item);
    }
  }
  const contents=document.querySelector('.contents');
  // For a short bulletin, the cover already serves as navigation.
  const briefs=pages().slice(2);
  if(briefs.length<=2&&briefs.every(p=>p.classList.contains('stack'))){
    const first=briefs[0],last=briefs.at(-1),intro=contents.querySelector('.intro'),note=contents.querySelector('footer');
    if(intro)first.querySelector('.page-body').prepend(intro);
    last.querySelector('.page-body').append(note);
    const tighten=briefs.filter(p=>!p.classList.contains('tight')&&overflow(p));
    tighten.forEach(p=>p.classList.add('tight'));
    if(!briefs.some(overflow)){
      contents.remove();
      all('header a,.folio a,aside a:first-child').forEach(a=>a.href='#p1');
      document.querySelector('aside a').textContent='封面';
    }else{
      tighten.forEach(p=>p.classList.remove('tight'));
      contents.querySelector('.page-body').append(note);
      if(intro)contents.querySelector('nav').before(intro);
    }
  }
  for(const page of pages().slice(1)){
   if(!overflow(page))continue;
   const articles=all('article',page);
   if(articles.length===2&&page.classList.contains("pair")){
     page.classList.add("tight");if(!overflow(page))continue;
     const next=page.cloneNode(true);
     next.querySelector('.page-body').replaceChildren(articles[1]);
     page.after(next);page.className=next.className='paper feature';
   }
  }
  for(const [i,p] of pages().entries()){
   if(!i)continue;
   p.id='p'+(i+1);p.querySelector('.folio b').textContent=String(i+1).padStart(2,'0');
   if(overflow(p))p.classList.add('tight');
   if(overflow(p))p.classList.add('dense');
   if(overflow(p))p.classList.add('flow');
  }
  const extras=pages().filter(p=>p.matches('.numbers,.end'));
  let idx=0;
  for(const a of all('.contents nav a')){
    const dest=a.hash.startsWith('#story')?document.querySelector(a.hash).closest('.paper'):extras[idx++];
    if(!dest)continue;a.href='#'+dest.id;a.querySelector('strong').textContent=dest.id.slice(1).padStart(2,'0');
  }
  if(!contents.isConnected){
   const height=Math.max(...briefs.map(p=>{
     const body=p.querySelector('.page-body');
     return (body.lastElementChild.getBoundingClientRect().bottom-body.getBoundingClientRect().top)*.75;
   }));
   if(height<600){
    const pt=Math.max(475,Math.ceil(height+155)),style=document.createElement('style');
    style.textContent='@page{size:600pt '+pt+'pt}@media print,screen and (min-width:821px){.paper{height:'+pt+'pt}.folio{top:'+(pt-40)+'pt}.paper .page-body{height:'+(pt-125)+'pt}.cover h1,.cover h1.small{font-size:27pt;top:127pt;width:290pt}.cover .art{width:172pt;top:114pt;right:46pt}.cover .signature{top:254pt;width:65pt}.guides{bottom:20pt}.guides a{padding:6pt 0}.guides a span{-webkit-line-clamp:1}}';
    document.head.append(style)
   }
  }
  main.classList.remove('measure');
  document.documentElement.dataset.ready='yes';
 }
 document.getElementById('pdf').onclick=()=>window.print();
 document.getElementById('save').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([original],{type:'text/html;charset=utf-8'}));
  a.download=document.title+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 };
 const original='<!doctype html>'+document.documentElement.outerHTML;
 document.fonts.ready.then(paginate);
 </script></body></html>`;
}
export function openEdition(issue:Edition,tab:Window|null){
 const url=URL.createObjectURL(new Blob([createReport(issue)],{type:'text/html;charset=utf-8'}));
 if(tab&&!tab.closed)tab.location.replace(url);
 const deep=issue.articles.filter(n=>n.analysis&&!n.heading).length;
 const notes=issue.articles.filter(n=>n.heading).length;
 const brief=issue.articles.length-deep-notes;
 return {url,filename:'世界观察_'+issue.title+'_'+issue.editionDate+'.html',note:[issue.title,deep?deep+' 篇精读':'',notes?notes+' 篇技术导读':'',brief?brief+' 篇原文短讯':'',!deep?'未取得足够的分析材料，已保留来源摘要。':''].filter(Boolean).join(' · ')};
}
