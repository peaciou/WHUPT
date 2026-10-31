# files · 已发布的本地文件

这里放网站上可以直接打开/下载的文件。新增时优先用：

```powershell
node tools/add-resource.mjs --title "标题" --file "inbox/报告.pdf" --category paper
```

脚本会自动复制文件、生成 URL 安全的文件名，并写入 `data/resources.js`。

约定：

- 文件名只用小写字母、数字、连字符、下划线；不要有空格、`#`、`?`、`%`。
- 优先 PDF；docx/pptx 在浏览器里会变成下载。
- 单文件不要超过 100 MB（GitHub 限制）。
