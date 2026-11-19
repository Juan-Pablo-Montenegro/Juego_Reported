@echo off
cd /d "%~dp0"
start "Reported Server" /min node server.mjs
timeout /t 1 /nobreak >nul
start "" "http://127.0.0.1:3234"
