# inbox · 待处理

把新资料直接放进这个文件夹，然后运行：

```powershell
node tools/scan-inbox.mjs
```

支持的常见类型：PDF、txt、md、html、docx、pptx、图片。

处理完成后，原始文件应移动到 `archive/YYYY-MM-DD/`，不要留在 inbox。
