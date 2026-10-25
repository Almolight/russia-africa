@echo off
setlocal
call "%~dp0env-path.bat"
cd /d "%~dp0..\..\block-library"
title russia-africa-panel
echo Panel  http://127.0.0.1:5173/
echo.
npm run preview -- --host 127.0.0.1 --port 5173 --strictPort
echo.
echo Server stopped.
