@echo off
setlocal
call "%~dp0env-path.bat"
cd /d "%~dp0..\..\block-library"
title Russia-Africa dev

where npm >nul 2>&1
if errorlevel 1 (
  echo npm not found. Run install.bat first.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo node_modules missing. Run install.bat first.
  pause
  exit /b 1
)

echo Panel dev  http://127.0.0.1:5173/
echo.
call npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
pause
