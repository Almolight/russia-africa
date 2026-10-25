@echo off
setlocal
call "%~dp0env-path.bat"
cd /d "%~dp0..\.."
title Russia-Africa kiosk IP

set "IP=%~1"
if "%IP%"=="" (
  if exist "%LOCALAPPDATA%\RussiaAfricaKiosk\server-ip.txt" (
    set /p IP=<"%LOCALAPPDATA%\RussiaAfricaKiosk\server-ip.txt"
  )
)
if "%IP%"=="" (
  echo Server IP, for example 192.168.1.20
  set /p IP=IP: 
)
if "%IP%"=="" (
  echo No IP.
  pause
  exit /b 1
)

echo Opening Chrome kiosk at http://%IP%:5173/
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%PS%" set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-kiosk-ip.ps1" -ServerIp "%IP%"
set ERR=%ERRORLEVEL%
if not "%ERR%"=="0" (
  echo Failed to open kiosk. error %ERR%
  pause
  exit /b %ERR%
)
echo.
echo Panel: http://%IP%:5173/
exit /b 0
