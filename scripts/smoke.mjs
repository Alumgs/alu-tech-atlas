const base=process.env.ATLAS_BASE_URL;
if(!base)throw Error('ATLAS_BASE_URL is required');
const origin=new URL(base).origin;
const request=(path,init={})=>fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(30000),...init});
const must=(condition,message)=>{if(!condition)throw Error(message);};
let info;
for(let attempt=1;attempt<=6;attempt++){
 const health=await request('/api/health?smoke='+Date.now());
 const contentType=health.headers.get('content-type')||'';
 if(health.status===200&&contentType.includes('application/json')){info=await health.json();break;}
 if(attempt===6)throw Error('health endpoint invalid: status='+health.status+', content-type='+contentType+', location='+String(health.headers.get('location')));
 await new Promise(r=>setTimeout(r,1500));
}
must(info?.ok&&info?.authConfigured&&info?.version==='4.8.2'&&info?.settingsStorage,'health, auth or KV settings configuration failed');
for(const path of ['/','/calendar','/settings','/case-study','/read/a04','/aidc.jpg']){
 const r=await request(path);
 must(r.status===302&&r.headers.get('location')?.startsWith('/auth/login'),'anonymous path is not protected: '+path);
}
for(const path of ['/api/calendar','/api/calendar/import','/api/updates?source=0','/api/indicators','/api/admin/settings','/api/translate','/api/weekly-reports?topic=world']){
 must((await request(path)).status===401,'anonymous API not protected: '+path);
}
const csrf=await request('/auth/login',{method:'POST',headers:{Origin:'https://invalid.example','Content-Type':'application/x-www-form-urlencoded'},body:'password=invalid'});
must(csrf.status===403,'cross-origin login accepted');
const loginPage=await request('/auth/login');
must(loginPage.ok&&(loginPage.headers.get('content-type')||'').includes('text/html'),'login page failed');
must((await loginPage.text()).includes('知域 ATLAS'),'login page content missing');
if(process.env.ATLAS_ACCESS_PASSWORD){
 const login=await request('/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({password:process.env.ATLAS_ACCESS_PASSWORD})});
 if(login.status===401){
  console.warn('Skipping authenticated page checks because the GitHub Actions password no longer matches the site-managed password.');
 }else{
  must(login.status===303,'password login endpoint failed: status='+login.status+' location='+String(login.headers.get('location')));
  const cookieLines=typeof login.headers.getSetCookie==='function'?login.headers.getSetCookie():[login.headers.get('set-cookie')||''];
  const loginCookie=cookieLines.find(v=>v.trim().startsWith('__Host-atlas_session='));
  must(loginCookie,'session cookie missing');
  must(loginCookie.includes('Max-Age='+info.sessionDays*86400),'session cookie does not match the saved login duration');
  const cookie=loginCookie.split(';')[0];
  for(const [topic,view,title] of [['aidc','research','智算中心（AIDC）行业周报'],['robot','research','机器人行业周报'],['ml','research','AI 行业周报'],['world','world','环球周报']]){
   const headers={Cookie:cookie};
   const page=await request('/?domain='+(topic==='world'?'aidc':topic)+'&view='+view,{headers});
   must(page.ok&&(await page.text()).includes(title),'weekly report section missing: '+topic);
   const report=await request('/api/weekly-reports?topic='+topic,{headers});
   must(report.ok&&Object.hasOwn(await report.json(),'report'),'weekly report API unavailable: '+topic);
  }
  for(const [path,marker] of [['/','知域'],['/case-study','1 MW'],['/read/a04','液冷'],['/?view=world','世界热点']]){
   const r=await request(path,{headers:{Cookie:cookie}});
   must(r.ok,'authenticated route failed: '+path+' status='+r.status+' location='+String(r.headers.get('location')));
   must((await r.text()).includes(marker),'route content missing: '+path);
  }
  const legacySettings=await request('/settings',{headers:{Cookie:cookie}});
  must([302,303,307,308].includes(legacySettings.status)&&legacySettings.headers.get('location')?.includes('settings=1'),'settings must open in the portal');
  const settingsPortal=await request('/?domain=aidc&view=world&settings=1',{headers:{Cookie:cookie}});
  const settingsHtml=await settingsPortal.text();must(settingsPortal.ok&&settingsHtml.includes('settings-nav-link')&&settingsHtml.includes('source-picker-trigger'),'settings and multi-source entry points missing');
  const admin=await request('/api/admin/settings',{headers:{Cookie:cookie}});
  const settings=await admin.json();
  must(admin.ok&&settings.settings&&[7,30,365].includes(settings.sessionDays)&&settings.sessionDays===settings.settings.sessionDays&&settings.storage==='cloudflare-kv'&&typeof settings.settings.enableAutoTranslation==='boolean','admin settings API contract failed');
  const noReauth=await request('/api/admin/settings',{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({settings:settings.settings})});
  must(noReauth.status===403,'settings mutation accepted without current-password confirmation');
  const home=await request('/',{headers:{Cookie:cookie}});
  const homeHtml=await home.text();
  const cssPath=homeHtml.match(/href=["']([^"']+\.css)["']/)?.[1];
  must(cssPath&&/^\/_next\/static\/css\//.test(cssPath),'stylesheet link missing from home HTML');
  const css=await request(cssPath,{headers:{Cookie:cookie}});
  must(css.ok&&css.headers.get('content-type')?.includes('text/css'),'stylesheet asset failed: '+css.status+' '+(css.headers.get('content-type')||''));
  const cssText=await css.text();
  must(cssText.includes('tailwindcss')||cssText.includes('--tw-'),'stylesheet content missing');
  const asset=await request('/aidc.jpg',{headers:{Cookie:cookie}});
  must(asset.ok&&asset.headers.get('content-type')?.includes('image'),'image asset failed');
  const invalid=await request('/api/updates?source=99999',{headers:{Cookie:cookie}});
  must(invalid.status===400,'source validation failed');
  const feed=await request('/api/updates?source=0',{headers:{Cookie:cookie}});
  const data=await feed.json();
  must(feed.ok&&Array.isArray(data.items)&&data.statuses?.length===1,'news endpoint contract failed');
  console.log('Feed collection status:',JSON.stringify(data.statuses.map(({name,ok,count})=>({name,ok,count}))));
  // Domestic source contract and coverage, exercised from the deployed Worker network.
  const domestic=await Promise.all([50,52,54,55].map(async index=>{
   const r=await request('/api/updates?source='+index,{headers:{Cookie:cookie}}),d=await r.json();
   must(r.ok&&Array.isArray(d.items)&&d.statuses?.length===1,'domestic source contract failed: '+index);
   must(d.items.every(n=>n.region==='cn'),'domestic source missing China region: '+index);
   return {index,...d.statuses[0]};
  }));
  console.log('Domestic collection status:',JSON.stringify(domestic.map(({index,name,ok,count,error})=>({index,name,ok,count,error}))));
  must(domestic.some(s=>s.ok&&s.count>0),'no direct domestic sources available from deployed Worker');
  const international=await Promise.all([42,43,44,62,63].map(async index=>{
   const r=await request('/api/updates?source='+index,{headers:{Cookie:cookie}}),d=await r.json();
   must(r.ok&&Array.isArray(d.items)&&d.statuses?.length===1,'international feed contract failed: '+index);
   return {index,...d.statuses[0],ipo:d.items.filter(n=>/IPO|S-1|public offering/i.test(n.title)).map(n=>({title:n.title,date:n.date,url:n.url}))};
  }));
  console.log('International collection status:',JSON.stringify(international.map(({index,name,ok,count,error,ipo})=>({index,name,ok,count,error,ipo}))));
  must(international.some(s=>s.index>=42&&s.index<=44&&s.ok&&s.count>0),'BBC unavailable from deployed Worker');
  must(international.some(s=>s.index>=62&&s.ok&&s.count>0),'official company newsroom unavailable from deployed Worker');
  // Distinguish deployed endpoint contracts from upstream availability.
  const expanded=await Promise.all([67,74,75,76,77].map(async index=>{
   const r=await request('/api/updates?source='+index,{headers:{Cookie:cookie}}),d=await r.json();
   must(r.ok&&Array.isArray(d.items)&&d.statuses?.length===1,'expanded feed contract failed: '+index);
   const {name,ok,count,fallback,error}=d.statuses[0];
   return {index,name,ok,count,fallback,error};
  }));
  console.log('Atlas reference feeds',JSON.stringify(expanded));
  for(const endpoint of ['/api/pulse?view=hot','/api/pulse?view=models','/api/disclosures?symbol=NVDA']){
   const r=await request(endpoint,{headers:{Cookie:cookie}}),d=await r.json();
   must(r.ok||r.status===503,'unexpected provider response: '+endpoint);
   console.log('Atlas reference API',endpoint,r.status,d.via||'upstream',d.rows?.length||d.data?.end||d.notice?.date||'unavailable');
  }
  const simulator=await request('/labs/aidc-v2.txt',{headers:{Cookie:cookie}});
  must(simulator.ok&&(await simulator.text()).includes('function forecast('),'AIDC V2 lab asset missing');
  const importNoConfirmation=await request('/api/calendar/import',{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({source:'bls',raw:'BEGIN:VCALENDAR'})});
  must(importNoConfirmation.status===403,'calendar snapshot import accepted without administrator password');
  const calendarPage=await request('/calendar',{headers:{Cookie:cookie}});
  must([302,303,307,308].includes(calendarPage.status)&&calendarPage.headers.get('location')?.includes('view=calendar'),'legacy calendar must redirect into the portal');
  const calendarPortal=await request('/?domain=aidc&view=calendar',{headers:{Cookie:cookie}});
  const calendarHtml=await calendarPortal.text();
  must(calendarPortal.ok&&calendarHtml.includes('gc-titlebar')&&!calendarHtml.includes('class="gc-hero"'),'compact calendar first render failed');
  for(const sources of [['cfnai','ecb-m3','tokyo-cpi'],['conference-board-confidence','dol-claims','eia-petroleum'],['fed-events','nyse','census'],['dell','adi','li-auto'],['nbs','bls','bea'],['fed','ecb','elections'],['nvidia','microsoft','eurostat'],['boe','boj','meta'],['amazon','amd'],['jd','netease','baidu'],['pdd','alibaba','tencent'],['apec','gov-policy','lpr'],['nato-pa']]){
   const r=await request('/api/calendar/refresh',{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({sources,force:true}),signal:AbortSignal.timeout(90000)});
   const d=await r.json();must(r.ok&&Array.isArray(d.results),'calendar refresh contract failed');console.log('Calendar source status:',JSON.stringify(d.results));
  }
  const calendar=await request('/api/calendar',{headers:{Cookie:cookie}}),agenda=await calendar.json();
  must(calendar.ok&&agenda.storage==='cloudflare-d1'&&Array.isArray(agenda.events)&&agenda.events.length>0,'persistent calendar empty or invalid');
  const promotedSources=['cfnai','ecb-m3','tokyo-cpi','conference-board-confidence','dol-claims','eia-petroleum'];
  must(promotedSources.every(id=>agenda.sources.some(source=>source.id===id)),'new automatic sources missing from catalog');
  must(['cq-asean','ndrc-fuel'].every(id=>agenda.referenceSources.some(source=>source.id===id)),'manual sources missing from catalog');
  console.log('New calendar source checks:',JSON.stringify(agenda.sources.filter(source=>promotedSources.includes(source.id)).map(source=>({id:source.id,...source.state}))));
  const windowDays=(Date.parse(agenda.to)-Date.parse(agenda.from))/86400000;
  must(windowDays===6,'calendar forward range must be seven inclusive days');
  must(Array.isArray(agenda.coverage)&&agenda.coverage.length===7,'daily coverage missing');
  must(agenda.events.every((e,i,all)=>all.findIndex(x=>x.country===e.country&&x.day===e.day&&x.startAt===e.startAt&&x.title===e.title)===i),'duplicate calendar cards remain');
  console.log('Calendar daily coverage:',JSON.stringify(agenda.coverage));
  const nextWeek=await request('/api/calendar?period=next-week',{headers:{Cookie:cookie}}),preview=await nextWeek.json();
  must(nextWeek.ok&&preview.coverage.length===7&&new Date(preview.from+'T00:00:00Z').getUTCDay()===1,'calendar next-week range must start Monday and contain seven days');
  if(preview.from==='2026-11-23'){
   must(preview.coverage.every(day=>day.total>0),'weekly agenda has an uncovered date');
   for(const marker of ['PMI','主动 ETF','小米','美团','氢氧化锂','高交会','西班牙','OPEC+','芝加哥联储全国活动指数','东盟周','消费者信心指数','初请失业金','原油库存周报','M3 与信贷数据','国内成品油调价窗口','东京都区部 CPI']){
    must(preview.events.some(event=>event.title.includes(marker)),'verified weekly event missing: '+marker);
   }
   console.log('Next-week verified:',JSON.stringify({from:preview.from,to:preview.to,count:preview.events.length,china:preview.events.filter(event=>event.region==='中国').length,notices:preview.events.filter(event=>event.verifiedOn).length,daily:preview.coverage.map(day=>day.total),addedFeeds:preview.sources.filter(source=>['fed-events','nyse','census','dell','adi','li-auto'].includes(source.id)).map(source=>({id:source.id,ok:source.state?.ok,entries:preview.events.filter(event=>event.sourceId===source.id).length}))}));
  }
  const archive=await request('/api/calendar?month=2026-11',{headers:{Cookie:cookie}}),history=await archive.json();
  must(archive.ok&&history.archiveStart==='2026-11-01'&&Array.isArray(history.events),'calendar archive contract failed');
  const resultRows=history.events.flatMap(event=>[event,...(event.relatedEvents||[])]).filter(event=>event.status==='published'&&event.resultUrl);
  for(const marker of ['active-etf-first-listing','china-asean-week-2026','zoom-fy2027-q3-call','pmi-flash-2026-11-us']){
   must(resultRows.some(event=>event.key===marker&&event.resultUrl!==event.url),'verified archive result link missing: '+marker);
  }
  console.log('Calendar result links verified:',JSON.stringify({results:resultRows.length,records:resultRows.map(({key,resultUrl})=>({key,resultUrl})).slice(0,30)}));
  const record=await request('/api/calendar?id='+agenda.events[0].id,{headers:{Cookie:cookie}}),recordData=await record.json();
  must(record.ok&&recordData.versions?.length>0,'calendar revision history missing');
  must(agenda.sources.filter(s=>s.region==='中国').length>=8,'China source registry incomplete');
  must([...agenda.events,...history.events].some(e=>e.region==='中国'&&e.sourceId!=='nbs'),'Chinese non-NBS events missing');
  console.log('Calendar China events:',JSON.stringify(agenda.events.filter(e=>e.region==='中国').map(({sourceId,title,day,endDay})=>({sourceId,title,day,endDay}))));
  console.log('Calendar verified:',JSON.stringify({raw:agenda.rawCount,merged:agenda.mergedCount,events:agenda.events.length,archiveEvents:history.events.length,from:agenda.from,to:agenda.to}));
  const logout=await request('/auth/logout',{method:'POST',headers:{Origin:origin,Cookie:cookie}});
  must(logout.status===303&&logout.headers.get('set-cookie')?.includes('Max-Age=0'),'logout failed');
 }
}
console.log('Atlas smoke tests passed: health, KV binding, login entry, protected routes, configured sessions and admin settings checks when credential is current.');
