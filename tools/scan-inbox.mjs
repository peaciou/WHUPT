#!/usr/bin/env node
/**
 * 扫描 inbox/ 里待处理的新资料，列出文件与其中的链接，并和现有资料库对比。
 *
 *   node tools/scan-inbox.mjs
 *   node tools/scan-inbox.mjs --json
 *
 * 只读，不会移动或修改任何文件；用于自动化流程的第一步。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INBOX = path.join(ROOT, "inbox");
const TEXT_EXTENSIONS = new Set([".txt", ".md", ".markdown", ".html", ".htm", ".csv", ".json"]);
const asJson = process.argv.includes("--json");

function loadResources() {
  const file = path.join(ROOT, "data", "resources.js");
  if (!fs.existsSync(file)) return [];
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, "utf8"), sandbox, { filename: "data/resources.js" });
  return (sandbox.window.WHUPT_DATA && sandbox.window.WHUPT_DATA.resources) || [];
}

function walk(directory, depth = 0) {
  if (depth > 3 || !fs.existsSync(directory)) return [];
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    if (depth === 0 && entry.name.toLowerCase() === "readme.md") continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(full, depth + 1));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function readText(file) {
  const buffer = fs.readFileSync(file);
  let text = buffer.toString("utf8");
  if (text.includes("\uFFFD")) {
    try { text = new TextDecoder("gb18030").decode(buffer); } catch { /* 保持 UTF-8 结果 */ }
  }
  return text;
}

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    url.hash = "";
    url.hostname = url.hostname.toLowerCase();
    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function extractUrls(text) {
  const matches = text.match(/https?:\/\/[^\s<>"'）)】\]，。；、]+/gi) || [];
  const cleaned = matches.map((url) => url.replace(/[.,;:!?]+$/, ""));
  return [...new Set(cleaned)];
}

const resources = loadResources();
const existingUrls = new Set(resources.filter((resource) => resource.url).map((resource) => normalizeUrl(resource.url)));
const existingFiles = new Set(resources.filter((resource) => resource.file).map((resource) => resource.file.toLowerCase()));
const files = walk(INBOX);

const result = files.map((file) => {
  const relative = path.relative(ROOT, file).split(path.sep).join("/");
  const extension = path.extname(file).toLowerCase();
  const stat = fs.statSync(file);
  const item = {
    path: relative,
    extension: extension || "(无)",
    size: stat.size,
    modified: stat.mtime.toISOString(),
    links: [],
    newLinks: [],
    knownLinks: []
  };

  if (TEXT_EXTENSIONS.has(extension)) {
    const text = readText(file);
    item.links = extractUrls(text);
    item.newLinks = item.links.filter((url) => !existingUrls.has(normalizeUrl(url)));
    item.knownLinks = item.links.filter((url) => existingUrls.has(normalizeUrl(url)));
  }
  return item;
});

if (asJson) {
  console.log(JSON.stringify({ inbox: path.relative(ROOT, INBOX), files: result, existingFiles: [...existingFiles] }, null, 2));
  process.exit(0);
}

console.log("");
console.log("收件箱：" + path.relative(ROOT, INBOX) + "（" + result.length + " 个文件）");
console.log("");

if (!result.length) {
  console.log("  暂无待处理文件。把 PDF / txt / docx / md 放进 inbox/ 即可。");
  console.log("");
  process.exit(0);
}

for (const item of result) {
  const size = item.size < 1024 ? item.size + " B" : (item.size / 1024).toFixed(1) + " KB";
  console.log("  " + item.path + "  ·  " + size + "  ·  " + item.extension);
  if (!TEXT_EXTENSIONS.has(item.extension)) {
    console.log("    （非文本文件，需读取内容后提炼技术点）");
  } else if (!item.links.length) {
    console.log("    （未发现 http/https 链接）");
  } else {
    console.log("    链接 " + item.links.length + " 个：新 " + item.newLinks.length + "，已在库 " + item.knownLinks.length);
    item.newLinks.forEach((url) => console.log("      [新] " + url));
    item.knownLinks.forEach((url) => console.log("      [已有] " + url));
  }
  if (existingFiles.has(item.path.toLowerCase())) {
    console.log("    [注意] 这个路径已经出现在 resources.js 里");
  }
  console.log("");
}

console.log("下一步：");
console.log('  node tools/add-resource.mjs --title "标题" --url "https://..." --category paper --tags "标签"');
console.log("  或把文件复制进 files/ 后用 --file 添加");
console.log("");
