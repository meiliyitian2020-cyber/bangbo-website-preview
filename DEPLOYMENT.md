# 公开部署 · 2026-12-04

- 公开评审：https://meiliyitian2020-cyber.github.io/bangbo-website-preview/?lang=zh
- GitHub：https://github.com/meiliyitian2020-cyber/bangbo-website-preview
- 分支：main；GitHub Pages 工作流发布目录：public。
- 发布来源：Bangbo-本地-更改顶部导航项.html，包含此前帮助页修改和关闭自动滚动。
- 更新发布内容：运行 python prepare-public.py，然后提交并推送 main。
- 旧单文件与 dist 保留，没有覆盖其他产品。

发布成功提交：255d79df210750285459fb444dc2fd2e6ed6ff24

成功工作流：https://github.com/meiliyitian2020-cyber/bangbo-website-preview/actions/runs/47307130292

2026-12-08：四语言描述性文案改写；当前发布目录由 build-current.py 生成。评审地址沿用，无需登录。

本次文案部署已成功：22de48f6c4db25c447784edb9c5b26751cf6b48e。
工作流：https://github.com/meiliyitian2020-cyber/bangbo-website-preview/actions/runs/48002861423
匿名访问核验：2026-12-08，HTTP 200；四语言首页、帮助问答及浏览器标题均为新文案，无脚本异常。见 tests/rewrite-public-access.json。
