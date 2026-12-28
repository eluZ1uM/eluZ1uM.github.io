@echo off
chcp 65001 >nul
cd /d "%~dp0_studio"
node owner.mjs
pause
