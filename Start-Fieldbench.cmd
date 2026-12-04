@echo off
setlocal
cd /d "%~dp0"
if not defined FIELDBENCH_NODE if exist "%~dp0node.exe" set "FIELDBENCH_NODE=%~dp0node.exe"
if not defined FIELDBENCH_NODE if exist "%ProgramFiles%\nodejs\node.exe" set "FIELDBENCH_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined FIELDBENCH_NODE set "FIELDBENCH_NODE=node.exe"
"%FIELDBENCH_NODE%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo Fieldbench needs Node.js 22 or newer. A compatible copy could not be opened.
  echo Install Node.js LTS from https://nodejs.org/en/download, then reopen this launcher.
  echo To use a copy you already have, put node.exe beside this launcher or set FIELDBENCH_NODE to its full path.
  pause
  exit /b 1
)
"%FIELDBENCH_NODE%" server.mjs --open
if errorlevel 1 pause

