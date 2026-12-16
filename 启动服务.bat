@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   译学 服务端
echo ============================================
echo.

if not exist "server\data" mkdir "server\data"

echo 本机地址:   http://127.0.0.1:8787
echo 局域网地址（手机 / iPad 用这个）:
ipconfig | findstr /R /C:"IPv4.*192\.168\." /C:"IPv4.*10\." /C:"IPv4.*172\."
echo.
echo 按 Ctrl+C 停止服务
echo ============================================
echo.

node --no-warnings server\app.js
pause
