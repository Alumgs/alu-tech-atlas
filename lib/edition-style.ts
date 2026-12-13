// Physical units match the publication grid. Screen reflow never affects print pagination.
export const printStyle=`
@page{size:600pt 800pt;margin:0}
:root{--ink:#17252b;--paper:#f7f5ef;--red:#b52625;--gold:#d8b13d;--teal:#176575;--soft:#627076;--hair:#cfd2cd}
*{box-sizing:border-box}
body{background:#dcdedc;margin:0;color:var(--ink);font:11.5pt/1.8 "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3,h4,p,blockquote{margin:0}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
aside{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:center;gap:15px;font:14px system-ui;background:#17252bf5;color:white;padding:12px}
aside a.word{color:#f0ce69;font-weight:650}aside button{cursor:pointer;font:inherit;color:white;background:transparent;border:1px solid #718083;border-radius:32px;padding:8px 16px}
aside button:last-child{background:var(--paper);color:var(--ink)}
main{width:600pt;margin:24px auto}
.paper{position:relative;width:600pt;height:800pt;padding:26pt 35pt 20pt;background:var(--paper);margin:0 auto 20px;box-shadow:0 6px 25px #21302c17;break-after:page;scroll-margin-top:74px;overflow-wrap:anywhere}
.paper:last-child{break-after:auto}
header,.folio{display:flex;align-items:baseline;font:8.8pt/1.5 system-ui;color:var(--soft);letter-spacing:.04em}
header{height:25pt;border-bottom:.75pt solid var(--ink);gap:10pt}
header a{font-size:11pt;color:var(--ink);font-weight:750}
header span,.folio span{margin-left:auto}
.folio{position:absolute;top:760pt;left:35pt;right:35pt;padding-top:7pt;border-top:.6pt solid var(--hair);font-size:8pt}
.folio b{color:var(--red);font-size:10pt}
.page-body{height:671pt;margin-top:22pt;position:relative}
.cover{background:var(--ink);color:var(--paper);padding-top:36pt}
.mast{font:700 29pt/1.4 'Noto Serif CJK SC','Songti SC',serif;letter-spacing:.06em;display:flex;gap:15pt;align-items:baseline;border-bottom:1pt solid var(--gold);padding-bottom:13pt}
.mast span{font:10pt system-ui;letter-spacing:.04em}
.gold{margin-top:10pt;color:#e6d69c;font:10pt system-ui;letter-spacing:.06em}
.art{position:absolute;right:18pt;top:150pt;width:285pt}
.signature{width:97pt}
.cover .signature{position:absolute;top:468pt;left:36pt}
.cover h1{position:absolute;top:187pt;left:35pt;width:258pt;white-space:pre-line;font-size:40pt;line-height:1.32;letter-spacing:-.04em;text-wrap:balance}
.cover h1.small{font-size:35pt}
.guides{position:absolute;left:35pt;right:35pt;bottom:39pt}
.guides a{display:flex;align-items:center;padding:10pt 0;border-top:.6pt solid #59686a;gap:15pt;font-size:12pt;line-height:1.55}
.guides a span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.guides b{color:var(--gold);font:12pt Georgia,serif}
.kicker{color:var(--red);letter-spacing:.06em;font-weight:700;font-size:9pt;line-height:1.5}
.kicker::before{content:'';display:block;width:23pt;height:3pt;background:var(--red);margin-bottom:6pt}
h2{margin:12pt 0;font-size:28pt;font-weight:700;letter-spacing:-.025em;line-height:1.32;text-wrap:pretty}
.contents .page-body{display:flex;flex-direction:column}
.intro,.closing{font-family:"Noto Serif CJK SC","Songti SC",serif;font-size:12pt;line-height:1.85}
.contents nav{border-top:1pt solid var(--ink);margin-top:23pt}
.contents nav a{display:grid;grid-template-columns:91pt 1fr 20pt;align-items:baseline;gap:10pt;border-bottom:.6pt solid var(--hair);padding:10pt 0;line-height:1.45}
nav em{color:var(--soft);font:9.5pt/1.5 system-ui}
nav b{font-weight:600;font-size:11pt;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
nav strong{font:700 14pt Georgia,serif;color:var(--red);text-align:right}
.contents footer{margin-top:auto;padding-top:12pt;border:0}
.pair .page-body{display:grid;grid-template-rows:minmax(0,1fr);grid-template-columns:250pt 250pt;gap:30pt;align-items:stretch}
.pair .page-body::before{content:'';position:absolute;top:0;bottom:0;left:50%;border-left:.6pt solid var(--hair)}
article{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:stretch}
article>*{flex:none}
article h2.medium{font-size:22pt}article h2.long{font-size:18pt}
.pair h2{font-size:22pt}.pair h2.medium{font-size:18pt}.pair h2.long{font-size:15pt}
.credit,.original,footer,caption{font:8.5pt/1.6 system-ui;color:var(--soft);text-align:left}
.original{margin-top:5pt}
.copy{font-size:11pt;line-height:1.72;margin-top:15pt}
.copy p+p,.closing p+p{margin-top:9pt}
.copy h4{margin:15pt 0 4pt;color:var(--teal);font-size:9pt;letter-spacing:.06em}
blockquote{font-size:11pt;line-height:1.62;font-weight:650;color:var(--teal);margin-top:16pt;padding:0 0 0 11pt;border-left:2.5pt solid var(--gold)}
footer{margin-top:18pt;padding-top:8pt;border-top:.6pt solid var(--hair)}
footer a,td a{color:var(--teal)}
.feature article{height:100%}
.feature .copy{font-size:12.8pt;line-height:1.96;margin-top:23pt}
.feature .copy p:first-child{font-size:14pt;line-height:1.9;font-family:'Noto Serif CJK SC','Songti SC',serif}
.feature blockquote{font-size:13pt;margin:24pt 0 15pt}
.feature footer{margin-top:auto}
.stack article+article{border-top:.75pt solid var(--ink);padding-top:18pt;margin-top:18pt}
.stack .intro{margin-bottom:12pt}.stack h2{font-size:18pt;margin:7pt 0}
.stack .copy{margin-top:9pt;font-size:11pt;line-height:1.62}
.stack .copy h4,.stack blockquote,.stack footer{margin-top:9pt}
.numbers table{margin:24pt 0;width:100%;border-collapse:collapse;font-size:10pt;font-variant-numeric:tabular-nums}
th,td{text-align:right;padding:7pt 0;border-bottom:.65pt solid var(--hair)}
th:first-child,td:first-child{text-align:left;width:51%}
caption{margin-bottom:7pt}
.facts>div{display:grid;grid-template-columns:174pt 1fr;gap:10pt;align-items:center;border-top:.6pt solid var(--hair);padding:18pt 0}
.facts b{font-size:23pt;color:var(--teal);line-height:1.3}
.facts strong{display:block}
.closing{margin-top:22pt;font-size:13pt;line-height:1.88}
.end .signature{margin:20pt 0 0 auto}
.tight .copy,.tight .copy p:first-child{font:10.25pt/1.59 "Noto Sans CJK SC","PingFang SC",sans-serif}
.tight .copy,.tight h2,.tight blockquote,.tight footer,.tight nav{margin-top:8pt}
.tight nav a{padding:6pt 0}
.tight .closing{font-size:11.5pt}
.dense article h2{font-size:17pt;margin-bottom:6pt}
.dense .copy h4,.dense blockquote,.dense footer{margin-top:6pt}
.dense .intro{font-size:10pt}
.dense nav a{padding:4pt 0}
.dense nav b{-webkit-line-clamp:1}
.flow,.flow .page-body,.flow article{height:auto}
.flow .folio{position:static;margin-top:12pt}
@media print{
 body,main{background:white;margin:0;padding:0}
 aside{display:none}
 .paper{margin:0;box-shadow:none}
}
@media screen and (max-width:820px){
 main:not(.measure){width:100%;margin:0}
 aside{font-size:12px;gap:9px}aside button{padding:7px 8px}aside span{display:none}
 main:not(.measure) .paper{width:100%;height:auto;padding:22px;margin-bottom:8px}
 main:not(.measure) .cover{min-height:128vw;padding:6vw}
 main:not(.measure) .mast{font-size:5.6vw;gap:2vw}
 main:not(.measure) .mast span,main:not(.measure) .gold{font-size:2.4vw}
 main:not(.measure) .art{width:48vw;top:26vw;right:1vw}
 main:not(.measure) .cover h1{font-size:6.4vw;top:29vw;left:6vw;width:43vw}
 main:not(.measure) .cover .signature{width:15vw;left:6vw;top:75vw}
 main:not(.measure) .guides{left:6vw;right:6vw;bottom:5vw}
 main:not(.measure) .guides a{font-size:3vw;padding:2vw 0}
 main:not(.measure) .guides a span{-webkit-line-clamp:1}
 main:not(.measure) .page-body,main:not(.measure) article{height:auto;display:block}
 main:not(.measure) article+article{border-top:1px solid var(--hair);padding-top:24px;margin-top:24px}
 main:not(.measure) .page-body::before{display:none}
 main:not(.measure) .folio{position:static;margin-top:24px}
 main:not(.measure) .copy,main:not(.measure) .copy p:first-child,main:not(.measure) .closing,main:not(.measure) .intro{font-size:16px;line-height:1.8}
 main:not(.measure) h2{font-size:25px}
 main:not(.measure) .contents nav a{grid-template-columns:1fr 25px;gap:5px}
 main:not(.measure) nav em{grid-column:1/-1}
 main:not(.measure) .facts>div{display:block}
}
`;
