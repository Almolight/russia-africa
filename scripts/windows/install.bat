@echo off
setlocal
call "%~dp0env-path.bat"
cd /d "%~dp0..\.."
title Russia-Africa install
echo.
echo  Russia-Africa panel: Node, Chrome, dependencies, build
echo  Folder: %CD%
echo.
set "PS=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%PS%" set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
set ERR=%ERRORLEVEL%
echo.
if not "%ERR%"=="0" (
  echo INSTALL FAILED  error %ERR%
  pause
  exit /b %ERR%
)
echo INSTALL OK
echo Next: start-kiosk.bat
pause
exit /b 0
