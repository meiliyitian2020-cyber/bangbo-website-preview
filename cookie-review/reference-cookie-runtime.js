const cookieChoiceKey="bangbo-preview-cookies";
let cookiePromptShown=false;
function cookieChoiceExpiry(timestamp){
 const date=new Date(timestamp),day=date.getUTCDate();
 date.setUTCDate(1);
 date.setUTCMonth(date.getUTCMonth()+6);
 const lastDay=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
 date.setUTCDate(Math.min(day,lastDay));
 return date.getTime();
}
function readCookieChoice(now=Date.now()){
 try{
  const choice=JSON.parse(storage.get(cookieChoiceKey)||'null');
  if(typeof choice?.analytics!=='boolean'||typeof choice.updatedAt!=='string')return null;
  const timestamp=Date.parse(choice.updatedAt);
  if(!Number.isFinite(timestamp)||timestamp>now||now>=cookieChoiceExpiry(timestamp)){
   localStorage.removeItem(cookieChoiceKey);
   return null;
  }
  return choice;
 }catch{return null;}
}
function maybePromptCookies(){
 if(activePage.startsWith('policy/')||activePage==='law-enforcement')return;
 if(!cookiePromptShown&&!readCookieChoice()&&!$('#dialog-root').firstElementChild)showCookies();
}
function openCookiePolicy(event){
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
 event.preventDefault();
 const t=data(),trigger=event.currentTarget,dialog=document.createElement('dialog');
 dialog.className='cookie-reader';
 dialog.setAttribute('aria-labelledby','cookie-reader-title');
 dialog.innerHTML=`<div class="dialog-title"><h2 id="cookie-reader-title">${escape(t.footer.cookies)}</h2><button type="button" class="close-button" aria-label="${escape(t.cookie.closePolicy)}" autofocus>${icon('close')}</button></div><div class="cookie-reader-body" tabindex="0">${COOKIE_REVIEW_DOCUMENT}</div>`;
 // Let the native dialog handle focus and Escape without closing the preferences underneath.
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('click',e=>{
  if(e.target===dialog||e.target.closest('.close-button'))dialog.close();
 });
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 $('#dialog-root').append(dialog);
 trigger.focus({preventScroll:true});
 dialog.showModal();
}
function showCookies(){
 cookiePromptShown=true;
 const t=data(),c=t.cookie,saved=readCookieChoice()||{};
 const label=lang==='zh'?'《'+t.footer.cookies+'》':t.footer.cookies;
 const policyLink=link('policy/cookies',escape(label),'text-link cookie-policy-link','aria-haspopup="dialog"');
 const intro=escape(c.intro).replace('{policy}',policyLink);
 openDialog(`<div class="dialog-title"><h2 id="dialog-heading">${c.title}</h2>${closeButton()}</div><p>${intro}</p><div class="cookie-option"><div><strong>${c.essential}</strong><p>${c.essentialText}</p></div><small>${c.always}</small></div><label class="cookie-option"><div><strong>${c.analytics}</strong><p>${c.analyticsText}</p></div><input id="analytics-choice" type="checkbox" ${saved.analytics?'checked':''}></label><p class="modal-note">${c.note}</p><div class="modal-actions cookie-actions"><button class="button" type="button" data-action="cookie-reject">${c.reject}</button><button class="button" type="button" data-action="cookie-save">${c.save}</button></div>`);
 $('.cookie-policy-link').addEventListener('click',openCookiePolicy);
}
