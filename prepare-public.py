from pathlib import Path
import shutil
root=Path(__file__).resolve().parent
out=root/'public';out.mkdir(exist_ok=True)
shutil.copyfile(root/'Bangbo-本地-更改顶部导航项.html',out/'index.html')
(out/'.nojekyll').touch()
print('Public output refreshed from latest approved HTML.')
