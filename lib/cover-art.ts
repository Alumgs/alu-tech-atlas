// Original vector plates. Identical artwork in the web jacket and in print.
export const signature=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 142 74" role="img" aria-label="Alu">
<g fill="none" stroke="#D8B13D" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
<path d="M7 49C-6 66 13 73 34 48C51 28 65 7 71 9C76 12 47 61 64 57Q69 56 83 41C112 8 96-2 86 15C77 29 66 67 85 54Q93 47 99 37Q86 62 100 54Q106 49 113 36Q96 67 130 44"/>
<path d="M7 48Q25 36 77 42M25 70Q68 56 130 62" stroke-width="1.2"/>
<path d="M69 12Q51 50 57 55M93 10Q78 29 77 48M98 39L93 49M111 39L106 49" stroke-width="3.4"/></g></svg>`;
export function coverArt(scope:'aidc'|'ml'|'robot'|'all'|'world'){
 const paths=Array.from({length:31},(_,i)=>{
   const t=i/30, color=i%8===0?'#e5be51':i%4===0?'#f3f3de':'#5eb6b8';
   if(scope==='aidc')return `<path d="M${30+i*6} ${128+i*2.9}l122 -60 81 40v211l-122 60 -81 -40z M${30+i*6} ${128+i*2.9}l81 40 122 -60 M${111+i*6} ${168+i*2.9}v211" stroke="${color}" fill="#17252b" stroke-width="1.45"/>`;
   if(scope==='robot')return `<rect x="${100-37*Math.sin(6*t)}" y="${100+106*t}" width="217" height="178" rx="54" stroke="${color}" stroke-width="1.5" transform="rotate(${t*86-42},210,240)"/>`;
   if(scope==='ml')return `<path d="M15 ${220+120*t}Q100 ${-122+822*t} 204 235T409 ${150+134*t}" stroke="${color}" stroke-width="1.6"/>`;
   return `<ellipse cx="210" cy="240" rx="${14+163*t}" ry="181" stroke="${color}" stroke-width="1.25" transform="rotate(${t*151-75},210,240)"/>`;
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 490" fill="none"><g>${paths}</g><circle cx="332" cy="98" r="17" fill="#D8B13D"/><circle cx="59" cy="368" r="8" fill="#b52625"/></svg>`;
}
