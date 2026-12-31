@echo off
cd /d "%~dp0"
title ReportMitra AI - OpenVerse Round 3
if not exist ".venv\Scripts\python.exe" python -m venv .venv
if errorlevel 1 goto failed
".venv\Scripts\python.exe" -c "import fastapi, uvicorn, edge_tts; import private_voice; assert all(private_voice.capabilities().values())" 2>nul
if errorlevel 1 (
  echo First-time setup: installing gentle female neural voices.
  echo Internet required for the one-time download. Please wait...
  call "%~dp0SETUP_PRIVATE_VOICES.bat" --auto
  if errorlevel 1 goto failed
)
echo.
echo Opening ReportMitra at http://127.0.0.1:8080
echo Keep this window open. Ctrl+C stops the app.
".venv\Scripts\python.exe" launch.py
if errorlevel 1 goto failed
exit /b 0
:failed
echo Setup or startup failed. Check the error above and retry.
pause
exit /b 1
