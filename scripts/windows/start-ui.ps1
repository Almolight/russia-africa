#Requires -Version 5.1
# ASCII only. Wait for the panel, then open one kiosk window.
$ErrorActionPreference = "Stop"
$open = Join-Path $PSScriptRoot "open-kiosk.ps1"

function Wait-Panel {
  $url = "http://127.0.0.1:5173/"
  for ($i = 0; $i -lt 45; $i++) {
    try {
      $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
      if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) { return }
    } catch { }
    Start-Sleep -Seconds 1
  }
  throw "Panel did not become ready at $url. See $env:USERPROFILE\russia-africa-server.log"
}

Wait-Panel
& $open -Url "http://127.0.0.1:5173/" -Profile "panel"
