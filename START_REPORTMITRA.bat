@echo off
cd /d "%~dp0"
title ReportMitra AI - OpenVerse Round 2
if not exist ".venv\Scripts\python.exe" python -m venv .venv
if errorlevel 1 goto failed
".venv\Scripts\python.exe" -c "import fastapi, uvicorn, edge_tts" 2>nul
if errorlevel 1 (
  echo Installing first-time app dependencies...
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt
  if errorlevel 1 goto failed
)
echo.
echo Opening ReportMitra at http://127.0.0.1:8080
echo Keep this window open. Ctrl+C stops the app.
".venv\Scripts\python.exe" launch.py
pause
exit /b 0
:failed
echo Setup could not complete. Check Python and internet.
pause
exit /b 1
