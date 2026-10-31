#!/usr/bin/env node
/**
 * 追加一条资料到 data/resources.js（保留原有排版，只改标记区间）。
 *
 * 网页链接：
 *   node tools/add-resource.mjs --title "标题" --url "https://..." --category paper --tags "MLCC,声学"
 *
 * 本地文件：
 *   node tools/add-resource.mjs --title "标题" --file "inbox/报告.pdf" --category paper --tags "综述"
 *   文件会自动复制到 files/，并在资源条目里写相对路径。
 *
 * 可选：--note "补充说明" --icon assets/icons/xxx.webp --id 自定义-id --dry-run
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RESOURCES = path.join(ROOT, "data", "resources.js");
const START = "/* @resources:start */";
const END = "/* @resources:end */";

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
  process.exit(1);
}
function today() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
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
function slugify(value) {
  return String(value)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

if (!fs.existsSync(RESOURCES)) fail("找不到 data/resources.js，请在仓库根目录运行。");
const sourceText = fs.readFileSync(RESOURCES, "utf8");
if (!sourceText.includes(START) || !sourceText.includes(END)) {
  fail("data/resources.js 缺少 " + START + " / " + END + " 标记。");
}

const sandbox = { window: {} };
vm.createContext(sandbox);
try {
  vm.runInContext(sourceText, sandbox, { filename: "data/resources.js", timeout: 2000 });
} catch (error) {
  fail("data/resources.js 语法错误：" + error.message);
}
const data = sandbox.window.WHUPT_DATA;
if (!data || !Array.isArray(data.resources) || !Array.isArray(data.categories)) {
  fail("data/resources.js 没有有效的 WHUPT_DATA。");
}

const title = option("title").trim();
const url = option("url").trim();
const file = option("file").trim();
const note = option("note").trim();
const icon = option("icon").trim();
const customId = option("id").trim();
const categoryInput = option("category").trim();
const tags = option("tags").split(/[,，]/).map((tag) => tag.trim()).filter(Boolean);
const dryRun = flag("dry-run");

if (!title) fail("请用 --title 指定标题。");
if (!categoryInput) fail("请用 --category 指定分类，可选：" + data.categories.map((category) => category.id).join(" / "));
if (Boolean(url) === Boolean(file)) fail("--url 与 --file 必须且只能提供一个。");

const category = data.categories.find((item) => item.id === categoryInput || item.name === categoryInput);
if (!category) fail("分类不存在：" + categoryInput + "；可选：" + data.categories.map((item) => item.id).join(" / "));

let finalUrl = "";
let finalFile = "";
let sourcePath = "";

if (url) {
  if (!normalizeUrl(url)) fail("链接无效：" + url);
  if (!/^https?:\/\//i.test(url)) fail("只支持 http / https 链接。");
  finalUrl = url;
  const duplicated = data.resources.some((resource) => resource.url && normalizeUrl(resource.url) === normalizeUrl(url));
  if (duplicated) fail("这个链接已经在资料库里：" + url);
} else {
  sourcePath = path.resolve(process.cwd(), file);
  if (!fs.existsSync(sourcePath)) fail("文件不存在：" + sourcePath);
  if (!fs.statSync(sourcePath).isFile()) fail("不是文件：" + sourcePath);

  const extension = path.extname(sourcePath).toLowerCase();
  if (!extension) fail("文件没有扩展名，无法判断类型。");
  const relative = path.relative(ROOT, sourcePath).split(path.sep).join("/");

  if (relative.startsWith("files/")) {
    finalFile = relative;
  } else {
    const base = slugify(path.basename(sourcePath, extension)) || ("file-" + today().replace(/-/g, ""));
    let candidate = "files/" + base + extension;
    let counter = 2;
    while (fs.existsSync(path.join(ROOT, candidate))) {
      candidate = "files/" + base + "-" + counter + extension;
      counter += 1;
    }
    finalFile = candidate;
    if (!dryRun) {
      fs.mkdirSync(path.join(ROOT, "files"), { recursive: true });
      fs.copyFileSync(sourcePath, path.join(ROOT, finalFile));
    }
  }

  if (data.resources.some((resource) => resource.file === finalFile)) {
    fail("这个文件已经在资料库里：" + finalFile);
  }
}

const ids = new Set(data.resources.map((resource) => resource.id));
let id = customId;
if (id) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) fail("--id 只能使用小写字母、数字和连字符。");
  if (ids.has(id)) fail("id 已存在：" + id);
} else {
  const date = today().replace(/-/g, "");
  let counter = 1;
  do {
    id = "res-" + date + "-" + String(counter).padStart(2, "0");
    counter += 1;
  } while (ids.has(id));
}

if (icon && !fs.existsSync(path.resolve(ROOT, icon))) fail("图标不存在：" + icon);

const entry = {
  id,
  title,
  ...(finalUrl ? { url: finalUrl } : { file: finalFile }),
  category: category.id,
  ...(tags.length ? { tags } : {}),
  ...(note ? { note } : {}),
  ...(icon ? { icon } : {}),
  added: today()
};

console.log("");
console.log("准备添加：");
console.log("  " + JSON.stringify(entry));
if (finalFile && sourcePath) console.log("  复制：" + path.relative(ROOT, sourcePath) + " -> " + finalFile);
if (dryRun) {
  console.log("\n--dry-run：未写入文件。");
  process.exit(0);
}

data.resources.push(entry);
const body = data.resources.map((resource) => "    " + JSON.stringify(resource) + ",").join("\n");
const startIndex = sourceText.indexOf(START) + START.length;
const endIndex = sourceText.indexOf(END);
let next = sourceText.slice(0, startIndex) + "\n" + body + "\n    " + sourceText.slice(endIndex);
next = next.replace(/updated:\s*"[^"]*"/, 'updated: "' + today() + '"');
fs.writeFileSync(RESOURCES, next, "utf8");

console.log("\n✓ 已写入 data/resources.js（id: " + id + "）");
console.log("下一步：");
console.log("  node tools/check.mjs");
console.log("  tools\\serve.cmd");
