/*
 * 站点图标映射（域名 → 本地图标）
 * ------------------------------------------------------------------
 * 1. 域名统一不带 www；子域名按实际 host 写，例如 "product.tdk.com"。
 * 2. 优先使用 assets/icons/ 下的本地文件，页面不会请求任何第三方图标服务。
 * 3. 缺图标时：先运行 node tools/fetch-icon.mjs <网址> 自动抓取；
 *    仍失败再手动保存图片到 assets/icons/ 并在这里加一行。
 * 4. 没有映射的站点会自动显示域名首字母方块，不影响使用。
 */
window.WHUPT_ICONS = {
  /* @icons:start */
  "youtu.be": "assets/icons/youtube.svg",
  "youtube.com": "assets/icons/youtube.svg",
  "zh.wikipedia.org": "assets/icons/wikipedia.svg",
  "en.wikipedia.org": "assets/icons/wikipedia.svg",
  "doi.org": "assets/icons/doi.webp",
  "electronicdesign.com": "assets/icons/electronicdesign.webp",
  "ti.com": "assets/icons/ti.webp",
  "lecdem.physics.umd.edu": "assets/icons/umd.webp",
  "murata.com": "assets/icons/murata.webp",
  "product.tdk.com": "assets/icons/tdk.webp",
  "magazine.polytec.com": "assets/icons/polytec.webp"
  /* @icons:end */
};
