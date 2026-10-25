@echo off
setlocal EnableDelayedExpansion
call "%~dp0env-path.bat"
cd /d "%~dp0..\.."
title Russia-Africa kiosk

where npm >nul 2>&1
if errorlevel 1 (
  echo npm not found. Run install.bat first.
  pause
  exit /b 1
)

if not exist "block-library\dist\index.html" (
  echo Production build missing. Running install...
  call "%~dp0install.bat"
  if errorlevel 1 exit /b 1
  call "%~dp0env-path.bat"
  cd /d "%~dp0..\.."
)

echo Starting panel on port 5173...
wscript //nologo //B "%~dp0ensure-server.vbs"

echo Waiting for server, then opening the panel...
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%PS%" set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-ui.ps1"
if errorlevel 1 (
  echo Failed to open the panel. See %USERPROFILE%\russia-africa-server.log
  pause
  exit /b 1
)
echo.
echo Panel is open at http://127.0.0.1:5173/
exit /b 0
