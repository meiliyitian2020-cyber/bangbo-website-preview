const {chromium}=require("playwright"),{pathToFileURL}=require("url"),assert=require("node:assert/strict"),fs=require("fs");
(async()=>{
 const b=await chromium.launch({channel:"chrome",args:["--disable-gpu"]});
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:320,height:640},hasTouch:true});
  const p=await ctx.newPage(),errors=[],external=[],checks=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().startsWith('http'))external.push(r.url())});
  await p.goto(pathToFileURL("Bangbo-本地-修正首页导航间距.html").href+'?lang=id#/home');await p.locator('#analytics-choice').waitFor();await p.keyboard.press('Escape');
  for(const [width,height] of [[320,640],[390,844],[680,800],[681,800],[1079,740],[1440,900]]){
   await p.setViewportSize({width,height});
   for(const lang of ['id','en','hi','zh']){
    await p.selectOption('#language',lang);await p.evaluate(()=>document.fonts.ready);
    const result=await p.evaluate(()=>{
      const nav=document.querySelector('.screen-nav'),items=Array.from(nav.children),r=e=>e.getBoundingClientRect();
      const tools=[...document.querySelectorAll('.header-tools>*')].filter(e=>e.offsetWidth);
      return {count:items.length,navWidth:r(nav).width,controlsEnd:r(tools.at(-1)).right,buttons:items.map(e=>[e.textContent,r(e).width]),active:document.querySelector('.screen-nav .active').dataset.slide,old:items.some(e=>e.style.width||e.style.minWidth),fits:items.every(e=>r(e.querySelector('span')).right<=r(e).right)};
    });
    assert.equal(result.count,6);assert.equal(result.old,false);assert(result.fits&&result.controlsEnd<=width);
    checks.push({width,height,lang,...result});
   }
   if(width===390||width===1079){
    const i=width===390?2:5;
    if(width===390)await p.locator('[data-slide="2"]').tap();else await p.locator('[data-slide="5"]').click();
    await p.waitForTimeout(800);assert.equal(await p.locator('.screen-nav .active').getAttribute('data-slide'),String(i));
    await p.locator('[data-slide="0"]').click();await p.waitForTimeout(800);
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  fs.writeFileSync("tests/navigation-offline.json",JSON.stringify({checks,external,errors}));console.log("PASS offline",checks.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
