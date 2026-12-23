@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org ^(LTS^) or run: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)
node server.js %*
pause
