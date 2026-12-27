@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>nul
if errorlevel 1 set "PATH=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd;%PATH%"
node tools\admin.mjs
if errorlevel 1 pause
