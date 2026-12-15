const {chromium}=require('playwright');
const {pathToFileURL}=require('url'),fs=require('fs'),assert=require('node:assert/strict');
const live=process.env.REVIEW_URL;
const original=pathToFileURL('tests/nav-base.tmp.html').href;
if(!live){
 const base=require('child_process').execFileSync('git',['show','6657f63:public/index.html'],{encoding:'utf8'});
 fs.writeFileSync('tests/nav-base.tmp.html',base.replace('<head>','<head><base href="'+pathToFileURL('public/').href+'">'));
}
const revised=live||pathToFileURL('public/index.html').href;
const sizes=[[1440,900],[1280,800],[1079,740],[1032,740],[1001,800],[1000,800],[768,900],[681,800],[680,800],[390,844],[320,640]];
const langs=['zh','en','hi','id'], records=[], errors=[];
const close=(a,b)=>Math.abs(a-b)<.1;
const file=live?'live':'local';
const waitLayout=async p=>p.evaluate(async()=>{
  await document.fonts.ready;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
});
async function load(p,url,lang,reload=false){
  const target=url+(url.includes('?')?'&':'?')+'lang='+lang+'#/home';
  const resp=reload?await p.reload({waitUntil:'domcontentloaded'}):await p.goto(target,{waitUntil:'domcontentloaded'});
  if(target.startsWith('https:')){
    assert.equal(resp.status(),200);assert.equal(p.url(),target);
    const html=(await resp.text()).replaceAll('\r\n','\n');
    assert.equal(html===fs.readFileSync('public/index.html','utf8').replaceAll('\r\n','\n'),true,'Deployment differs');
  }
  await p.locator('#analytics-choice').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('#analytics-choice').waitFor({state:'detached'});
  await waitLayout(p);
}
function snapshot(){
  const n=document.querySelector('.screen-nav');
  const rect=e=>{const {x,y,width:w,height:h,right,bottom}=e.getBoundingClientRect();return {x,y,w,h,right,bottom}};
  const nav=rect(n),buttons=[...n.children].map(e=>{
    const s=e.querySelector('span'),svg=e.querySelector('svg'),box=rect(e),text=rect(s),icon=svg.getBoundingClientRect().width?rect(svg):null,cs=getComputedStyle(e);
    const range=document.createRange();range.selectNodeContents(s);
    const ink=rect(range), start=(icon||text).x;
    const x=box.x+box.w/2,y=box.y+box.h/2;
    return {label:s.textContent,id:e.dataset.slide,selected:e.classList.contains('active'),box,text,icon,offset:box.x-nav.x+n.scrollLeft,
      pad:[parseFloat(cs.paddingLeft),parseFloat(cs.paddingRight)],inset:[start-box.x,box.right-text.right],font:cs.fontSize,
      minWidth:parseFloat(cs.minWidth)||0,iconGap:icon?text.x-icon.right:null,inline:e.style.width||e.style.minWidth,
      hit:x>nav.x+4&&x<nav.right-4?e.contains(document.elementFromPoint(x,y)):null,
      overflow:start<box.x-.1||ink.x<box.x-.1||ink.right>box.right+.1||ink.y<box.y-.1||ink.bottom>box.bottom+.1||s.scrollWidth>s.clientWidth+1};
  });
  const header=[...document.querySelectorAll('.header-inner .brand,.desktop-nav a,.header-tools>*')].filter(e=>e.offsetWidth).map(e=>{
    const b=rect(e);
    return {name:e.id||e.textContent||e.className,box:b,inline:e.style.width||e.style.minWidth,overflow:b.x<0||b.right>innerWidth+.1||e.scrollWidth>e.clientWidth+1};
  });
  return {lang:document.querySelector('#language').value,nav,scroll:n.scrollLeft,scrollWidth:n.scrollWidth,clientWidth:n.clientWidth,buttons,header,
    outer:buttons.slice(1).map((b,i)=>b.box.x-buttons[i].box.right),
    visual:buttons.slice(1).map((b,i)=>(b.icon||b.text).x-buttons[i].text.right),
    scene:document.querySelector('.home-slide.is-active:not(.loop-clone)')?.id,
    screen:document.querySelector('.home-stage').dataset.screen};
}
async function measure(p){return p.evaluate(snapshot)}
function check(m,w,lang){
 assert.equal(m.lang,lang);assert.equal(m.buttons.length,6);
 assert(close(m.nav.x+m.nav.w/2,w/2));assert(m.nav.x>=0);assert(m.outer.every(g=>close(g,w<=680?2:5)));
 if(w>680){assert(m.scrollWidth<=m.clientWidth+1);assert(m.visual.every(g=>close(g,w>1000?29:21)))}
 if(m.scrollWidth<=m.clientWidth+1)assert(close(m.buttons[0].box.x+m.buttons.at(-1).box.right,w));
 for(const [i,b] of m.buttons.entries()){
  assert.equal(+b.id,i);assert(!b.inline&&!b.overflow&&b.hit!==false,JSON.stringify(b));
  assert(close(b.inset[0],b.inset[1]));assert(b.pad.every(v=>v===(w<=680||w>1000?12:8)));
  assert.equal(b.iconGap,w>1000?7:null);
  assert(close(b.box.w,Math.max(b.minWidth,b.text.w+(b.icon?b.icon.w+b.iconGap:0)+b.pad[0]*2)));
  if(w<=680)assert(b.box.w>=90);
 }
 for(const [i,h] of m.header.entries()){
  assert(!h.inline&&!h.overflow,JSON.stringify(h));if(i)assert(h.box.x>=m.header[i-1].box.right-.1);
  assert(h.box.bottom<m.nav.y);
 }
}
function drift(a,b){
 return Math.max(...['x','y','w','h'].map(k=>Math.abs(a.nav[k]-b.nav[k])),...a.buttons.flatMap((v,i)=>[Math.abs(v.box.w-b.buttons[i].box.w),Math.abs(v.offset-b.buttons[i].offset),Math.abs(v.box.y-b.buttons[i].box.y)]));
}
async function swipe(p,ctx,m){
 const cdp=await ctx.newCDPSession(p),y=m.nav.y+m.nav.h/2;
 for(let i=0;i<=10;i++){
   await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:m.nav.right-45-i*(m.nav.w-90)/10,y}]});
   await p.waitForTimeout(18);
 }
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 await p.waitForTimeout(420);
 const v=await measure(p);assert(v.scroll>0);assert.equal(v.screen,m.screen);return v.scroll;
}
async function run(browser,mobile){
 const ctx=await browser.newContext({hasTouch:mobile,isMobile:mobile,viewport:{width:mobile?390:1440,height:mobile?844:900},reducedMotion:'reduce'});
 await ctx.addInitScript('window.snapshot='+snapshot.toString());
 const p=await ctx.newPage(),old=live?null:await ctx.newPage();
 for(const page of [p,old].filter(Boolean)){
   page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(80000);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400) errors.push([r.status(),r.url()])});
 }
 for(const [width,height] of sizes.filter(([w])=>(w<=680)===mobile)){
  const pages=[p,old].filter(Boolean);
  await p.bringToFront();
  await Promise.all(pages.map(q=>q.setViewportSize({width,height})));
  if(!p.url().startsWith('http')&&!p.url().startsWith('file'))await Promise.all([load(p,revised,'id'),old&&load(old,original,'id')]);
  for(const lang of langs){
   console.log(file,width,height,lang);
   await Promise.all(pages.map(async q=>{
    await q.evaluate(l=>{const e=document.querySelector('#language');e.value=l;e.dispatchEvent(new Event('change',{bubbles:true}))},lang);
    await waitLayout(q);
   }));
   const before=old?await measure(old):null,after=await measure(p);
   check(after,width,lang);
   if(before){
    assert.deepEqual(after.buttons.map(b=>[b.label,b.font,b.box.h]),before.buttons.map(b=>[b.label,b.font,b.box.h]));
    assert.deepEqual(after.header.map(b=>b.name),before.header.map(b=>b.name));
   }
   if((lang==='zh'&&[1440,1079,390].includes(width))||(lang==='id'&&[1079,681,320,390].includes(width))){
    const suffix=(lang==='zh'?'':lang+'-')+width+'.png';
    await Promise.all(pages.map(async q=>{
      await q.waitForFunction(()=>[...document.images].filter(e=>e.offsetWidth>0).every(e=>e.complete&&e.naturalWidth>0),null,{timeout:45000});
      await q.evaluate(()=>Promise.all([...document.images].filter(e=>e.offsetWidth>0).map(e=>e.decode())));
      await q.waitForTimeout(300);
    }));
    await p.screenshot({path:'tests/navigation-'+(live?'live':'after')+'-'+suffix});
    if(old)await old.screenshot({path:'tests/navigation-before-'+suffix});
   }
   const swiped=after.scrollWidth>after.clientWidth?await swipe(p,ctx,after):0;
   const steps=[];
   const switched=mobile&&width<680?null:await p.evaluate(({ids})=>ids.map(i=>{
    document.querySelector('[data-slide="'+i+'"]').click();return snapshot();
   }),{ids:[5,4,3,2,1,0]});
   const order=[5,4,3,2,1,0];
   for(const i of order){
     if(!switched){
       await p.locator('[data-slide="'+i+'"]').tap({timeout:25000});
       await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
     }
     const x=switched?switched[5-i]:await measure(p);check(x,width,lang);
     assert.equal(x.screen,String(i));assert.equal(x.scene,['hello','voice','live','pk','games','creator'][i]);
     assert.deepEqual(x.buttons.filter(b=>b.selected).map(b=>b.id),[String(i)]);
     assert.equal(x.buttons[i].hit,true);const delta=drift(after,x);assert(delta<.1,'jump '+delta);
     steps.push({selected:i,scene:x.scene,delta,scroll:x.scroll});
   }
   let refresh=null;
   if(live||width===1079||width===390){
   await p.evaluate(l=>{const u=new URL(location.href);u.searchParams.set('lang',l);history.replaceState(null,'',u)},lang);
   await load(p,revised,lang,true);
   const refreshed=await measure(p);check(refreshed,width,lang);refresh=drift(after,refreshed);assert(refresh<.1);
   }
   await p.setViewportSize({width:width>1000?1000:width>680?680:681,height});await waitLayout(p);
   await p.setViewportSize({width,height});await waitLayout(p);
   const resized=await measure(p);check(resized,width,lang);assert(drift(after,resized)<.1);
   records.push({width,height,lang,before,after,steps,swiped,refresh,resize:drift(after,resized)});
   fs.writeFileSync('tests/navigation-'+file+'.json',JSON.stringify({browser:browser.version(),source:live||'public/index.html',errors,records}));
  }
 }
 await ctx.close();
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-http2','--disable-quic','--disable-gpu','--disable-background-timer-throttling']});
 try{
   await Promise.all([run(b,false),run(b,true)]);
   assert.equal(records.length,44);assert.deepEqual(errors,[]);
   records.sort((a,b)=>b.width-a.width||langs.indexOf(a.lang)-langs.indexOf(b.lang));
   fs.writeFileSync('tests/navigation-'+file+'.json',JSON.stringify({browser:b.version(),source:live||'public/index.html',errors,records}));
   console.log('PASS',file,records.length);
 }finally{await b.close();if(!live) fs.unlinkSync('tests/nav-base.tmp.html')}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
