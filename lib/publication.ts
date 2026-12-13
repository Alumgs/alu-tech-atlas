import {makeZip} from './wechat-docx.ts';
import {publicUrl} from './url-safety.ts';
import type {Edition} from './edition.ts';
export type Block={text:string;kind?:'title'|'head'|'note'|'lead'|'key'|'risk'|'photo';url?:string;image?:Uint8Array;ratio?:number};
export const wordType='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const safe=(x:string)=>x.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export function base64(data:Uint8Array){
 let raw='';for(let i=0;i<data.length;i+=12000)raw+=String.fromCharCode(...data.subarray(i,i+12000));return btoa(raw);
}
export function word(blocks:Block[]){
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',ns='http://schemas.openxmlformats.org';
 const files:Record<string,string|Uint8Array>={},rels:string[]=[];
 const relationships=(s:string)=>'<Relationships xmlns="'+ns+'/package/2006/relationships">'+s+'</Relationships>';
 const spacing=blocks.some(b=>b.image)||blocks.filter(b=>b.kind==='head').length<=7?'w:after="90" w:line="313"':'w:after="100" w:line="325"';
 const body=blocks.filter(b=>b.text||b.image).map(({text,kind,url,image,ratio},i)=>{
  const id='rId'+(i+1);
  if(image){
   const target='media/chart'+i+'.png';files['word/'+target]=image;rels.push('<Relationship Id="'+id+'" Type="'+rel+'/image" Target="'+target+'"/>');
   const w=5669280,h=Math.round(w/(ratio||16/9));
   return '<w:p><w:pPr><w:keepNext/></w:pPr><w:r><w:drawing><wp:inline><wp:extent cx="'+w+'" cy="'+h+'"/><wp:docPr id="'+(i+1)+'" name="'+safe(text)+'"/><a:graphic><a:graphicData uri="'+ns+'/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="chart"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+w+'" cy="'+h+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }
  const heading=kind==='head'||kind==='title',src=!!url&&!!publicUrl(url);
  if(src)rels.push('<Relationship Id="'+id+'" Type="'+rel+'/hyperlink" Target="'+safe(url!)+'" TargetMode="External"/>');
  const color=src?'176575':kind==='note'?'596C72':kind==='head'||kind==='lead'?'1B6B3A':kind==='key'?'1D4ED8':kind==='risk'?'B91C1C':'17252B';
  const size=kind==='title'?41:kind==='head'?30:kind==='note'?21:24;
  const run='<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Noto Sans CJK SC"/>'+(kind&&kind!=='note'?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/>'+(src?'<w:u w:val="single"/>':'')+'</w:rPr><w:t xml:space="preserve">'+safe(text)+'</w:t></w:r>';
  return '<w:p><w:pPr>'+(heading?'<w:keepNext/>':'')+'<w:widowControl/><w:spacing w:before="'+(heading?220:0)+'" '+spacing+' w:lineRule="auto"/>'+(heading?'<w:outlineLvl w:val="'+(kind==='title'?0:1)+'"/>':'')+'</w:pPr>'+(src?'<w:hyperlink r:id="'+id+'">'+run+'</w:hyperlink>':run)+'</w:p>'
 }).join('');
 files['word/document.xml']='<w:document xmlns:w="'+ns+'/wordprocessingml/2006/main" xmlns:r="'+rel+'" xmlns:wp="'+ns+'/drawingml/2006/wordprocessingDrawing" xmlns:a="'+ns+'/drawingml/2006/main" xmlns:pic="'+ns+'/drawingml/2006/picture"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:bottom="1000" w:left="1380" w:right="1380" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>';
 files['[Content_Types].xml']='<Types xmlns="'+ns+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
 files['_rels/.rels']=relationships('<Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="word/document.xml"/>');
 files['word/_rels/document.xml.rels']=relationships(rels.join(''));
 return makeZip(files);
}
export function editionWord(issue:Edition){
 const b:Block[]=[{text:'世界观察　/　'+issue.title+'　'+issue.period,kind:'note'},{text:issue.headline.replace(/\n/g,''),kind:'title'},{text:issue.intro,kind:'lead'}];
 issue.articles.forEach((a,i)=>{
  b.push({text:String(i+1).padStart(2,'0')+'　'+a.title,kind:'head'},{text:a.section+'　｜　'+a.date+'　'+a.basis,kind:'note'},{text:a.facts});
  if(a.heading)b.push({text:a.heading,kind:'key'});
  b.push({text:a.analysis},{text:a.limits},{text:a.watch,kind:'lead'});
  for(const r of a.refs)b.push({text:'来源　'+r.name+'　'+r.date,kind:'note',url:r.url});
 });
 if(issue.data){b.push({text:issue.data.title,kind:'head'});for(const [k,v,n] of issue.data.rows)b.push({text:k+'　'+v,kind:'key'},{text:n});b.push({text:issue.data.note,kind:'note'})}
 const models=issue.indicators?.models.filter(m=>m.input!=null||m.output!=null).slice(0,7);
 if(models?.length){b.push({text:'模型目录快照 · 每百万 token 美元单价',kind:'head'});for(const m of models)b.push({text:m.name+'　输入 '+(m.input??'—')+'　输出 '+(m.output??'—')+'　上下文 '+m.context,url:m.url});b.push({text:'OpenRouter · '+issue.indicators?.checkedAt,kind:'note'})}
 if(issue.outlook)b.push({text:'本期观察',kind:'head'},...issue.outlook.split('\n').map(text=>({text})));
 b.push({text:['知域 ATLAS　｜　Alu',issue.note].filter(Boolean).join('　·　'),kind:'note'});
 return word(b)
}