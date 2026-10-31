@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0optimize-icon.ps1" %*
