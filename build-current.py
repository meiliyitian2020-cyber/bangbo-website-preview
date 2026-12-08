"""Build the approved website with centrally managed, four-language copy."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parent
page=(root/'current-template.html').read_text('utf-8')
content=json.loads((root/'website-copy.json').read_text('utf-8'))
def extract(name):
 a=page.index('const '+name+'=')+len('const '+name+'=')
 value,n=json.JSONDecoder().raw_decode(page[a:]);return value,a,a+n
def replace(name,value):
 global page
 _,a,b=extract(name);page=page[:a]+json.dumps(value,ensure_ascii=False)+page[b:]
replace('CONTENT',content)
product,_,_=extract('BANGBO_COPY')
messages={
'zh':['本渠道的链接仍待核实，请前往已确认的 Google Play 页面，或联系官方支持。','网页充值地址仍待核实，此操作不会启动支付。'],
'en':['This channel’s link still needs verification. Use the confirmed Google Play page or contact official support.','The web recharge address is still unverified. This action will not start a payment.'],
'hi':['इस चैनल के लिंक की पुष्टि बाकी है। सत्यापित Google Play पेज खोलें या आधिकारिक सहायता से पूछें।','वेब रिचार्ज पते की पुष्टि बाकी है। इससे भुगतान शुरू नहीं होगा।'],
'id':['Tautan kanal ini masih perlu diverifikasi. Buka halaman Google Play terverifikasi atau hubungi dukungan resmi.','Alamat isi ulang web belum terverifikasi. Tindakan ini tidak memulai pembayaran.']}
for lang,t in content.items():
 p=product[lang]
 p.update(title=t['home']['title'],description=t['home']['description'],scenes=[[s['title'],s['description']] for s in t['home']['scenes']],aboutTitle=t['about']['title'],aboutHeading=t['about']['heading'],aboutIntro=t['about']['intro'],paragraphs=t['about']['paragraphs'],values=t['about']['values'],helpTitle=t['help']['title'],helpIntro=t['help']['intro'],supportText=t['contact']['supportText'],businessText=t['contact']['businessText'],faqs=t['faqs'],downloadText=t['home']['downloadText'],policyPending=t['policy']['draftNote'],pending=messages[lang][0],recharge=messages[lang][1])
replace('BANGBO_COPY',product)
outlines,_,_=extract('OUTLINES')
for key,langs in outlines.items():
 for lang in langs:langs[lang]=[[content[lang]['safety']['draft'],content[lang]['policy']['draftNote']]]
replace('OUTLINES',outlines)
page=re.sub(r'<meta name="description"[^>]+>','<meta name="description" content="Bangbo — Find joy in reading. Romance, web novels and stories from new authors.">',page,count=1)
page=page.replace('Google Play 已接通，其他渠道待核实。','可前往 Google Play，其他渠道仍待确认。').replace('Google Play is available. Other links await verification.','Use Google Play; other channels still need verification.').replace('Google Play उपलब्ध है। अन्य लिंक की पुष्टि बाकी है।','Google Play से डाउनलोड करें। बाकी लिंक की पुष्टि बाकी है।').replace('Google Play tersedia. Tautan lain belum terverifikasi.','Gunakan Google Play; kanal lain masih perlu diverifikasi.')
page=page.replace('<title>Bangbo — Read & Joy</title>','<title>Bangbo — Find joy in reading</title>')
page=page.replace("(lang==='zh'?'相遇，让快乐多一点':lang==='hi'?'मिलें, लाइव आएँ और दोस्त बनाएँ':'Party, live stream and make friends')",'data().footer.tagline')
for file in ['Bangbo-本地-更改顶部导航项.html','Bangbo-文案改写-单文件.html','public/index.html','dist/index.html']:
 (root/file).write_text(page,'utf-8')
(root/'check-script.js').write_text('\n'.join(re.findall(r'<script[^>]*>(.*?)</script>',page,re.S)),'utf-8')
print('Built four-language website copy; approved layout, policies and event identifiers preserved.')
