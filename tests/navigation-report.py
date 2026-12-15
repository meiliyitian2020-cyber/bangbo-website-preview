import json
from pathlib import Path
root=Path(__file__).parent
def read(name):
 data=json.loads((root/f'navigation-{name}.json').read_text('utf8'))
 assert not data['errors']
 return {(r['width'],r['lang']):r for r in data['records']}
def values(numbers):
 return ' / '.join(f'{x:.2f}'.rstrip('0').rstrip('.') for x in numbers)
local=read('local')
live=read('live')
assert len(local)==len(live)==44
report="""# Bangbo 首页导航验收

[线上首页](https://meiliyitian2020-cyber.github.io/bangbo-website-preview/?v=ec92f43&lang=zh#/home) · [原版 6657f63](https://github.com/meiliyitian2020-cyber/bangbo-website-preview/commit/6657f63) · [修复 ec92f43](https://github.com/meiliyitian2020-cyber/bangbo-website-preview/commit/ec92f43) · [部署成功](https://github.com/meiliyitian2020-cyber/bangbo-website-preview/actions/runs/49502710242)

原先的 alignProductSlots 用 ALIGN_REFERENCE 中的语音房、直播 PK 等旧标题测量克隆按钮，把结果写入 width 和 min-width 后再换上 Bangbo 短标题。现在首次渲染即显示 Bangbo 短标题，浏览器按文字、可见图标和原有内边距排版。场景标题、功能顺序、图标、字号、品牌、Cookie、下载、充值及埋点未变。

顶部主导航、充值、语言及下载没有旧标题测宽。原版 681 px 下印尼语的语言控件右缘到达约 764 px，修复后为 657 px。英文和印尼语在窄平板缩小主导航间距，放不下时按单词换行。手机语言控件按选中项留宽。样式仅在首页生效。

## 验收结果

Chrome 158.0.8127.108 在未登录的新浏览器上下文打开 GitHub Pages，返回 HTTP 200，HTML 与本地发布文件一致。11 个尺寸 × 4 种语言，线上与本地新版的导航和页头测量一致。每组逐一激活 6 个入口并核对实际场景，切换选中项、线上刷新、跨断点缩放返回后的最大位置或宽度偏移均为 0 px。手机使用 Chrome 触摸模拟，未使用实体手机。横向滚动时以内容坐标核对按钮位置。

- 桌面宽度 1001 px 及以上，外框间距 5 px，左右内边距各 12 px，图标与文字相距 7 px，相邻内容间距 29 px。
- 平板宽度 681–1000 px，原规则不显示图标，外框间距 5 px，左右内边距各 8 px，文字间距 21 px。
- 680 px 及以下，原规则不显示图标，外框间距 2 px，左右内边距各 12 px，保留最小宽度 90 px 和原有 38 px 高度。较短的文字居中后两侧有额外空白。680 px 可居中完整显示，390 和 320 px 已实际横滑并点按各项。
- 新单文件在断网环境通过 6 个尺寸 × 4 种语言检查，未发出外部网络请求。

[桌面修复前](navigation-before-1079.png) · [桌面线上](navigation-live-1079.png) · [印尼语平板修复前](navigation-before-id-681.png) · [印尼语平板线上](navigation-live-id-681.png) · [手机修复前](navigation-before-390.png) · [手机在线](navigation-live-390.png) · [320 px 印尼语](navigation-live-id-320.png)

## 全部读数

单位为 CSS px。宽度顺序为首页、网络小说、浪漫故事、幻想世界、发现作者、轻松阅读。相邻内容间距按前一段文字右边到下一个可见图标左边测量，无图标时量到下一段文字左边。表格保留两位小数，原始坐标见 [本地对照](navigation-local.json)、[线上实测](navigation-live.json)、[断网检查](navigation-offline.json)。

| 视口 | 语言 | 新导航 x / y / 宽 / 高 | 旧按钮宽度 | 新按钮宽度 | 原相邻间距 | 新相邻间距 |
|---|---|---|---|---|---|---|
"""
for key,v in live.items():
 a,b=local[key]['before'],v['after']
 assert b==local[key]['after'] and v['refresh']==v['resize']==0 and all(not s['delta'] for s in v['steps'])
 assert len(v['steps'])==6 and (v['width']>390 or v['swiped']>0)
 dims=values(b['nav'][k] for k in ['x','y','w','h'])
 cols=[str(v['width'])+'×'+str(v['height']),v['lang'],dims,*[values(c['box']['w'] for c in x['buttons']) for x in (a,b)],values(a['visual']),values(b['visual'])]
 report+='| '+' | '.join(cols)+' |\n'
(root/'首页导航间距验收.md').write_text(report,'utf8')
