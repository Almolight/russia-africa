#Requires -Version 5.1
# ASCII only. Open the Chrome kiosk against a panel server on the LAN.
param(
  [Parameter(Mandatory = $true)][string]$ServerIp
)

$ErrorActionPreference = "Stop"
$open = Join-Path $PSScriptRoot "open-kiosk.ps1"

$ServerIp = $ServerIp.Trim()
if ($ServerIp -notmatch '^[A-Za-z0-9.\-]+$') {
  throw "Bad server address: $ServerIp"
}

$url = "http://${ServerIp}:5173/"
Write-Host "Waiting for $url"

$ready = $false
for ($i = 0; $i -lt 20; $i++) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) {
      $ready = $true
      break
    }
  } catch { }
  Start-Sleep -Seconds 1
}
if (-not $ready) {
  throw "No panel at $url. On the server PC run start-kiosk.bat, and open-firewall.bat as Administrator."
}

$dir = Join-Path $env:LOCALAPPDATA "RussiaAfricaKiosk"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Set-Content -LiteralPath (Join-Path $dir "server-ip.txt") -Value $ServerIp -Encoding ASCII

& $open -Url $url -Profile "panel"
