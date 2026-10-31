#!/usr/bin/env node
/**
 * 检查 WHUPT 数据与静态资源。
 *
 *   node tools/check.mjs
 *
 * 退出码 1 表示有错误（会阻止发布）；警告不影响退出码。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warnings = [];
const info = [];

const abs = (rel) => path.resolve(ROOT, rel);
const exists = (rel) => fs.existsSync(abs(rel));
const relOf = (full) => path.relative(ROOT, full).split(path.sep).join("/");
const addError = (message) => errors.push(message);
const addWarning = (message) => warnings.push(message);

function loadWindowScript(rel, key) {
  if (!exists(rel)) {
    addError("缺少文件：" + rel);
    return null;
  }
  const code = fs.readFileSync(abs(rel), "utf8");
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  try {
    vm.runInContext(code, sandbox, { filename: rel, timeout: 2000 });
  } catch (error) {
    addError(rel + " 语法错误：" + error.message);
    return null;
  }
  return sandbox.window[key] || null;
}

function isInsideRoot(rel) {
  const full = path.resolve(ROOT, rel);
  return full === ROOT || full.startsWith(ROOT + path.sep);
}

function checkLocalFile(rel, label) {
  if (typeof rel !== "string" || !rel.trim()) {
    addError(label + "：路径为空");
    return;
  }
  if (path.isAbsolute(rel)) {
    addError(label + "：必须使用相对路径，" + rel);
    return;
  }
  if (!isInsideRoot(rel)) {
    addError(label + "：路径越出仓库，" + rel);
    return;
  }
  if (!exists(rel)) {
    addError(label + "：文件不存在，" + rel);
  }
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

function normalizeHost(value) {
  try {
    return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/* ---------- 数据 ---------- */
const data = loadWindowScript("data/resources.js", "WHUPT_DATA");
const topicsData = loadWindowScript("data/topics.js", "WHUPT_TOPICS");
const icons = loadWindowScript("data/icons.js", "WHUPT_ICONS") || {};

const categories = data && Array.isArray(data.categories) ? data.categories : [];
const resources = data && Array.isArray(data.resources) ? data.resources : [];
const topics = topicsData && Array.isArray(topicsData.topics) ? topicsData.topics : [];

if (!data) addError("data/resources.js 没有导出 window.WHUPT_DATA");
if (!topicsData) addError("data/topics.js 没有导出 window.WHUPT_TOPICS");

if (!categories.length) addError("categories 为空");
if (!resources.length) addWarning("resources 为空");

const categoryIds = new Set();
categories.forEach((category, index) => {
  const label = "categories[" + index + "]";
  if (!category || typeof category !== "object") {
    addError(label + " 不是对象");
    return;
  }
  if (!category.id || typeof category.id !== "string") addError(label + " 缺少 id");
  if (!category.name) addError(label + " 缺少 name");
  if (category.id && categoryIds.has(category.id)) addError("分类 id 重复：" + category.id);
  if (category.id) categoryIds.add(category.id);
});

const resourceIds = new Set();
const urls = new Set();
const files = new Set();
const hostUsage = new Map();
const allowedStatus = new Set(["todo", "doing", "done"]);
const allowedLevels = new Set(["高", "中", "低"]);

resources.forEach((resource, index) => {
  const label = "resources[" + index + "]" + (resource && resource.id ? " (" + resource.id + ")" : "");
  if (!resource || typeof resource !== "object") {
    addError(label + " 不是对象");
    return;
  }
  if (!resource.id) addError(label + " 缺少 id");
  else if (!/^[a-z0-9][a-z0-9-]*$/.test(resource.id)) addWarning(label + " 的 id 建议只用小写字母、数字和连字符");
  if (resource.id && resourceIds.has(resource.id)) addError("资料 id 重复：" + resource.id);
  if (resource.id) resourceIds.add(resource.id);

  if (!resource.title) addError(label + " 缺少 title");
  if (!resource.category) addError(label + " 缺少 category");
  else if (!categoryIds.has(resource.category)) addError(label + " 的 category 不存在：" + resource.category);

  const hasUrl = typeof resource.url === "string" && resource.url.trim() !== "";
  const hasFile = typeof resource.file === "string" && resource.file.trim() !== "";
  if (hasUrl === hasFile) addError(label + " 必须且只能填写 url 或 file 之一");

  if (hasUrl) {
    const normalized = normalizeUrl(resource.url);
    if (!normalized) addError(label + " 的 url 无效：" + resource.url);
    else if (urls.has(normalized)) addError(label + " 的 url 重复：" + resource.url);
    else urls.add(normalized);
  }

  if (hasFile) {
    checkLocalFile(resource.file, label + " 的 file");
    const key = resource.file.toLowerCase();
    if (files.has(key)) addError(label + " 的 file 重复：" + resource.file);
    else files.add(key);
    if (!resource.file.startsWith("files/")) addWarning(label + " 的本地文件建议放在 files/ 下：" + resource.file);
  }

  if (resource.tags != null) {
    if (!Array.isArray(resource.tags) || resource.tags.some((tag) => typeof tag !== "string")) {
      addError(label + " 的 tags 必须是字符串数组");
    }
  }

  if (resource.icon) checkLocalFile(resource.icon, label + " 的 icon");

  if (resource.added && !/^\d{4}-\d{2}-\d{2}$/.test(resource.added)) {
    addWarning(label + " 的 added 不是 YYYY-MM-DD：" + resource.added);
  }

  if (hasUrl) {
    const host = normalizeHost(resource.url);
    if (host) hostUsage.set(host, (hostUsage.get(host) || 0) + 1);
  }
});

/* ---------- 图标 ---------- */
Object.entries(icons).forEach(([host, icon]) => {
  if (typeof icon !== "string" || !icon) {
    addError("图标映射 " + host + " 的路径为空");
    return;
  }
  checkLocalFile(icon, "图标 " + host);
  if (!icon.startsWith("assets/icons/")) addWarning("图标 " + host + " 建议放在 assets/icons/ 下");
});

hostUsage.forEach((count, host) => {
  if (!icons[host]) {
    addWarning("缺少站点图标：" + host + "（" + count + " 条资料，将显示字母方块；可运行 node tools/fetch-icon.mjs https://" + host + "）");
  }
});

/* ---------- 技术点 ---------- */
const topicIds = new Set();
topics.forEach((topic, index) => {
  const label = "topics[" + index + "]" + (topic && topic.id ? " (" + topic.id + ")" : "");
  if (!topic || typeof topic !== "object") {
    addError(label + " 不是对象");
    return;
  }
  if (!topic.id) addError(label + " 缺少 id");
  else if (topicIds.has(topic.id)) addError("技术点 id 重复：" + topic.id);
  else topicIds.add(topic.id);
  if (!topic.title) addError(label + " 缺少 title");
  if (!allowedStatus.has(topic.status)) addError(label + " 的 status 必须是 todo / doing / done");
  if (!topic.scope) addError(label + " 缺少 scope（包括什么）");
  if (!topic.difference) addError(label + " 缺少 difference（与现有资料的区别）");
  if (topic.level && !allowedLevels.has(topic.level)) addWarning(label + " 的 level 建议为 高 / 中 / 低");
  if (topic.related != null) {
    if (!Array.isArray(topic.related)) addError(label + " 的 related 必须是数组");
    else topic.related.forEach((id) => {
      if (!resourceIds.has(id)) addError(label + " 关联了不存在的资料 id：" + id);
    });
  }
});

/* ---------- 页面引用 ---------- */
if (!exists("index.html")) {
  addError("缺少 index.html");
} else {
  const html = fs.readFileSync(abs("index.html"), "utf8");
  ["assets/css/app.css", "assets/js/app.js", "data/icons.js", "data/resources.js", "data/topics.js", "favicon.svg"].forEach((file) => {
    if (!html.includes(file)) addWarning("index.html 未引用 " + file);
  });
  if (/\s(?:src|href)="\/(?!\/)/.test(html)) {
    addError("index.html 使用了根路径（以 / 开头）。GitHub Pages 项目站点会 404，请改为相对路径。");
  }
  const assetPattern = /<(script|img)[^>]+src="(https?:\/\/[^"]+)"|<link[^>]+href="(https?:\/\/[^"]+)"/gi;
  let match;
  while ((match = assetPattern.exec(html))) {
    addWarning("index.html 引用了外部资源（国内网络可能不稳定）：" + (match[2] || match[3]));
  }
}

if (exists("assets/css/app.css")) {
  const css = fs.readFileSync(abs("assets/css/app.css"), "utf8");
  if (/@import\s+url\(/.test(css)) addWarning("CSS 使用了 @import，会拖慢首屏");
  const remote = css.match(/url\(\s*["']?(https?:\/\/[^)"']+)/gi);
  if (remote) addWarning("CSS 引用了外部资源：" + remote.join(", "));
}

/* ---------- 文件本身 ---------- */
[["data/resources.js", "@resources:start"], ["data/topics.js", "@topics:start"], ["data/icons.js", "@icons:start"]].forEach(([file, marker]) => {
  if (exists(file) && !fs.readFileSync(abs(file), "utf8").includes(marker)) {
    addWarning(file + " 缺少 " + marker + " 标记，自动化脚本可能无法追加内容");
  }
});

/* ---------- 汇总 ---------- */
const imageBytes = fs.existsSync(abs("assets/icons"))
  ? fs.readdirSync(abs("assets/icons")).filter((name) => /\.(webp|png|svg|ico|jpg)$/i.test(name))
      .reduce((sum, name) => sum + fs.statSync(path.join(abs("assets/icons"), name)).size, 0)
  : 0;

const statusCounts = topics.reduce((acc, topic) => {
  acc[topic.status] = (acc[topic.status] || 0) + 1;
  return acc;
}, {});

info.push("资料 " + resources.length + " 条 / 分类 " + categories.length + " 个");
info.push("技术点 " + topics.length + " 个（待补充 " + (statusCounts.todo || 0) + "，整理中 " + (statusCounts.doing || 0) + "，已归档 " + (statusCounts.done || 0) + "）");
info.push("图标 " + Object.keys(icons).length + " 个，文件合计 " + (imageBytes / 1024).toFixed(1) + " KB");
info.push("本地文件 " + resources.filter((resource) => resource && resource.file).length + " 个");

console.log("");
info.forEach((line) => console.log("  " + line));
console.log("");

if (warnings.length) {
  console.log("警告（" + warnings.length + "）：");
  warnings.forEach((message) => console.log("  - " + message));
  console.log("");
}

if (errors.length) {
  console.log("错误（" + errors.length + "）：");
  errors.forEach((message) => console.log("  x " + message));
  console.log("\n校验失败，请修正后再发布。");
  process.exit(1);
}

console.log("✓ 校验通过。");
