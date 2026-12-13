export function loginPage(message='',returnTo='/',sessionDays=7){
 const escape=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>登录 · 知域 ATLAS</title><style>
 *{box-sizing:border-box}body{margin:0;background:#f5f6f7;color:#192426;font:16px/1.6 system-ui,'PingFang SC',sans-serif;min-height:100dvh;display:grid;place-items:center;padding:18px}
 main{width:min(100%,438px);padding:clamp(24px,7vw,48px);background:white;border-radius:28px;box-shadow:0 8px 48px #1822350a;text-align:center}
 svg{width:54px}h1{font-size:27px;letter-spacing:.02em;margin:14px 0 5px}p{font-size:14px;color:#636972;margin:0}
 form{text-align:left;margin:34px 0 22px}input,button{width:100%;font:inherit;padding:12px 16px;border-radius:13px;border:1px solid #ccd1d4}
 button{background:#087563;border:0;color:white;margin-top:16px;cursor:pointer;border-radius:40px}button:hover{background:#075e50}
 label{display:block;margin:0 0 8px;font-size:14px;font-weight:550}.error{color:#a13a27;margin:12px 0}input:focus-visible,button:focus-visible{outline:3px solid #74c8ba;outline-offset:3px}
 </style></head><body><main><svg aria-hidden="true" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#102e30"/><path d="M6 30 17 9h6L12 30Z" fill="#8fedd0"/><path d="m21.5 19.1 3-5.7L33 30h-6Z" fill="#f6f9f8"/><circle cx="19" cy="27" r="2.5" fill="#8fedd0"/></svg>
 <h1>知域 ATLAS</h1><p>智算中心 · 具身智能 · 机器学习</p><form method="post" action="/auth/login"><input type="hidden" name="returnTo" value="${escape(returnTo)}"><label for="password">访问密码</label><input id="password" name="password" type="password" autocomplete="current-password" required minlength="12" maxlength="256">${message?'<p class="error" role="alert">'+escape(message)+'</p>':''}<button type="submit">登录</button></form><p>登录有效期 ${sessionDays} 天</p></main></body></html>`;
}
