@echo off
REM Run as administrator on the SERVER pc so other PCs can open the panel.
netsh advfirewall firewall add rule name="Russia-Africa panel 5173" dir=in action=allow protocol=TCP localport=5173
if errorlevel 1 (
  echo Failed. Right-click - Run as administrator.
  pause
  exit /b 1
)
echo OK: inbound TCP 5173
pause
