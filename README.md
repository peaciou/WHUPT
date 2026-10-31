# WHUPT · 陶瓷电容研究资料库

「五音大全」团队维护的静态资料站：把视频、百科、论文与工程文章集中在一个可搜索的页面里，并记录从资料中提炼出的技术点。

资料条目、分类与技术点都由 `data/` 驱动；全部资源本地托管，无 CDN、无外部字体、无第三方图标请求。

## 功能

- **深浅色切换**：右上角按钮或快捷键 `D`；默认跟随系统，选择会记在 localStorage，刷新不闪白。
- **即时搜索**：匹配标题、域名、标签、备注与分类；支持多关键词（空格分隔）与 `/` 聚焦。
- **数据驱动**：新增内容只改 `data/*.js`，不碰页面结构。
- **技术点看板**：待补充 / 整理中 / 已归档三种状态，标注「包括什么」和「与现有资料的差异度」。
- **本地图标 + 首字母兜底**：全部图标合计约 11.8 KB；缺图标时显示字母方块，绝不请求第三方 favicon。
- **可访问性**：键盘焦点、跳过导航、减少动效偏好、语义化状态提示。

## 目录

```text
WHUPT/
├─ index.html              页面骨架（通常不需要改）
├─ favicon.svg             站点图标（相对路径，兼容 /WHUPT/ 子路径）
├─ assets/
│  ├─ css/app.css          全部样式与深浅色变量
│  ├─ js/app.js            渲染 / 搜索 / 主题 / 知识地图
│  └─ icons/               优化后的 48×48 WebP/SVG 图标
│     └─ _source/           原始图标备份（不参与加载）
├─ data/
│  ├─ resources.js         ← 新增链接 / 本地文件改这里
│  ├─ topics.js            ← 新增技术点改这里
│  └─ icons.js             ← 域名 → 图标映射
├─ files/                  已发布、可被网站打开的本地文件
├─ inbox/                  用户投放待处理资料（默认不提交）
├─ archive/                原始文件归档（默认不提交）
├─ tools/                  校验、添加、抓图标、预览、发布脚本
└─ docs/                   使用与自动化说明
```

## 本地预览

```powershell
tools\serve.cmd
# 打开 http://127.0.0.1:4173/
```

也可以直接双击 `index.html`：数据用 `<script>` 加载，不依赖 fetch，`file://` 下也能渲染。

## 新增内容

- [新增资料指南](docs/新增资料指南.md)：网页链接、本地文件、图标、技术点的具体写法
- [自动化 Agent 工作流](docs/自动化Agent工作流.md)：inbox 约定、审查清单、可直接粘贴的提示词

最短路径：

```powershell
# 加一条链接
node tools/add-resource.mjs --title "标题" --url "https://..." --category paper --tags "MLCC,声学"

# 加一个本地文件（自动复制到 files/）
node tools/add-resource.mjs --title "标题" --file "inbox/报告.pdf" --category paper --tags "综述"

# 加图标（自动寻找；失败再手动补）
node tools/fetch-icon.mjs https://example.com

# 校验 + 预览
node tools/check.mjs
tools\serve.cmd
```

## 发布

```powershell
# 只提交到本地，等预览确认
tools\publish.cmd -Message "新增 xxx 资料"

# 确认后推送
tools\publish.cmd -Message "新增 xxx 资料" -Push
```

GitHub Pages：仓库 **Settings → Pages → Build and deployment** 选择 `Deploy from a branch`，分支 `master`、目录 `/ (root)`。项目站点地址形如 `https://peaciou.github.io/WHUPT/`。

> 页面内所有资源都使用相对路径。不要改回 `/icons/...`、`/favicon.svg` 这类根路径，否则部署在 `/WHUPT/` 子目录时会 404。

> 如果 `https://peaciou.github.io/WHUPT/` 返回 404：先确认仓库已公开（或账号支持私有仓库 Pages）、Settings → Pages 已选择 `master` / `root` 并完成首次构建。Pages 未开启时，推送成功也不会生成页面。

## 性能说明

这次改造针对「国内网络加载慢」做了四件事：

1. **图标从约 277 KB 压到 11.8 KB（约 96%）**：原始 `electronicdesign.com.ico` 单张 152 KB、`doi.org.png` 97 KB；现在统一缩到 48×48 WebP，单张 0.4–1.7 KB。
2. **零外部请求**：不加载 Google Fonts、CDN、第三方 favicon 服务；断网/弱网也能显示完整界面。
3. **修掉根路径 404**：`/icons/...` 在 GitHub Pages 项目站点会指向域名根目录，改为 `assets/icons/...` 后才真正命中。
4. **首屏体积**：HTML 骨架约 4.6 KB，样式约 15.9 KB，脚本约 18.4 KB，数据约 13.9 KB；gzip 后约 18 KB（不含图标）。26 条资料一次性渲染，无分页请求。

如果 `github.io` 本身在所在网络很慢，代码层面无法根治。可选：

- **Cloudflare Pages**（免费、国内通常比 github.io 稳定）：连接同一仓库，构建命令留空，输出目录 `/`。
- **Vercel / Netlify**：同上，注意部分网络对域名可达性不同。
- **国内对象存储 + CDN**（阿里云 OSS / 腾讯云 COS）：需要已备案域名，成本低、最稳定。
- **Gitee Pages**：需实名认证，且免费版有审核/限制。

这些方案都直接复用当前静态文件，不需要改代码。

## 设计约束

- 资料卡片只读 `data/resources.js`，不要再往 `index.html` 里手写 `<a>`。
- 图标只用 `assets/icons/` 下的本地文件；不要写远程 URL。
- 新增颜色必须同时补 light / dark 两套 CSS 变量。
- 提交前必须跑 `node tools/check.mjs`。
