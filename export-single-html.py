"""Create a portable, self-contained Bangbo review HTML from dist."""
from pathlib import Path
import base64,mimetypes,re
root=Path(__file__).resolve().parent
page=(root/'dist/index.html').read_text('utf-8')
count=0
def embed(match):
 global count
 file=root/'dist'/match[0]
 assert file.is_file(),file
 mime=mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
 count+=1
 return 'data:'+mime+';base64,'+base64.b64encode(file.read_bytes()).decode()
page=re.sub(r'assets/[A-Za-z0-9_.-]+',embed,page)
assert not re.search(r'assets/[A-Za-z0-9_.-]+',page)
output=root/'Bangbo-交付版-单文件.html'
output.write_text(page,'utf-8')
print(str(output),output.stat().st_size,'bytes;',count,'embedded references')
