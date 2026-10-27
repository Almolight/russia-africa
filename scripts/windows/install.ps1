#Requires -Version 5.1
# ASCII only so Windows PowerShell 5.1 (system ANSI) never mangles this file.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$NodeMajorMin = 20
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$AppRoot = Join-Path $RepoRoot "block-library"
Set-Location $RepoRoot

Get-ChildItem -LiteralPath $PSScriptRoot -Filter "*.ps1" -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue

function Write-Step([string]$msg) {
  Write-Host ""
  Write-Host "==> $msg" -ForegroundColor Cyan
}

function Refresh-Path {
  $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
  $user = [Environment]::GetEnvironmentVariable("Path", "User")
  $extra = @(
    "${env:ProgramFiles}\nodejs",
    "${env:ProgramFiles(x86)}\nodejs",
    (Join-Path $env:APPDATA "npm")
  ) -join ";"
  $env:Path = "$extra;$machine;$user"
}

function Get-NodeMajor {
  Refresh-Path
  $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
  if (-not $cmd) { $cmd = Get-Command node -ErrorAction SilentlyContinue }
  if (-not $cmd) { return $null }
  try {
    $raw = (& node -p "process.versions.node" 2>$null)
    if (-not $raw) { return $null }
    return [int](($raw.ToString().Trim()).Split(".")[0])
  } catch {
    return $null
  }
}

function Install-WithWinget([string]$id, [switch]$Force, [string]$Scope = "") {
  $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
  if (-not $winget) { return $false }
  $extra = ""
  if ($Force) { $extra += " --force" }
  if ($Scope) { $extra += " --scope $Scope" }
  Write-Host "winget install $id$extra"
  cmd.exe /c "winget install --id $id -e --accept-package-agreements --accept-source-agreements --disable-interactivity$extra"
  Write-Host "winget exit $LASTEXITCODE"
  Refresh-Path
  return $true
}

function Get-ChromeExe {
  return @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
}

function Wait-ChromeExe([int]$seconds = 45) {
  $deadline = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $deadline) {
    $exe = Get-ChromeExe
    if ($exe) { return $exe }
    Start-Sleep -Seconds 2
  }
  return Get-ChromeExe
}

function Install-ChromePerUser {
  Write-Host "Downloading Chrome per-user installer (no admin)..."
  $url = "https://dl.google.com/chrome/install/latest/chrome_installer.exe"
  $out = Join-Path $env:TEMP "chrome_installer.exe"
  Write-Host "GET $url"
  Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing
  Write-Host "Running chrome_installer.exe /silent /install ..."
  $p = Start-Process -FilePath $out -ArgumentList "/silent","/install" -Wait -PassThru
  Write-Host "chrome_installer exit $($p.ExitCode)"
  return Wait-ChromeExe 60
}

function Install-ChromeFromMsi {
  Write-Host "Downloading Google Chrome enterprise MSI..."
  $msi = if ([Environment]::Is64BitOperatingSystem) {
    "googlechromestandaloneenterprise64.msi"
  } else {
    "googlechromestandaloneenterprise.msi"
  }
  $url = "https://dl.google.com/dl/chrome/install/$msi"
  $out = Join-Path $env:TEMP $msi
  Write-Host "GET $url"
  Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing
  Write-Host "Installing $msi quietly..."
  $msiArgs = "/i `"$out`" /qn /norestart"
  if (-not (Test-IsAdmin)) {
    throw "Chrome MSI needs Administrator. Right-click install.bat -> Run as administrator, or install Chrome from https://www.google.com/chrome/ and run install.bat again."
  }
  $p = Start-Process -FilePath "msiexec.exe" -ArgumentList $msiArgs -Wait -PassThru
  if ($p.ExitCode -ne 0 -and $p.ExitCode -ne 3010) {
    throw "Chrome msiexec exit $($p.ExitCode). Install Google Chrome from https://www.google.com/chrome/ and run install.bat again."
  }
  return Wait-ChromeExe 30
}

function Test-IsAdmin {
  $p = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  return $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Install-NodeFromMsi {
  Write-Host "Downloading Node.js LTS MSI..."
  $index = Invoke-RestMethod -Uri "https://nodejs.org/dist/index.json" -UseBasicParsing
  $lts = $index | Where-Object { $_.lts } | Select-Object -First 1
  if (-not $lts) { throw "Could not resolve Node.js LTS from nodejs.org (need internet)." }
  $ver = $lts.version
  $arch = if ([Environment]::Is64BitOperatingSystem) { "x64" } else { "x86" }
  $msi = "node-$ver-$arch.msi"
  $url = "https://nodejs.org/dist/$ver/$msi"
  $out = Join-Path $env:TEMP $msi
  Write-Host "GET $url"
  Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing
  Write-Host "Installing $msi (UAC may appear)..."
  $msiArgs = "/i `"$out`" /qn /norestart"
  if (Test-IsAdmin) {
    $p = Start-Process -FilePath "msiexec.exe" -ArgumentList $msiArgs -Wait -PassThru
  } else {
    $p = Start-Process -FilePath "msiexec.exe" -ArgumentList $msiArgs -Wait -PassThru -Verb RunAs
  }
  if ($p.ExitCode -ne 0 -and $p.ExitCode -ne 3010) {
    throw "msiexec exit $($p.ExitCode). Install Node.js $NodeMajorMin+ from https://nodejs.org and run install.bat again."
  }
  Refresh-Path
}

function Ensure-Node {
  Write-Step "Node.js >= $NodeMajorMin"
  Refresh-Path
  $major = Get-NodeMajor
  if ($major -ge $NodeMajorMin) {
    Write-Host "OK node $(node -v)"
    return
  }
  if ($major) { Write-Host "Found node v$major, need >= $NodeMajorMin" }
  [void](Install-WithWinget "OpenJS.NodeJS.LTS")
  Refresh-Path
  $major = Get-NodeMajor
  if ($major -ge $NodeMajorMin) {
    Write-Host "OK node $(node -v)"
    return
  }
  Write-Host "winget skipped or failed, using nodejs.org MSI"
  Install-NodeFromMsi
  Refresh-Path
  $major = Get-NodeMajor
  if ($major -lt $NodeMajorMin) {
    throw "Node.js still not on PATH. Close this window, open a new one, run install.bat again."
  }
  Write-Host "OK node $(node -v)"
}

function Ensure-Chrome {
  Write-Step "Google Chrome (required, force install)"
  $chrome = Get-ChromeExe
  if ($chrome) {
    Write-Host "Chrome already present: $chrome"
  }

  Write-Host "Forcing Chrome via winget (user scope)..."
  [void](Install-WithWinget "Google.Chrome" -Force -Scope "user")
  $chrome = Wait-ChromeExe 20
  if ($chrome) {
    Write-Host "OK $chrome"
    return
  }

  if (Test-IsAdmin) {
    Write-Host "Forcing Chrome via winget (machine scope)..."
    [void](Install-WithWinget "Google.Chrome" -Force -Scope "machine")
    $chrome = Wait-ChromeExe 20
    if ($chrome) {
      Write-Host "OK $chrome"
      return
    }
  }

  Write-Host "winget did not leave chrome.exe, trying per-user installer..."
  $chrome = Install-ChromePerUser
  if ($chrome) {
    Write-Host "OK $chrome"
    return
  }

  if (Test-IsAdmin) {
    Write-Host "Per-user installer failed, trying enterprise MSI..."
    $chrome = Install-ChromeFromMsi
    if ($chrome) {
      Write-Host "OK $chrome"
      return
    }
  }

  throw "Google Chrome is required but was not installed. Open https://www.google.com/chrome/ , install Chrome, then run install.bat again. Or right-click install.bat -> Run as administrator."
}

function Get-PanelPids {
  $ids = New-Object System.Collections.Generic.List[int]
  try {
    Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
      if ($_.OwningProcess -gt 4) { $ids.Add([int]$_.OwningProcess) }
    }
  } catch {}
  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | ForEach-Object {
    $cl = [string]$_.CommandLine
    $id = [int]$_.ProcessId
    if ($id -le 4 -or -not $cl) { return }
    $hit = ($cl -match 'ensure-server\.ps1') -or
           ($cl -match 'run-server\.bat') -or
           ($cl -match 'russia-africa-panel') -or
           ($cl -match 'vite' -and $cl -match '5173') -or
           ($cl -match 'block-library' -and $cl -match 'preview')
    if ($hit) { $ids.Add($id) }
  }
  return @($ids | Select-Object -Unique)
}

function Stop-PanelServer {
  Write-Step "Stopping panel server (unlocks node_modules for npm)"
  $stopped = $false
  for ($round = 1; $round -le 4; $round++) {
    $list = @(Get-PanelPids)
    if ($list.Count -eq 0) { break }
    Write-Host "Stopping $($list.Count) process(es), round $round..."
    foreach ($id in $list) {
      try {
        Stop-Process -Id $id -Force -ErrorAction Stop
        $stopped = $true
        Write-Host "stopped pid $id"
      } catch {}
    }
    Start-Sleep -Seconds 2
  }
  if ($stopped) { Start-Sleep -Seconds 1 } else { Write-Host "No panel server process found." }
}

function Install-Deps {
  Write-Step "npm ci"
  Set-Location $AppRoot
  $lock = Join-Path $AppRoot "package-lock.json"
  $ok = $false
  for ($i = 1; $i -le 3 -and -not $ok; $i++) {
    Write-Host "npm ci try $i/3..."
    if (Test-Path -LiteralPath $lock) {
      cmd.exe /c "npm ci"
      if ($LASTEXITCODE -ne 0) {
        Write-Host "npm ci failed (file in use?). Stopping server and retrying..."
        Stop-PanelServer
        cmd.exe /c "npm ci"
      }
      if ($LASTEXITCODE -ne 0) {
        Write-Host "npm ci failed, retrying npm install..."
        cmd.exe /c "npm install"
      }
    } else {
      cmd.exe /c "npm install"
    }
    if ($LASTEXITCODE -eq 0) { $ok = $true } else {
      Write-Host "npm install failed (network?). Waiting 5s..."
      Start-Sleep -Seconds 5
    }
  }
  if (-not $ok) { throw "npm install failed after retries. Close the kiosk/Chrome, then run install.bat again." }
}

function Build-App {
  Write-Step "npm run build"
  Set-Location $AppRoot
  cmd.exe /c "npm run build"
  if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }
  $index = Join-Path $AppRoot "dist\index.html"
  if (-not (Test-Path -LiteralPath $index)) {
    throw "Build finished but dist\index.html is missing."
  }
}

Write-Host "Russia-Africa panel setup"
Write-Host "Repo: $RepoRoot"
if (-not (Test-Path -LiteralPath (Join-Path $AppRoot "package.json"))) {
  throw "block-library\package.json not found. Copy the project folder and run install.bat from its root."
}

Ensure-Node
Ensure-Chrome
Stop-PanelServer
Install-Deps
Build-App

Write-Step "Done"
Write-Host ""
Write-Host "This PC runs the touch panel."
Write-Host "  start-kiosk.bat    http://127.0.0.1:5173/"
Write-Host "  start-dev.bat"
Write-Host ""
