@echo off
cd /d "%~dp0"
title ReportMitra - One-time gentle female voice setup
echo Downloads approximately 200 MB of voice models plus Python dependencies.
echo Internet required for installation only. Full report narration works locally afterward.
if not exist ".venv\Scripts\python.exe" python -m venv .venv
if errorlevel 1 goto failed
".venv\Scripts\python.exe" -m pip install -r requirements.txt "piper-tts==1.9.2"
if errorlevel 1 goto failed
".venv\Scripts\python.exe" setup_voices.py
if errorlevel 1 goto failed
echo Voice setup complete. The app will use gentle female neural speech.
if /i not "%~1"=="--auto" pause
exit /b 0
:failed
echo Voice setup could not complete. Check internet, Python architecture and the error above, then retry.
if /i not "%~1"=="--auto" pause
exit /b 1
