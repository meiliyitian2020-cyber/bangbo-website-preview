from pathlib import Path
import json,re,hashlib,base64,mimetypes
root=Path(__file__).resolve().parent;data=root/'cookie-review'
page=(data/'baseline.html').read_text('utf-8')
def replace_object(name,value):
 global page
 a=page.index('const '+name+'=')+len('const '+name+'=');_,n=json.JSONDecoder().raw_decode(page[a:]);page=page[:a]+json.dumps(value,ensure_ascii=False)+page[a+n:]
a=page.index('const CONTENT=')+len('const CONTENT=');content=json.JSONDecoder().raw_decode(page[a:])[0]
copies=json.loads((data/'reference-cookie-copy.json').read_text('utf-8'))
for lang,t in content.items():t['cookie']=copies[lang]['cookie'];t['policyDescriptions']['cookies']=copies[lang]['description']
replace_object('CONTENT',content)
article=(data/'reference-article.html').read_text('utf-8').replace('InfriendsCookie Policy','Bangbo Cookie Policy').replace('Infriends','Bangbo').replace('Rambojoy Technology Pte. Ltd.','Woola Singapore Pte. Ltd.').replace('href="#/policy/privacy"','href="https://www.bangboapp.com/policy"')
assert not any(s in article for s in ['Infriends','Rambojoy','PLAN A','PLAN B','INSERT URL','Bigo'])
page=page.replace('function policyPage(key){','const COOKIE_REVIEW_DOCUMENT='+json.dumps(article,ensure_ascii=False)+';\nfunction policyPage(key){',1)
page=page.replace('const body=current?', """const body=key==='cookies'?COOKIE_REVIEW_DOCUMENT+`<p class="draft-link"><button type="button" class="button secondary" data-action="cookies">${t.footer.settings}${icon('cookie')}</button></p>`:current?""",1)
# Cookie policy now uses the published review article, not the old outline label.
page=re.sub(r'^function showCookies\(\).*$',lambda _: (data/'reference-cookie-runtime.js').read_text('utf-8').strip(),page,count=1,flags=re.M)
page=page.replace("storage.set('bangbo-preview-cookies',",'storage.set(cookieChoiceKey,',1)
# Cookie preferences are non-modal. Only their controls close this panel.
close_action="if(action==='close-dialog'||"
assert page.count(close_action)==1
page=page.replace(close_action,"if(action==='close-dialog'&&event.target.closest('#cookie-preferences')){closeCookiePanel();return;}\n "+close_action,1)
page=page.replace("if(action==='cookies'){showCookies();return;}", """if(action==='cookies'){
  const fromMenu=event.target.closest('#mobile-nav');
  cookieOpener=fromMenu?$('#menu-toggle'):event.target.closest('[data-action=cookies]');
  if(fromMenu)setMobileMenu(false);
  showCookies();
  $('#cookie-preferences .cookie-toggle').focus({preventScroll:true});
  return;
 }""",1)
page=page.replace("closeDialog();toast(data().cookie.saved);","closeCookiePanel();toast(data().cookie.saved);",1)
assert "closeCookiePanel();toast(data().cookie.saved);" in page
needle="if(previous&&previous!==route)$('#main-content').focus({preventScroll:true});"
assert needle in page;page=page.replace(needle,needle+'\n    maybePromptCookies();',1)
style=(data/'reference-cookie.css').read_text('utf-8')+'\n.cookie-policy-document{max-width:100%;min-width:0;overflow-wrap:anywhere}.policy-layout:has(.cookie-policy-document)>div{min-width:0}.cookie-policy-table table{min-width:640px}.cookie-policy-table{max-width:100%}\n'
page=page.replace('</head>','<style>'+style+'</style></head>',1)
# Render the final short labels before the first scroll measurement. Preserve aria-label.
label='<span>${s.title}</span></button>'
assert page.count(label)==1
page=page.replace(label,'<span>${i?BANGBO_COPY[lang].nav[i-1]:s.title}</span></button>')
start=page.index('  const navLabels=BANGBO_COPY[lang].nav;')
end=page.index('  fitMobileHome(true);',start)
page=page[:start]+page[end:]
page=page.replace('Keep source text slots and navigation widths fixed','Keep source text slots fixed')
assert 'referenceLabels' not in page
nav_css=(root/'home-navigation.css').read_text('utf-8')
page=page.replace('</head>','<style>'+nav_css+'</style></head>',1)
# Use the approved reading portrait only for the About page. Keep normal routing.
about_art=(root/'brand/about-reading.png').read_bytes()
about_uri='data:image/png;base64,'+base64.b64encode(about_art).decode('ascii')
about_slot=r'("p1_youngs-38ed979a0c.png":\s*")data:image/svg\+xml;base64,[A-Za-z0-9+/=]+'
page,count=re.subn(about_slot,lambda m:m[1]+about_uri,page)
assert count==1 and page.count("'Friends on Bangbo'")==1
about_alt="({zh:'读者沉浸在手机里的故事中，书页间浮现一座城堡',en:'A reader smiles at her phone as a castle rises from the pages of a book.',hi:'फ़ोन पर कहानी पढ़ती एक युवती मुस्कुरा रही है। किताब के पन्नों से एक महल उभर रहा है।',id:'Seorang pembaca tersenyum menatap ponselnya. Sebuah kastel muncul dari halaman buku.'})[lang]"
page=page.replace("'Friends on Bangbo'",about_alt)
about_css='.about-grid .about-art{background:transparent;border:none;border-radius:0;box-shadow:none;overflow:visible}.about-grid .about-art img{height:auto;object-fit:contain;background:none;box-shadow:none;border:none;border-radius:0}'
page=page.replace('</head>','<style>'+about_css+'</style></head>',1)
(root/'Bangbo-本地-Cookie紧凑浮窗.html').write_text(page,'utf-8')
assets=root/'public/assets';assets.mkdir(exist_ok=True)
def externalize(m):
 raw=base64.b64decode(m[2]);ext=mimetypes.guess_extension(m[1]) or '.bin'
 prefix='about-reading-' if raw==about_art else 'cookie-'
 name=prefix+hashlib.sha256(raw).hexdigest()[:20]+ext
 (assets/name).write_bytes(raw)
 return 'assets/'+name
hosted=re.sub(r'data:([A-Za-z0-9.+/-]+);base64,([A-Za-z0-9+/=]+)',externalize,page)
(root/'public/index.html').write_text(hosted,'utf-8')
(data/'Bangbo-Cookie-Policy.html').write_text(article,'utf-8')
(root/'check-cookie-script.js').write_text('\n'.join(re.findall(r'<script[^>]*>(.*?)</script>',page,re.S)),'utf-8')
print('Cookie reference reused; Bangbo legal entity, independent key and privacy links applied.')
