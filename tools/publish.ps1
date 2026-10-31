# WHUPT 发布：校验 → 提交 →（可选）推送
# 用法：
#   tools\publish.cmd -Message "新增 xxx"            # 只提交
#   tools\publish.cmd -Message "新增 xxx" -Push       # 提交并推送（会二次确认）
#   tools\publish.cmd -Message "新增 xxx" -Push -Yes  # 自动化流程中跳过确认
[CmdletBinding()]
param(
  [string]$Message = "",
  [switch]$Push,
  [switch]$Yes
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $Message) {
  $Message = "更新资料库 " + (Get-Date -Format "yyyy-MM-dd HH:mm")
}

Write-Host "1/3 校验数据与资源..." -ForegroundColor Cyan
node tools/check.mjs
if ($LASTEXITCODE -ne 0) {
  throw "校验未通过，已停止发布。"
}

Write-Host "2/3 提交到本地 Git..." -ForegroundColor Cyan
$changes = git status --porcelain
if (-not $changes) {
  Write-Host "没有需要提交的改动。" -ForegroundColor Yellow
  if ($Push) { Write-Host "跳过推送。" }
  exit 0
}

git add -A
git commit -m $Message
if ($LASTEXITCODE -ne 0) {
  throw "git commit 失败。"
}

if (-not $Push) {
  Write-Host ""
  Write-Host "已提交到本地。预览确认后运行：git push origin HEAD" -ForegroundColor Green
  exit 0
}

Write-Host "3/3 推送到 origin..." -ForegroundColor Cyan
if (-not $Yes) {
  $answer = Read-Host "已本地预览并确认无误？输入 y 继续推送"
  if ($answer -notmatch '^[yY]') {
    Write-Host "已取消推送，提交仍保留在本地。" -ForegroundColor Yellow
    exit 1
  }
}

git push origin HEAD
if ($LASTEXITCODE -ne 0) {
  throw "git push 失败。请检查 SSH key / 网络后重试：git push origin HEAD"
}

Write-Host ""
Write-Host "✓ 已推送。若使用 GitHub Pages，通常 1 分钟内生效。" -ForegroundColor Green
