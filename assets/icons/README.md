# assets/icons

- 根目录下的 `.webp` / `.svg` 是页面实际加载的图标，统一 48×48（显示 24px，适配 2x 屏）。
- `_source/` 是改造前的原始图标（含 152 KB 的 `electronicdesign.com.ico`），只作备份，不参与加载。
- 域名到文件的映射在 `data/icons.js`；不要在这里猜文件名。

新增图标：

```powershell
node tools/fetch-icon.mjs https://example.com
```

自动失败时，手动保存 48×48 图片到这里，并在 `data/icons.js` 加一行；大图先压缩：

```powershell
tools\optimize-icon.cmd assets/icons/example.png assets/icons/example.webp -Size 48
```

注意：

- 只允许本地路径，禁止远程 favicon URL。
- 深色模式下 Wikipedia 的黑色 SVG 会自动反相（见 `app.css`）。
- 新增/替换图标后运行 `node tools/check.mjs`。
