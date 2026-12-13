// Do not print an RSS cut-off, a menu or an isolated headline as a paragraph.
export function excerpt(raw:string){
 const s=raw.replace(/https?:\/\/\S+/g,'').replace(/(?:\[?(?:…+|\.{3,})\]?|Read (?:the )?more|阅读全文|查看详情)\s*$/i,'').replace(/\s+/g,' ').trim();
 const ends=[...s.matchAll(/[。！？](?:[”」】])?|[.!?](?:["’”])?(?=\s|$)/g)].filter(m=>!/(?:\b(?:Mr|Dr|Prof|U\.S|Inc|e\.g|i\.e)|\b[A-Z])\.$/.test(s.slice(0,m.index!+1))&&m.index!<640);
 const end=ends.at(-1);
 return end?s.slice(0,end.index!+end[0].length):/[\u3400-\u9fff]/.test(s)&&s.length<520&&!/(?:…|\.{3}|\b(?:the|a|and|of))[\] ]*$/i.test(raw)&&!/[，、；：]$/.test(s)?s:'';
}