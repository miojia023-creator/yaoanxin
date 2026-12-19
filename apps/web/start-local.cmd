@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:4177/?tab=settings in your browser.
node serve.mjs --connect
if errorlevel 1 pause
