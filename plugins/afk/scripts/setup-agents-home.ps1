# Idempotent: %USERPROFILE%\.agents\plugins home + optional Cursor / Claude harness links.
# Usage: .\setup-agents-home.ps1 [-Cursor] [-Claude] [-Both] [-AiConfigsRoot <path>]
param(
  [switch]$Cursor,
  [switch]$Claude,
  [switch]$Both,
  [string]$AiConfigsRoot = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ($Both) {
  $Cursor = $true
  $Claude = $true
}
if (-not $Cursor -and -not $Claude) {
  $Cursor = $true
  $Claude = $true
}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $AiConfigsRoot) {
  $AiConfigsRoot = (Resolve-Path (Join-Path $ScriptDir "..\..\..")).Path
}

$AfkSrc = (Resolve-Path (Join-Path $AiConfigsRoot "plugins\afk")).Path
$AgentsPlugins = Join-Path $env:USERPROFILE ".agents\plugins"
$AfkLink = Join-Path $AgentsPlugins "afk"
$CursorLocal = Join-Path $env:USERPROFILE ".cursor\plugins\local"

function Test-SameTarget([string]$LinkPath, [string]$ExpectedDir) {
  if (-not (Test-Path -LiteralPath $LinkPath)) { return $false }
  $item = Get-Item -LiteralPath $LinkPath -Force
  if ($item.LinkType -eq $null -and -not $item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) {
    return $false
  }
  $resolved = (Resolve-Path -LiteralPath $LinkPath).Path
  $expected = (Resolve-Path -LiteralPath $ExpectedDir).Path
  return ($resolved.TrimEnd('\') -eq $expected.TrimEnd('\'))
}

function Ensure-DirectoryJunction([string]$Link, [string]$Target) {
  if (Test-SameTarget $Link $Target) {
    Write-Host "ok: $Link already points at $Target"
    return
  }
  if (Test-Path -LiteralPath $Link) {
    throw "$Link exists and does not point at $Target — move it aside, then re-run."
  }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Link) | Out-Null
  cmd.exe /c mklink /J "$Link" "$Target" | Out-Null
  Write-Host "junction $Link -> $Target"
}

function Ensure-AfkLink {
  New-Item -ItemType Directory -Force -Path $AgentsPlugins | Out-Null
  Ensure-DirectoryJunction -Link $AfkLink -Target $AfkSrc
}

function Move-CursorLocalIntoAgents {
  if (-not (Test-Path -LiteralPath $CursorLocal)) { return }
  $item = Get-Item -LiteralPath $CursorLocal -Force
  if ($item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) { return }

  New-Item -ItemType Directory -Force -Path $AgentsPlugins | Out-Null
  Get-ChildItem -LiteralPath $CursorLocal -Force | ForEach-Object {
    $dest = Join-Path $AgentsPlugins $_.Name
    if (Test-Path -LiteralPath $dest) {
      Write-Host "skip: $($_.Name) already exists under $AgentsPlugins"
      return
    }
    Move-Item -LiteralPath $_.FullName -Destination $dest
    Write-Host "migrated $($_.Name) -> $dest"
  }
  $stamp = Get-Date -Format "yyyyMMddHHmmss"
  $backup = "$CursorLocal.migrated.$stamp"
  Move-Item -LiteralPath $CursorLocal -Destination $backup
  Write-Host "renamed former $CursorLocal to $backup"
}

function Setup-CursorHarness {
  Ensure-AfkLink
  Move-CursorLocalIntoAgents
  Ensure-DirectoryJunction -Link $CursorLocal -Target $AgentsPlugins
  Write-Host "Restart Cursor or reload the window, then run /setup-afk once."
}

function Setup-ClaudeProfile {
  Ensure-AfkLink
  $begin = "# BEGIN setup-agents-home (afk)"
  $end = "# END setup-agents-home (afk)"
  if (-not (Test-Path -LiteralPath $PROFILE)) {
    New-Item -ItemType File -Force -Path $PROFILE | Out-Null
  }
  $content = Get-Content -LiteralPath $PROFILE -Raw -ErrorAction SilentlyContinue
  if ($content -and $content.Contains($begin)) {
    Write-Host "ok: Claude profile block already in $PROFILE"
    return
  }
  $block = @"

$begin
function Invoke-ClaudeWithAfk {
  param([Parameter(ValueFromRemainingArguments = `$true)][object[]]`$Args)
  `$afkDir = Join-Path `$env:USERPROFILE '.agents\plugins\afk'
  & claude --plugin-dir `$afkDir @Args
}
Set-Alias -Name claude-afk -Value Invoke-ClaudeWithAfk -Scope Global
$end
"@
  Add-Content -LiteralPath $PROFILE -Value $block
  Write-Host "appended claude-afk to $PROFILE (restart PowerShell or dot-source the profile)"
}

Ensure-AfkLink

if ($Cursor) {
  Setup-CursorHarness
}

if ($Claude) {
  Setup-ClaudeProfile
}

Write-Host "done: machine plugins live under $AgentsPlugins (git pull in ai-configs updates the afk junction)."