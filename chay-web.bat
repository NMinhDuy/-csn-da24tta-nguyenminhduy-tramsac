@echo off
chcp 65001 >nul
title EV Maps - May chu Web (Chrome & Coc Coc)
cd /d "%~dp0"

set "NODE_EXE="
where node >nul 2>nul
if %errorlevel%==0 (
  set "NODE_EXE=node"
) else if exist "%ProgramFiles%\nodejs\node.exe" (
  set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
) else if exist "%ProgramFiles(x86)%\nodejs\node.exe" (
  set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
) else if exist "%LocalAppData%\Programs\nodejs\node.exe" (
  set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"
)

if "%NODE_EXE%"=="" (
  echo [Thong bao] Khong tim thay Node.js - dang mo truc tiep index.html tren Chrome va Coc Coc...
  if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%~dp0index.html"
  if exist "%ProgramFiles%\CocCoc\Browser\Application\browser.exe" start "" "%ProgramFiles%\CocCoc\Browser\Application\browser.exe" "%~dp0index.html"
  if not exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" if not exist "%ProgramFiles%\CocCoc\Browser\Application\browser.exe" start "" "%~dp0index.html"
  pause
  exit /b 0
)

"%NODE_EXE%" "%~dp0server.js" --open
pause
