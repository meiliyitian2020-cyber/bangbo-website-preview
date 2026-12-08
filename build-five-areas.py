"""Apply only the five approved About-page copy areas to the restored website."""
from pathlib import Path
import json,re,hashlib
root=Path(__file__).resolve().parent
base=(root/'five-areas-template.html').read_text('utf-8')
a=base.index('const CONTENT=')+len('const CONTENT=')
original,n=json.JSONDecoder().raw_decode(base[a:]);content=json.loads(json.dumps(original))
updates=json.loads((root/'five-areas-copy.json').read_text('utf-8'))
allowed={'about.title','about.heading','about.values','home.downloadTitle','footer.tagline'}
for lang,fields in updates.items():
 assert set(fields)==allowed
 for path,value in fields.items():
  section,key=path.split('.')
  content[lang][section][key]=value
page=base[:a]+json.dumps(content,ensure_ascii=False)+base[a+n:]
# Exact scope audit: restoring only CONTENT must produce the identical baseline.
newa=page.index('const CONTENT=')+len('const CONTENT=')
_,newn=json.JSONDecoder().raw_decode(page[newa:])
assert page[:newa]+base[a:a+n]+page[newa+newn:]==base
changes=[]
def diff(x,y,path):
 if isinstance(x,dict):
  assert x.keys()==y.keys()
  for k in x:diff(x[k],y[k],path+[k])
 elif isinstance(x,list):
  assert len(x)==len(y)
  for i,(v,w) in enumerate(zip(x,y)):diff(v,w,path+[i])
 elif x!=y:
  field='.'.join(path[1:3]);assert field in allowed,(path,field)
  assert re.findall(r'<[^>]+>',x)==re.findall(r'<[^>]+>',y)
  changes.append({'path':'.'.join(map(str,path)),'before':x,'after':y})
diff(original,content,[])
for name in ['public/index.html','Bangbo-本地-更改顶部导航项.html','Bangbo-五处文案优化-单文件.html']:
 (root/name).write_text(page,'utf-8')
(root/'tests/five-areas-audit.json').write_text(json.dumps({'baseline_commit':'255d79df210750285459fb444dc2fd2e6ed6ff24','allowed_fields':sorted(allowed),'changes':changes,'everything_else_byte_identical':True},ensure_ascii=False,indent=2),'utf-8')
print('Updated only five approved areas across four languages;',len(changes),'text values. All other page bytes unchanged.')
