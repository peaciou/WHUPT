# 图标压缩（调用 tools/optimize-icon.py，需要 Pillow）
# 用法：tools\optimize-icon.cmd 输入.png 输出.webp -Size 48
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [Parameter(Mandatory = $true)][string]$Destination,
  [int]$Size = 48,
  [int]$Padding = 2
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$candidates = @()
foreach ($name in @("python", "python3", "py")) {
  $commands = Get-Command $name -All -ErrorAction SilentlyContinue
  foreach ($command in $commands) {
    if ($command.Source -and $command.Source -notlike "*\WindowsApps\*") {
      $candidates += $command.Source
    }
  }
}

$python = $null
foreach ($candidate in ($candidates | Select-Object -Unique)) {
  try {
    & $candidate --version *> $null
    if ($LASTEXITCODE -eq 0) { $python = $candidate; break }
  } catch { }
}

if (-not $python) {
  throw "没有找到可用的 Python。请安装 Python 3 并执行 pip install pillow。"
}

& $python (Join-Path $root "tools\optimize-icon.py") $Source $Destination --size $Size --padding $Padding
exit $LASTEXITCODE
