REPORTMITRA AI V4.2 — cumulative OCR, gentle neural voice and sample update

Copy these files/folders into the root of your existing V4_Final ReportMitra_AI
project. Replace matching files. This includes the previous V4.1 OCR fix;
you do not need to install V4.1 separately. Preserve your existing .venv and
database, and do not commit either or any real report.

WINDOWS:
1. Stop the app (Ctrl+C in the terminal).
2. From the ReportMitra_AI project terminal, run:
      .\SETUP_PRIVATE_VOICES.bat
   Internet is required for the one-time model and dependency download.
   It installs and verifies Telugu Padmavathi, English Amy and Hindi
   Priyamvada. Around 200 MB of models plus dependencies.
3. Once the setup says all three voices are ready, run:
      .\.venv\Scripts\python.exe launch.py
4. Refresh the website (Ctrl+F5). Sign in or use Guest.
5. The upload page shows fictional CBC files with sample-specific ranges:
   all within, mixed above/below, and selected low results. The existing
   live OCR and challenging scan remain available. Click one, compare
   extracted values with the printed PDF, manually verify, then Listen.
6. When installed, the local gentle female neural voice plays the full explanation
   after consent. The robotic fallback has been removed. Online female speech
   continues to read only general test definitions, never personal results.
   START_REPORTMITRA.bat now prepares missing neural models automatically.

Verification: parser tested with the actual new PDFs' text spans, all 18
rows complete. Existing JavaScript tests, mock guest/voice and privacy tests
passed. Actual neural model download and subjective voice quality must be
tested on your Windows computer after setup; the models are not in the ZIP.

Files: dist/static/extract.js, app.js, styles.css, i18n.js, speech.js;
dist/samples/cbc_*.pdf; serve.py, private_voice.py, setup_voices.py,
SETUP_PRIVATE_VOICES.bat, and test files.
