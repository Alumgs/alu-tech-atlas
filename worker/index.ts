import {disclosures,saveDisclosures} from './disclosures';
import {pulse} from './pulse';
import {calendarApi,scheduledCalendar,importBlsSnapshot,importVerifiedNotices} from './calendar/index';
import handler from 'vinext/server/fetch-handler';
import {translateText} from './translate';
import {configured,verifyPassword,hashPassword,issueSession,validSession,getCookie,sessionCookie,sessionSeconds,sameOrigin,safeReturn,type AuthEnv} from './auth';
import {loginPage} from './login';
import {defaultSiteSettings,sanitizeSiteSettings} from '../lib/site-settings';
import {editorialEnrich,type EditorialEnv} from './editorial';
import {boundedJson,RequestError} from '../lib/http-safety';
import {weeklyReportsApi} from './weekly-reports';
interface Env extends AuthEnv {
 CALENDAR_DB?:WorkerBindings['CALENDAR_DB'];
 LOGIN_LIMITER:{limit(options:{key:string}):Promise<{success:boolean}>};
 FEED_LIMITER:{limit(options:{key:string}):Promise<{success:boolean}>};
 EDITORIAL_LIMITER:{limit(options:{key:string}):Promise<{success:boolean}>};
 ASSETS:Fetcher;
 ATLAS_SETTINGS?:KVNamespace;
 AI?:EditorialEnv['AI'];
 ATLAS_RELEASE?:string;
}
function protect(response:Response){
 const headers=new Headers(response.headers);
 headers.set('Cache-Control','private, no-store');headers.set('X-Content-Type-Options','nosniff');
 headers.set('Referrer-Policy','strict-origin-when-cross-origin');headers.set('X-Frame-Options','DENY');
 headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self'; worker-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'");
 headers.set('Strict-Transport-Security','max-age=31536000; includeSubDomains');
 headers.set('Cross-Origin-Resource-Policy','same-origin');
 headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
 headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

const randomSecret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
async function effectiveAuthEnv(env:Env):Promise<AuthEnv>{
 if(!env.ATLAS_SETTINGS)return env;
 try{
  const state=await env.ATLAS_SETTINGS.get('auth-state-v1');
  if(state){
   const value=JSON.parse(state) as {passwordHash?:string;sessionSecret?:string};
   const resolved={ATLAS_PASSWORD_HASH:value.passwordHash,ATLAS_SESSION_SECRET:value.sessionSecret};
   return configured(resolved)?resolved:{ATLAS_PASSWORD_HASH:'',ATLAS_SESSION_SECRET:''};
  }
  const [passwordHash,sessionSecret]=await Promise.all([env.ATLAS_SETTINGS.get('auth-password-hash'),env.ATLAS_SETTINGS.get('auth-session-secret')]);
  return {...env,ATLAS_PASSWORD_HASH:passwordHash||env.ATLAS_PASSWORD_HASH,ATLAS_SESSION_SECRET:sessionSecret||env.ATLAS_SESSION_SECRET};
 }catch{
  // Do not silently fall back to old credentials when cloud settings storage is unhealthy.
  return {...env,ATLAS_PASSWORD_HASH:'',ATLAS_SESSION_SECRET:''};
 }
}
const readBody=boundedJson;
const json=(value:unknown,status=200,headers:HeadersInit={})=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store',...Object.fromEntries(new Headers(headers))}});
async function readSiteSettings(kv?:KVNamespace){
 const raw=await kv?.get('public-settings');
 if(raw){try{return sanitizeSiteSettings(JSON.parse(raw));}catch{}}
 return defaultSiteSettings;
}
async function adminApi(request:Request,env:Env,authEnv:AuthEnv){
 const path=new URL(request.url).pathname,kv=env.ATLAS_SETTINGS;
 if(!kv)return json({error:'设置存储尚未配置，请检查 Cloudflare KV 绑定。'},503);
 if(request.method==='GET'&&path==='/api/admin/settings'){
  try{
   const settings=await readSiteSettings(kv);
   return json({settings,sessionDays:settings.sessionDays,storage:'cloudflare-kv'});
  }catch{return json({error:'读取云端设置失败，请稍后重试。'},503);}
 }
 if(request.method!=='POST')return json({error:'请求方法不支持。'},405,{Allow:'GET, POST'});
 if(!sameOrigin(request))return json({error:'请求来源不符。'},403);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 const challenge=await env.LOGIN_LIMITER.limit({key:'atlas-admin-verify:'+ip});
 if(!challenge.success)return json({error:'管理操作过于频繁，请一分钟后重试。'},429,{'Retry-After':'60'});
 let body:Record<string,unknown>;
 try{body=await readBody(request,path==='/api/admin/disclosures'?100000:20000);}catch(e){return json({error:e instanceof Error?e.message:'请求格式无效。'},e instanceof RequestError?e.status:400);}
 const current=typeof body.currentPassword==='string'?body.currentPassword:'';
 if(!await verifyPassword(current,authEnv.ATLAS_PASSWORD_HASH||''))return json({error:'请验证当前访问密码后再进行管理操作。'},403);
 if(path==='/api/admin/disclosures'){
  try{
   const count=await saveDisclosures(kv,body.records);
   return count?json({ok:true,count}):json({error:'没有合规的披露记录'},400);
  }catch{return json({error:'披露缓存写入失败'},503)}
 }
 if(path==='/api/admin/settings'){
  try{
   const requested=body.settings&&typeof body.settings==='object'?body.settings:{};
   const sessionDays='sessionDays' in requested?requested.sessionDays:(await readSiteSettings(kv)).sessionDays;
   const settings=sanitizeSiteSettings({...requested,sessionDays});
   await kv.put('public-settings',JSON.stringify(settings));
   return json({ok:true,settings,sessionDays:settings.sessionDays});
  }
  catch{return json({error:'保存设置失败，请检查 KV 存储权限或稍后重试。'},503);}
 }
 if(path==='/api/admin/password'){
  const next=typeof body.newPassword==='string'?body.newPassword:'';
  if(next.length<12||next.length>256)return json({error:'新密码必须为 12–256 个字符。'},400);
  try{
   await kv.put('auth-state-v1',JSON.stringify({passwordHash:await hashPassword(next),sessionSecret:randomSecret()}));
   return json({ok:true,reauthenticate:true},200,{'Set-Cookie':sessionCookie('',0)});
  }catch{return json({error:'密码保存失败，请稍后重试。'},503);}
 }
 if(path==='/api/admin/logout-all'){
  try{
   await kv.put('auth-state-v1',JSON.stringify({passwordHash:authEnv.ATLAS_PASSWORD_HASH,sessionSecret:randomSecret()}));
   return json({ok:true},200,{'Set-Cookie':sessionCookie('',0)});
  }catch{return json({error:'会话撤销失败，请稍后重试。'},503);}
 }
 return json({error:'未知管理接口。'},404);
}

const html=(message='',target='/',status=200,days=defaultSiteSettings.sessionDays)=>new Response(loginPage(message,target,days),{status,headers:{'Content-Type':'text/html; charset=utf-8'}});
async function boundedForm(request:Request){
 if(!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))throw Error('type');
 const reader=request.body?.getReader();if(!reader)throw Error('body');let bytes=0;let text='';const decoder=new TextDecoder();
 while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4096){await reader.cancel();throw Error('size');}text+=decoder.decode(value,{stream:true});}
 text+=decoder.decode();return new URLSearchParams(text);
}
export default {
 async scheduled(_controller:ScheduledController,env:Env,ctx:ExecutionContext){ctx.waitUntil(scheduledCalendar(env));},
 async fetch(request:Request,env:Env,ctx:ExecutionContext){
  const url=new URL(request.url),path=url.pathname;
  let result:Response;
  if(!['GET','HEAD'].includes(request.method)&&!sameOrigin(request))return protect(json({error:'请求来源不符。'},403));
  if(path==='/api/health'&&!['GET','HEAD'].includes(request.method))return protect(json({error:'仅支持 GET 或 HEAD。'},405,{Allow:'GET, HEAD'}));
  const authEnv=await effectiveAuthEnv(env);
  const sessionDays=path==='/api/health'||path==='/auth/login'
   ?(await readSiteSettings(env.ATLAS_SETTINGS).catch(()=>defaultSiteSettings)).sessionDays
   :defaultSiteSettings.sessionDays;
  if(path==='/api/health')return protect(Response.json({ok:true,service:'alu-tech-atlas',version:'4.8.2',release:env.ATLAS_RELEASE||'',platform:'cloudflare-workers',authConfigured:configured(authEnv),settingsStorage:Boolean(env.ATLAS_SETTINGS),calendarStorage:Boolean(env.CALENDAR_DB),sessionDays}));
  if(!configured(authEnv))return protect(new Response('网站正在完成访问配置，请稍后再试。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}));
  if(path==='/auth/login'){
   if(request.method==='GET')result=html('',safeReturn(url.searchParams.get('returnTo')),200,sessionDays);
   else if(request.method==='POST'){
    if(!sameOrigin(request))return protect(new Response('请求来源不符',{status:403}));
    const limited=await env.LOGIN_LIMITER.limit({key:'atlas-login:'+ (request.headers.get('CF-Connecting-IP')||'unknown')});
    if(!limited.success)return protect(new Response('尝试过于频繁，请稍后重试。',{status:429,headers:{'Retry-After':'60'}}));
    try{
     const form=await boundedForm(request),password=form.get('password')||'',target=safeReturn(form.get('returnTo'));
     if(!await verifyPassword(password,authEnv.ATLAS_PASSWORD_HASH!))result=html('密码不正确，请重试。',target,401,sessionDays);
     else result=new Response(null,{status:303,headers:{Location:target,'Set-Cookie':sessionCookie(await issueSession(authEnv,Date.now(),sessionDays),sessionSeconds(sessionDays))}});
    }catch{result=html('登录请求无效，请重新输入。','/',400,sessionDays);}
   }else result=new Response('Method not allowed',{status:405,headers:{Allow:'GET, POST'}});
  }else if(path==='/auth/logout'){
   if(request.method!=='POST')result=new Response('Method not allowed',{status:405});
   else if(!sameOrigin(request))result=new Response('请求来源不符',{status:403});
   else result=new Response(null,{status:303,headers:{Location:'/auth/login','Set-Cookie':sessionCookie('',0)}});
  }else if(!await validSession(getCookie(request),authEnv)){
   result=path.startsWith('/api/')?Response.json({error:'请先登录',login:'/auth/login'},{status:401}):new Response(null,{status:302,headers:{Location:'/auth/login?returnTo='+encodeURIComponent(safeReturn(path+url.search))}});
  }else{
   if(path.startsWith('/api/admin/')){
    const limited=await env.FEED_LIMITER.limit({key:'atlas-admin:'+getCookie(request).slice(0,48)});
    result=limited.success?await adminApi(request,env,authEnv):json({error:'请求频率过高，请稍后重试。'},429,{'Retry-After':'60'});
   }else if(path==='/api/calendar/import'){
    const allowed=await env.LOGIN_LIMITER.limit({key:'calendar-admin-import:'+getCookie(request).slice(0,48)});
    if(request.method!=='POST')result=json({error:'仅支持 POST。'},405);
    else if(!allowed.success)result=json({error:'操作过于频繁。'},429);
    else if(!env.CALENDAR_DB)result=json({error:'日历存储未配置。'},503);
    else {
     try{
      const body=await boundedJson(request,1000000);
      if(typeof body.currentPassword!=='string'||!await verifyPassword(body.currentPassword,authEnv.ATLAS_PASSWORD_HASH||''))result=json({error:'需要验证当前管理员密码。'},403);
      else if(body.source==='verified-notices')result=json(await importVerifiedNotices(env.CALENDAR_DB));
      else if(body.source!=='bls'||typeof body.raw!=='string')result=json({error:'仅支持官方 BLS 快照或已核验公告。'},400);
      else result=json(await importBlsSnapshot(env.CALENDAR_DB,body.raw));
     }catch(e){result=json({error:e instanceof RequestError?e.message:'快照同步失败。'},e instanceof RequestError?e.status:503);}
    }
   }else if(path==='/api/calendar'||path==='/api/calendar/refresh'||path==='/api/calendar/check'){
    const limited=await env.FEED_LIMITER.limit({key:'atlas-calendar:'+getCookie(request).slice(0,48)});
    result=limited.success?await calendarApi(request,env):json({error:'日历请求过于频繁，请稍后重试。'},429);
   }else if(path==='/api/translate'){
    if(request.method!=='POST')result=json({error:'Only POST supported'},405,{Allow:'POST'});
    else if(!await env.FEED_LIMITER.limit({key:'atlas-translation:'+getCookie(request).slice(0,48)}).then(r=>r.success))result=json({error:'Too many requests'},429);
    else {
     let enabled=true;
     try{const raw=await env.ATLAS_SETTINGS?.get('public-settings');if(raw)enabled=sanitizeSiteSettings(JSON.parse(raw)).enableAutoTranslation;}catch{enabled=false;}
     result=enabled?await translateText(request,env):json({error:'AI translation is disabled in settings'},503);
    }
   }else if(path==='/api/editorial/enrich'){
    if(request.method!=='POST')result=json({error:'仅支持 POST。'},405,{Allow:'POST'});
    else if(!sameOrigin(request))result=json({error:'请求来源不符。'},403);
    else {const limited=await env.EDITORIAL_LIMITER.limit({key:'atlas-editorial:'+getCookie(request).slice(0,48)});if(!limited.success)result=json({error:'原文提取每分钟最多 3 次，请稍后再导出。'},429,{'Retry-After':'60'});else{
     let preferences=defaultSiteSettings;
     try{const raw=await env.ATLAS_SETTINGS?.get('public-settings');if(raw)preferences=sanitizeSiteSettings(JSON.parse(raw));}
     catch{return protect(json({error:'读取精选设置失败，请稍后重试。'},503));}
     result=await editorialEnrich(request,{AI:env.AI,allowReaderFallback:preferences.allowReaderFallback,enableAIEnrichment:preferences.enableAIEnrichment});
    }}
   }else if(path.startsWith('/_next/static/')||path==='/favicon.svg'||path==='/labs/aidc-v2.txt'||path.startsWith('/filings/')){
    result=await env.ASSETS.fetch(request);
   }else if(path.startsWith('/api/')&&!await env.FEED_LIMITER.limit({key:'atlas-feed:'+getCookie(request).slice(0,48)}).then(r=>r.success)){
    result=Response.json({error:'请求频率过高，请稍后重试'},{status:429,headers:{'Retry-After':'60'}});
   }else if(path==='/api/disclosures'){
    result=await disclosures(request,env.ATLAS_SETTINGS);
   }else if(path==='/api/pulse'){
    result=await pulse(request);
   }else if(path==='/api/weekly-reports'){
    result=await weeklyReportsApi(request,env.CALENDAR_DB);
   }else{
    result=await handler.fetch(request,env,ctx);
   }
  }
  return protect(result);
 }
};
