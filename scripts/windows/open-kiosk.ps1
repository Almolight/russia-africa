#Requires -Version 5.1
# ASCII only. One Chrome/Edge kiosk window for the touch panel.
param(
  [Parameter(Mandatory = $true)][string]$Url,
  [string]$Profile = "panel"
)

function Find-Browser {
  $chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
  if ($chrome) { return @{ Exe = $chrome; Kind = "chrome" } }

  $edge = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
  if ($edge) { return @{ Exe = $edge; Kind = "edge" } }

  $cmd = Get-Command msedge.exe -ErrorAction SilentlyContinue
  if ($cmd) { return @{ Exe = $cmd.Source; Kind = "edge" } }
  throw "No Chrome or Edge found. Install Google Chrome and run install.bat again."
}

function Quote-Arg([string]$s) {
  if ($null -eq $s) { return '""' }
  if ($s -notmatch '[ \t"]') { return $s }
  return '"' + ($s -replace '"', '\"') + '"'
}

$browser = Find-Browser
$dataDir = Join-Path $env:LOCALAPPDATA ("RussiaAfricaKiosk\" + $Profile)

# Kiosk hardening: pinch / overscroll / translate / infobars.
# CSS+JS in the app complement these; flags cut browser chrome gestures.
$flags = New-Object System.Collections.Generic.List[string]
$flags.Add("--user-data-dir=$dataDir")
$flags.Add("--autoplay-policy=no-user-gesture-required")
$flags.Add("--no-first-run")
$flags.Add("--no-default-browser-check")
$flags.Add("--disable-session-crashed-bubble")
$flags.Add("--hide-crash-restore-bubble")
$flags.Add("--disable-infobars")
$flags.Add("--disable-features=TranslateUI,Translate")
$flags.Add("--disable-pinch")
$flags.Add("--overscroll-history-navigation=0")
# Layout stays 1920x1080. The app zooms the shell to the window (x2 on 4K).
# Keep this at 1 so Windows DPI does not stack on that zoom.
$flags.Add("--force-device-scale-factor=1")
$flags.Add("--high-dpi-support=1")
$flags.Add("--kiosk")
$flags.Add("--start-fullscreen")
if ($browser.Kind -eq "edge") {
  $flags.Add("--edge-kiosk-type=fullscreen")
}
$flags.Add($Url)

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $browser.Exe
$psi.UseShellExecute = $true
$psi.Arguments = (($flags | ForEach-Object { Quote-Arg $_ }) -join " ")
[void][System.Diagnostics.Process]::Start($psi)
Write-Host ("Opened {0} {1}" -f $browser.Kind, $Url)
