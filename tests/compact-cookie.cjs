const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),assert=require('node:assert/strict');
const dir='deliverables/compact-cookie/';fs.mkdirSync(dir,{recursive:true});
const mode=process.env.REVIEW_URL?'live':process.env.OFFLINE_PATH?'offline':'local';
const base=process.env.REVIEW_URL||pathToFileURL(process.env.OFFLINE_PATH||'public/index.html').href;
const source=fs.readFileSync('public/index.html','utf8').replaceAll('\r\n','\n');
const legal=fs.readFileSync('cookie-review/Bangbo-Cookie-Policy.html','utf8').trim();
const copy=JSON.parse(fs.readFileSync('cookie-review/reference-cookie-copy.json','utf8'));
const sizes=[[1440,900],[966,740],[681,800],[680,800],[390,844],[320,640]];
const records=[],errors=[];
async function test(b,width,height,lang){
 const mobile=width<=680,ctx=await b.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:mode==='offline',reducedMotion:'reduce'});
 const p=await ctx.newPage();p.setDefaultTimeout(12000);p.setDefaultNavigationTimeout(90000);
 const report=(...a)=>errors.push([width,lang,...a]);
 p.on('pageerror',e=>report(e.message));p.on('console',m=>{if(m.type()==='error')report(m.text().slice(0,150))});
 p.on('response',r=>{if(r.status()>=400)report(r.status(),r.url())});p.on('request',r=>{if(/^http/.test(r.url())&&(!process.env.REVIEW_URL||!r.url().startsWith(new URL(base).origin)))report('external',r.url())});
 const P=p.locator('#cookie-preferences'),T=P.locator('.cookie-toggle'),C=P.locator('#analytics-choice'),D=P.locator('#cookie-details'),L=P.locator('.cookie-policy-link'),R=p.locator('dialog.cookie-reader');
 const click=async l=>mobile?l.tap():l.click(),state=()=>p.evaluate(()=>localStorage.getItem('bangbo-preview-cookies'));
 const paint=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))});
 async function check(open,checked,l=lang){
  await p.mouse.move(2,2);await P.waitFor();assert.equal(await P.getAttribute('aria-modal'),'false');
  assert.equal(await T.getAttribute('aria-controls'),'cookie-details');
  assert.equal(await T.getAttribute('aria-expanded'),String(open));assert.equal(await D.isVisible(),open);
  assert.equal(await C.isChecked(),checked);assert(await C.isVisible());assert(await L.isVisible());
  const c=copy[l].cookie;
  assert.equal(await T.textContent(),c.title);assert.equal(await P.locator('label').textContent(),c.analytics);
  assert.equal(await P.locator(':scope > p').textContent(),c.intro.replace('{policy}',await L.textContent()));
  for(const s of [c.essential,c.essentialText,c.always,c.analyticsText,c.note])assert((await D.textContent()).includes(s));
  assert.deepEqual(await P.locator('.cookie-actions button').allTextContents(),[c.reject,c.save]);
  const info=await P.evaluate(async e=>{
   await Promise.all([...e.querySelectorAll(".cookie-actions button")].flatMap(el=>el.getAnimations().map(a=>a.finished.catch(()=>{}))));
   const r=e.getBoundingClientRect(),s=getComputedStyle(e),t=e.querySelector('.cookie-toggle');
   const buttons=[...e.querySelectorAll('.cookie-actions button')].map(el=>{const b=el.getBoundingClientRect(),cs=getComputedStyle(el);return [b.width,b.height,cs.backgroundColor,cs.color,cs.fontSize,cs.fontWeight]});
   const bad=[...e.querySelectorAll('button,input,.cookie-policy-link,.cookie-option,p,label')].filter(el=>{if(!el.offsetWidth)return false;const b=el.getBoundingClientRect();return b.left<r.left-1||b.right>r.right+1||b.bottom>r.bottom+1||b.top<r.top-1||el.scrollWidth>el.clientWidth+3}).map(el=>el.className||el.tagName);
   return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:innerHeight-r.bottom,position:s.position,background:s.backgroundColor,border:s.borderColor,arrow:getComputedStyle(t,'::after').transform,overflow:e.scrollWidth-e.clientWidth,pageOverflow:document.documentElement.scrollWidth-innerWidth,locked:!!document.body.style.overflow||!!document.querySelector('.dialog-backdrop')||document.querySelector('main').inert,bad,buttons};
  });
  assert.equal(info.position,'fixed');assert.equal(info.background,'rgb(255, 255, 255)');assert.equal(info.locked,false);assert.deepEqual(info.bad,[],JSON.stringify(info));assert.equal(info.overflow,0);
  // Existing non-home header at 681px, measured on c2cd797 with preferences closed.
  const previousOverflow=p.viewportSize().width===681&&p.url().endsWith('#/about')?({en:2,id:83}[l]||0):0;
  assert(info.pageOverflow<=previousOverflow,JSON.stringify(info));
  assert.deepEqual(info.buttons[0],info.buttons[1]);assert(info.y>=0&&info.x>=0&&info.x+info.w<=p.viewportSize().width+.1);
  if(p.viewportSize().width<=680)assert.equal(info.bottom,0);else assert(info.x===16&&[10,14].includes(info.bottom));
  return info;
 }
 try{
 const target=base+(base.includes('?')?'&':'?')+'lang='+lang+'#/home';
 assert.deepEqual(await ctx.cookies(),[]);
 const resp=await p.goto(target,{waitUntil:'domcontentloaded'});assert.equal(resp.status(),200);assert.equal(p.url(),target);
 if(mode==='live')assert((await resp.text()).replaceAll('\r\n','\n')===source,'live version differs');
 await T.waitFor();await paint();const initial=await check(!mobile,false);assert.equal(await state(),null);
 if(lang==='zh'){
  await p.waitForFunction(()=>[...document.images].filter(e=>e.offsetWidth>0&&e.closest('#site-header,#hello:not(.loop-clone),#site-footer')).every(e=>e.complete&&e.naturalWidth>0),null,{timeout:45000});
  await p.waitForTimeout(250);await p.screenshot({path:dir+mode+'-'+width+'-default.png'});
 }
 const r=await T.boundingBox();await T.click({position:{x:r.width-4,y:r.height/2}});
 const other=await check(mobile,false);assert.notEqual(initial.arrow,other.arrow);
 if(lang==='zh'&&[1440,390].includes(width))await p.screenshot({path:dir+mode+'-'+width+'-toggled.png'});
 await T.press('Space');await check(!mobile,false);await T.press('Enter');await check(mobile,false);
 if(mobile)await click(T);
 await click(C);await check(false,true);
 if(mobile)await click(T);
 const next=lang==='en'?'id':'en';
 await p.selectOption('#language',next);await paint();await check(mobile,true,next);
 await p.selectOption('#language',lang);await paint();await check(mobile,true);
 await p.setViewportSize({width:mobile?681:680,height:800});await paint();await check(mobile,true);
 await p.setViewportSize({width,height});await paint();await check(mobile,true);
 await click(L);await R.waitFor();assert.equal(await R.locator('article section').count(),11);assert.equal(await R.locator('table').count(),5);
 assert(await R.locator('article').evaluate((el,html)=>{let t=document.createElement('template');t.innerHTML=html;return t.content.firstElementChild.isEqualNode(el)},legal));
 await p.keyboard.press('Escape');await R.waitFor({state:'detached'});await check(mobile,true);assert.equal(await state(),null);
 await click(p.locator('[data-slide="1"]'));assert.equal(await p.locator('.home-stage').getAttribute('data-screen'),'1');
 if(mobile){await click(p.locator('#menu-toggle'));await click(p.locator('#mobile-nav a[href="#/about"]'))}
 else await click(p.locator('.desktop-nav a[href="#/about"]'));
 await p.locator('.about-grid').waitFor();await paint();const about=await check(mobile,true);
 await p.mouse.move(width-26,135);await p.mouse.wheel(0,390);await p.waitForFunction(()=>scrollY>10);await check(mobile,true);
 await click(P.locator('.close-button'));await P.waitFor({state:'detached'});assert.equal(await state(),null);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),about.pageOverflow);
 const footer=p.locator('#site-footer [data-action=cookies]');
 const reopen=async()=>{await click(footer);await P.waitFor()};
 await reopen();await check(!mobile,false);await p.keyboard.press('Escape');await P.waitFor({state:'detached'});assert.equal(await state(),null);
 await reopen();await click(C);await click(P.locator('[data-action=cookie-save]'));
 const saved=await state();assert.equal(JSON.parse(saved).analytics,true);assert(Number.isFinite(Date.parse(JSON.parse(saved).updatedAt)));
 await p.reload({waitUntil:'domcontentloaded'});await paint();assert.equal(await P.count(),0);assert.equal(await state(),saved);
 await reopen();await check(!mobile,true);await click(P.locator('[data-action=cookie-reject]'));assert.equal(JSON.parse(await state()).analytics,false);
 const rejected=await state();await p.reload({waitUntil:'domcontentloaded'});await paint();assert.equal(await P.count(),0);assert.equal(await state(),rejected);
 await reopen();await check(!mobile,false);await click(P.locator('[data-action=cookie-save]'));assert.equal(JSON.parse(await state()).analytics,false);
 records.push({width,height,lang,initial,other,aboutOverflow:about.pageOverflow});console.log('PASS',mode,width,lang);
 }catch(e){console.error(width,lang,p.url(),String(e.stack).slice(0,1400));await p.screenshot({path:dir+mode+'-issue-'+width+lang+'.png',timeout:4000}).catch(()=>{});throw e}
 finally{await ctx.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--disable-http2','--disable-quic']});try{
 const jobs=sizes.flatMap(([w,h])=>['zh','en','hi','id'].map(l=>[w,h,l]));
 if(process.env.QUICK)jobs.splice(0,jobs.length,[1440,900,'zh'],[320,640,'id'],[390,844,'zh']);
 if(process.env.ONE)jobs.splice(0,jobs.length,...jobs.filter(([w,h,l])=>process.env.ONE.includes(w+l)));
 const count=jobs.length;const worker=async()=>{while(jobs.length)await test(b,...jobs.shift())};
 await Promise.all(Array.from({length:Math.min(3,count)},worker));
 assert.deepEqual(errors,[]);assert.equal(records.length,count);
 fs.writeFileSync(dir+mode+'-results.json',JSON.stringify({base,chrome:b.version(),records,errors},null,2));
 console.log('PASS ALL',mode,records.length);
 }finally{await b.close()}})().catch(e=>{console.error(String(e).slice(0,450),errors.slice(0,3));process.exitCode=1})
