#!/usr/bin/env node
/**
 * 自动寻找并下载站点图标，保存到 assets/icons/ 并写入 data/icons.js。
 *
 *   node tools/fetch-icon.mjs https://example.com
 *   node tools/fetch-icon.mjs example.com --name example --force
 *
 * 顺序：页面 <link rel="icon"> → /favicon.ico → DuckDuckGo 图标服务（可用 --service none 关闭）。
 * 找不到时不会伪造图标：页面会自动显示域名首字母方块，你可以手动补图。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ICONS_JS = path.join(ROOT, "data", "icons.js");
const ICON_DIR = path.join(ROOT, "assets", "icons");
const START = "/* @icons:start */";
const END = "/* @icons:end */";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";

const args = process.argv.slice(2);
function option(name, fallback = "") {
  const index = args.indexOf("--" + name);
  if (index === -1) return fallback;
  const value = args[index + 1];
  return value && !value.startsWith("--") ? value : fallback;
}
function flag(name) {
  return args.includes("--" + name);
}
function fail(message) {
  console.error("错误：" + message);
  process.exit(2);
}

const input = args.find((value) => !value.startsWith("--") && args[args.indexOf(value) - 1] !== "--name");
if (!input) fail("用法：node tools/fetch-icon.mjs https://example.com [--name example] [--force]");

let pageUrl;
try {
  pageUrl = new URL(/^https?:\/\//i.test(input) ? input : "https://" + input);
} catch {
  fail("网址无效：" + input);
}
const host = pageUrl.hostname.toLowerCase().replace(/^www\./, "");

if (!fs.existsSync(ICONS_JS)) fail("找不到 data/icons.js");
const iconsText = fs.readFileSync(ICONS_JS, "utf8");
if (!iconsText.includes(START) || !iconsText.includes(END)) fail("data/icons.js 缺少图标标记。");

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(iconsText, sandbox, { filename: "data/icons.js" });
const iconMap = sandbox.window.WHUPT_ICONS || {};

if (iconMap[host] && !flag("force")) {
  console.log("已存在图标映射：" + host + " -> " + iconMap[host]);
  console.log("如需重新抓取，加 --force。");
  process.exit(0);
}

function detectExtension(buffer) {
  if (buffer.length >= 4 && buffer[0] === 0 && buffer[1] === 0 && buffer[2] === 1 && buffer[3] === 0) return "ico";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8) return "jpg";
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP") return "webp";
  const head = buffer.subarray(0, 2048).toString("utf8").trim().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "svg";
  return "";
}

async function download(url) {
  const response = await fetch(url, {
    redirect: "follow",
    headers: { "user-agent": UA, accept: "image/*,*/*;q=0.8" },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) throw new Error("空文件");
  if (buffer.length > 500 * 1024) throw new Error("文件过大（" + Math.round(buffer.length / 1024) + " KB）");
  const extension = detectExtension(buffer);
  if (!extension) throw new Error("返回内容不是图片（" + (response.headers.get("content-type") || "未知类型") + "）");
  return { buffer, extension, contentType: response.headers.get("content-type") || "" };
}

function iconLinksFromHtml(html, base) {
  const urls = [];
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const rel = (tag.match(/\brel\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
    if (!/icon/i.test(rel)) continue;
    const href = (tag.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (!href || /^data:/i.test(href)) continue;
    try {
      const absolute = new URL(href, base);
      if (absolute.protocol === "http:" || absolute.protocol === "https:") urls.push(absolute.toString());
    } catch { /* 忽略坏链接 */ }
  }
  try {
    urls.push(new URL("/favicon.ico", base).toString());
  } catch { /* 忽略 */ }
  return [...new Set(urls)];
}

console.log("站点：" + host);
console.log("页面：" + pageUrl.toString());

let candidates = [];
try {
  const response = await fetch(pageUrl, {
    redirect: "follow",
    headers: { "user-agent": UA, accept: "text/html,*/*;q=0.8" },
    signal: AbortSignal.timeout(15000)
  });
  if (response.ok) {
    const html = await response.text();
    candidates = iconLinksFromHtml(html, response.url || pageUrl.toString());
  } else {
    console.warn("页面返回 HTTP " + response.status + "，仍尝试 /favicon.ico。");
  }
} catch (error) {
  console.warn("读取页面失败：" + error.message + "，仍尝试 /favicon.ico。");
}
if (!candidates.length) {
  candidates = [new URL("/favicon.ico", pageUrl).toString()];
}
if (option("service", "duckduckgo") !== "none") {
  candidates.push("https://icons.duckduckgo.com/ip3/" + host + ".ico");
}

let found = null;
for (const candidate of candidates) {
  try {
    const result = await download(candidate);
    found = { ...result, source: candidate };
    console.log("✓ 命中：" + candidate + "（" + result.extension + "，" + Math.round(result.buffer.length / 1024) + " KB）");
    break;
  } catch (error) {
    console.log("  跳过 " + candidate + "：" + error.message);
  }
}

if (!found) {
  console.error("\n没有自动找到可用图标。");
  console.error("请手动保存一张 48×48 左右的 PNG/WebP/SVG 到 assets/icons/，");
  console.error("然后在 data/icons.js 里加一行：\"" + host + "\": \"assets/icons/你的文件名\"");
  process.exit(2);
}

const rawName = option("name") || host.replace(/[^a-z0-9]+/g, "-");
const name = rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "site";
fs.mkdirSync(ICON_DIR, { recursive: true });
const relative = "assets/icons/" + name + "." + found.extension;
const destination = path.join(ROOT, relative);
if (fs.existsSync(destination) && !flag("force")) {
  console.log("文件已存在，直接复用：" + relative);
} else {
  fs.writeFileSync(destination, found.buffer);
  console.log("已保存：" + relative);
}

iconMap[host] = relative;
const entries = Object.keys(iconMap).sort().map((key) => "  " + JSON.stringify(key) + ": " + JSON.stringify(iconMap[key])).join(",\n");
const startIndex = iconsText.indexOf(START) + START.length;
const endIndex = iconsText.indexOf(END);
const next = iconsText.slice(0, startIndex) + "\n" + entries + "\n  " + iconsText.slice(endIndex);
fs.writeFileSync(ICONS_JS, next, "utf8");

console.log("✓ 已写入 data/icons.js：" + host + " -> " + relative);
if (["ico", "png", "jpg"].includes(found.extension) && found.buffer.length > 20 * 1024) {
  console.log("提示：文件较大，可压缩后再用：");
  console.log("  tools\\optimize-icon.cmd " + relative + " " + relative.replace(/\.[^.]+$/, ".webp"));
  console.log("  然后把 data/icons.js 里的路径改成对应的 .webp");
}
