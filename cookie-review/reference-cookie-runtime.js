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
function showCookies(){cookiePromptShown=true;const t=data(),c=t.cookie,saved=readCookieChoice()||{};openDialog(`<div class="dialog-title"><h2 id="dialog-heading">${c.title}</h2>${closeButton()}</div><p>${c.intro} ${activePage==='policy/cookies'?`<a class="text-link cookie-policy-link" href="#/policy/cookies" data-action="close-dialog">${escape(t.footer.cookies)}</a>`:link('policy/cookies',escape(t.footer.cookies),'text-link cookie-policy-link')}</p><div class="cookie-option"><div><strong>${c.essential}</strong><p>${c.essentialText}</p></div><small>${c.always}</small></div><label class="cookie-option"><div><strong>${c.analytics}</strong><p>${c.analyticsText}</p></div><input id="analytics-choice" type="checkbox" ${saved.analytics?'checked':''}></label><p class="modal-note">${c.note}</p><div class="modal-actions cookie-actions"><button class="button" type="button" data-action="cookie-reject">${c.reject}</button><button class="button" type="button" data-action="cookie-save">${c.save}</button></div>`);}
