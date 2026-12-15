const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),assert=require('node:assert/strict');
const live=process.env.REVIEW_URL,mode=live?'live':'local',url=live||pathToFileURL('public/index.html').href;
const dir='deliverables/cookie-popup/';fs.mkdirSync(dir,{recursive:true});
const approved=fs.readFileSync('cookie-review/Bangbo-Cookie-Policy.html','utf8').trim().replaceAll('\r\n','\n');
const results=[],errors=[];
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--disable-http2','--disable-quic']});try{
 for(const [width,height] of [[1440,900],[1032,740],[390,844],[320,640]]){
 const ctx=await b.newContext({viewport:{width,height},hasTouch:width<680,isMobile:width<680,reducedMotion:'reduce'});
 const p=await ctx.newPage();p.setDefaultTimeout(12000);p.setDefaultNavigationTimeout(80000);
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 const state=()=>p.evaluate(()=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage),document.cookie]);
 const dialog=p.locator('dialog.cookie-reader'),link=p.locator('.cookie-policy-link'),box=p.locator('#analytics-choice');
 for(const lang of ['zh','en','hi','id']){
 const target=url+(url.includes('?')?'&':'?')+'lang='+lang+'#/home';
 const res=await p.goto(target,{waitUntil:'domcontentloaded'});
 assert.equal(res.status(),200);assert.equal(p.url(),target);
 if(live)assert((await res.text()).replaceAll('\r\n','\n')===fs.readFileSync('public/index.html','utf8').replaceAll('\r\n','\n'),'stale deployment');
 await link.waitFor();await p.evaluate(()=>document.fonts.ready);
 const init=await state();assert.deepEqual(init,['{}','{}','']);
 assert.equal(await box.isChecked(),false);
 const intro=await p.locator('.modal-shell>p').first().textContent();
 if(lang==='zh')assert.equal(intro,'我们使用 Cookie 来确保网站正常运行、记住您的偏好，以改善您的体验。您可随时调整设置。了解更多，请参阅《Cookie 政策》。');
 assert(!intro.includes('{policy}'));assert.equal(await link.getAttribute('href'),'#/policy/cookies');
 assert.equal(await p.locator('.modal-shell').evaluate(e=>e.scrollWidth-e.clientWidth),0);
 if(lang==='zh')assert(await p.locator('.cookie-actions').evaluate(el=>el.getBoundingClientRect().bottom<=el.closest('.modal-shell').getBoundingClientRect().bottom));
 const shot=async key=>{if(lang==='zh'){await p.waitForTimeout(220);await p.screenshot({path:dir+mode+'-'+key+'-'+width+'.png'})}};
 await shot('preferences');
 await box.check();
 if(width<=680)await link.tap();else await link.click();
 await dialog.waitFor();assert.equal(p.url(),target);assert.deepEqual(await state(),init);
 assert.equal(await dialog.locator('article section').count(),11);
 assert.equal(await dialog.locator('table').count(),5);
 assert(await dialog.locator('article').evaluate((e,a)=>{const t=document.createElement('template');t.innerHTML=a;return t.content.firstElementChild.isEqualNode(e)},approved));
 assert(await dialog.evaluate(e=>e.matches(':modal')&&e.contains(document.activeElement)));
 const dim=await dialog.locator('.cookie-reader-body').evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
 assert.equal(dim[0],0);assert(dim[1]>0);await shot('policy');
 const table=await dialog.locator('.cookie-policy-table').first().evaluate(e=>{e.scrollLeft=80;return e.scrollLeft});
 if(width<=680)assert(table>0);
 await dialog.locator('.cookie-reader-body').evaluate(e=>e.scrollTop=e.scrollHeight);
 assert(await dialog.locator('article section:last-child').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
 if(width<=680)await dialog.locator('.close-button').tap();else await dialog.locator('.close-button').click();
 await dialog.waitFor({state:'detached'});assert(await box.isChecked());assert.deepEqual(await state(),init);
 assert(await link.evaluate(e=>e===document.activeElement));
 await p.keyboard.press('Enter');await dialog.waitFor();await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
 assert(await box.isChecked());assert.deepEqual(await state(),init);
 await link.click();await dialog.waitFor();await p.mouse.click(3,3);await dialog.waitFor({state:'detached'});
 assert(await box.isChecked());assert.deepEqual(await state(),init);
 await p.keyboard.press('Escape');assert.equal(await p.locator('#dialog-root>*').count(),0);assert.deepEqual(await state(),init);
 results.push({width,height,lang,intro,dim,table});console.log('PASS',mode,width,lang)
 }
 await ctx.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(dir+mode+'-results.json',JSON.stringify({url,results,errors},null,2));
 }finally{await b.close()}})().catch(e=>{console.error(String(e.stack).slice(0,800),errors);process.exitCode=1})
