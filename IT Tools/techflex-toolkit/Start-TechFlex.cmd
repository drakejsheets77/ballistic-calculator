@echo off
rem Starts the copy of TechFlex Toolkit stored in the app folder. Nothing is downloaded to start it.
title TechFlex Toolkit (local copy)
if not exist "%~dp0app\TechFlex-Toolkit.ps1" (
  echo The app folder is missing. Extract the whole techflex-toolkit folder first.
  pause
  exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0app\TechFlex-Toolkit.ps1"
if errorlevel 1 pause
