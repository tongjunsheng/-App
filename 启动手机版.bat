@echo off
chcp 65001 >nul
title 单词卡 · 手机版
cd /d "%~dp0"

set "PY="
if exist "%~dp0..\.venv\Scripts\python.exe" set "PY=%~dp0..\.venv\Scripts\python.exe"
if not defined PY (
  where py >nul 2>nul && set "PY=py"
)
if not defined PY (
  where python >nul 2>nul && set "PY=python"
)

if not defined PY (
  echo.
  echo   没找到 Python。请先安装 Python，或者双击上一层的「修复环境.bat」。
  echo.
  pause
  exit /b 1
)

"%PY%" "%~dp0服务.py"
pause
