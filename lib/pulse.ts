export type PulseRow={title:string;url:string;detail:string;metric?:string;input?:number;output?:number};
export const feeds={hot:'api/v1/agent/hot',models:'leaderboard.md',daily:'api/v1/agent/daily',weekly:'api/v1/agent/weekly'};
export type Channel=keyof typeof feeds;
export type Pulse={stamp:string;rows:PulseRow[];url:string;label:string};
export function readPulse(key:Channel,raw:string):Pulse{
 const rows:PulseRow[]=[],safe=(s:string)=>/^https:\/\/aihot\.news\/(?:leaderboard|items)\/[\w-]+$/.test(s);
 const lines=raw.split(/\r?\n/);
 let url='https://aihot.news/',stamp='',label='';
 if(key==='models'){
  stamp=raw.match(/更新：(.+)/)?.[1]||'';label=raw.match(/评测：(.+)/)?.[1]||'第三方评测综合分';url+='leaderboard';
  for(const line of lines){
   const [,rank,name,provider,score,date,price]=line.split('|').map(s=>s.trim());
   if(!/^\d+$/.test(rank)||!name||!Number.isFinite(Number(score))||!price)continue;
   const m=name.match(/\[(.+?)\]\(([^)]+)\)/),p=price.match(/\$([\d.]+)\s*\/\s*\$([\d.]+)/);
   if(m&&safe(m[2]))rows.push({title:m[1],url:m[2],detail:[provider,date,price].join(' · '),metric:score,...(p?{input:+p[1],output:+p[2]}:{})});
  }
 }else{
  const issue=raw.match(/https:\/\/aihot\.news\/(?:daily|weekly)\/[\dW-]+/)?.[0];
  url=issue||url;stamp=issue?.split('/').at(-1)||'';label=raw.match(/^头条：(.+)$/m)?.[1]||'按 AIHOT 原榜顺序';
  let group='';
  lines.forEach((line,i)=>{
   if(line.startsWith('【'))group=line.replace(/[【】]/g,'');
   const m=line.match(/^(?:第\s*\d+\s*名：|\d+\.\s*)\[(.+?)\]\(([^)]+)\)(.*)$/);
   if(!m||!safe(m[2]))return;
   const detail=key==='hot'?(lines[i+1]||'').trim().replace('信源：',''):(group+m[3]);
   let title=m[1];if(/^https?:/.test(title))title=(lines[i+1]||'').replace(/https?:\/\/\S+/g,'').trim().slice(0,95);
   if(title)rows.push({title,url:m[2],detail});
  })
 }
 return {rows:rows.slice(0,50),stamp,url,label};
}
