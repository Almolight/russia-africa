#Requires -Version 5.1
# ASCII only. One hidden preview loop per machine. No console window.
# If the server exits, start it again. A second copy of this script exits immediately.
$ErrorActionPreference = "Continue"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$app = Join-Path $root "block-library"
$env:Path = @(
  "$env:ProgramFiles\nodejs",
  "${env:ProgramFiles(x86)}\nodejs",
  "$env:APPDATA\npm",
  $env:Path
) -join ";"
$log = Join-Path $env:USERPROFILE "russia-africa-server.log"
$bat = Join-Path $PSScriptRoot "run-server.bat"

$mutex = New-Object System.Threading.Mutex($false, "Global\RussiaAfricaPanelLoop")
$owned = $false
try {
  $owned = $mutex.WaitOne(0)
} catch [System.Threading.AbandonedMutexException] {
  $owned = $true
}
if (-not $owned) { exit 0 }

function Write-Log([string]$line) {
  Add-Content -LiteralPath $log -Value $line -Encoding utf8
}

try {
  while ($true) {
    Write-Log ("LOOP {0}" -f (Get-Date).ToString("o"))
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "cmd.exe"
    $psi.Arguments = "/d /c `"`"$bat`"`""
    $psi.WorkingDirectory = $app
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $proc = $null
    try {
      $proc = [System.Diagnostics.Process]::Start($psi)
      $outTask = $proc.StandardOutput.ReadToEndAsync()
      $errTask = $proc.StandardError.ReadToEndAsync()
      $proc.WaitForExit()
      $code = $proc.ExitCode
      $out = $outTask.Result
      $err = $errTask.Result
      if ($out) { Write-Log $out }
      if ($err) { Write-Log $err }
    } catch {
      $code = "start-failed"
      Write-Log ("LOOP-ERROR {0} {1}" -f (Get-Date).ToString("o"), $_.Exception.Message)
    } finally {
      if ($proc) { $proc.Dispose() }
    }
    Write-Log ("EXIT {0} code={1}" -f (Get-Date).ToString("o"), $code)
    Start-Sleep -Seconds 5
  }
} finally {
  $mutex.ReleaseMutex() | Out-Null
  $mutex.Dispose()
}
