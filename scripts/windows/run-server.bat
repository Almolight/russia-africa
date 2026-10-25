@echo off
setlocal
call "%~dp0env-path.bat"
cd /d "%~dp0..\..\block-library"
title russia-africa-panel
echo Panel  http://127.0.0.1:5173/
echo Other PCs: start-kiosk-ip.bat
echo.
npm run preview -- --host 0.0.0.0 --port 5173 --strictPort
echo.
echo Server stopped.
