# ReportMitra AI — Hear It. See It. Understand It.

A hackathon educational prototype for understanding verified CBC report measurements
in English, Telugu and Hindi. It is not medical advice, diagnosis or treatment.

## Run
Windows: extract the archive and run `START_REPORTMITRA.bat` in the project folder.
The launcher installs the app and gentle female voice models on first use (internet
and roughly 200 MB of model downloads plus dependencies). It reuses the same
virtual environment on subsequent launches. If setup fails, run
`SETUP_PRIVATE_VOICES.bat` and then launch with `.\.venv\Scripts\python.exe launch.py`.
Choose guest access and a fictional sample (including within-range, low and mixed
results), manually verify a result, understand it, listen, ask a question and create
a Doctor Visit Card.

Full-result narration and spoken Q&A use local female neural models: Telugu
Padmavathi, English Amy and Hindi Priyamvada, with gentle speed, explicit consent
and section timing for explanations. Robotic speech is removed. The separate online
female voice reads server-defined general topics by default. An optional full online mode sends the explanation (including verified values) to the external voice service after explicit consent; use only fictional or de-identified reports. Missing models produce setup
guidance, not a robotic fallback. Models are not bundled. Natural pronunciation and
live service availability require testing.

## Hosting
Build: `pip install -r requirements.txt`
Start: `uvicorn serve:app --host 0.0.0.0 --port $PORT --proxy-headers`
Set REPORTMITRA_HOSTS to the actual public hostname (no scheme or path).
Configure trusted proxy headers according to the hosting platform. Accounts are
ephemeral unless a persistent SQLite path is configured. No hosted private speech
is enabled by default. Do not automatically enable REPORTMITRA_ALLOW_HOSTED_PRIVATE_VOICE.
Set REPORTMITRA_ALLOW_ONLINE_FULL_VOICE=1 to offer full online narration. The hosted
service does not need Piper models for online speech. The external service may be
unavailable or slow; its handling of submitted text is not controlled by ReportMitra.

## Final-round enhancements
- Short four-section explanations in three languages; 54 deterministic scenarios.
- More CBC unit aliases and trailing lab flags, conservative mixed PDF fallback,
  improved image-pass scoring, explicit duplicate resolution, source page zoom.
- Verified-only comparison, grouped summary, grounded Q&A, no invented ranges.
- Offline speech section highlighting based on generated WAV timing, speed controls.
- Enhanced Doctor Visit Card with page references, notes, print and text download.
- Independent guest identities, session cleanup, no report-upload API, cancellation and
  memory-state cleanup, restricted online voice; hosted private speech disabled by default.
- Responsive styles and translated core messages. Real mobile/browser QA remains required.

## Tests (Node.js and Python)
Install dependencies; `python -m pip install httpx` for API tests.
```text
node tests/test-formats.cjs
node tests/test-logic.cjs
node tests/test-round3-ocr.cjs
node tests/test-real-layout.cjs
node tests/test-explanations.cjs
node tests/test-speech.mjs
node tests/test-gentle-ui.cjs
python tests/test_accounts.py
python tests/test_voice_topics.py
python tests/test_privacy_round3.py
python tests/test_gentle_voice.py
```
Actual local Piper integration: install models then `python tests/test_private_voice.py`.
Native fixture benchmark (independent engines; install PyMuPDF, Pillow, native Tesseract):
`python evaluation/extract_fixture_inputs.py | node evaluation/evaluate.cjs`.

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [Privacy and safety](docs/PRIVACY.md)
- [Medical references and review requirements](docs/MEDICAL_REFERENCES.md)
- [Usability pilot protocol](evaluation/STUDY.md)
- [Engineering evidence](evaluation/README.md)
- [Integration and file areas](ROUND3_UPDATE_GUIDE.md)

## Limitations
Six parameters, printed English report input only. No handwritten or other panel
support. Poor scans can miss fields; manual validation is mandatory. Rules and
translations need clinical/native-language review. No live browser, clinical
validation, genuine usability results or live voice quality evidence is claimed
for this build. Use de-identified fictional or authorized samples in the demo.
