@echo off
REM Prepend Node locations. Safe to call from any launcher.
set "PATH=%ProgramFiles%\nodejs;%ProgramFiles(x86)%\nodejs;%APPDATA%\npm;%PATH%"
