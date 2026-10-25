@echo off
cd /d "%~dp0"
call "%~dp0scripts\windows\start-kiosk-ip.bat" %*
