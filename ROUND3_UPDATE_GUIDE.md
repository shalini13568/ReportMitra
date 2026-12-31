# Round 3 — integrated explanation and language update

This archive is based on ReportMitra_AI_Round3_v2.zip. Existing account,
guest session, OCR, verification and Doctor Visit Card workflows are retained.
Do not replace the existing Git repository or its history.

## Open and run
1. Extract this archive into a separate folder for testing.
2. On Windows, run START_REPORTMITRA.bat. Or install dependencies with
   `python -m pip install -r requirements.txt` then run `python launch.py`.
3. Choose Continue as guest, choose a fictional sample, verify its values,
   and switch between English, Telugu and Hindi. The explanation has four short sections.
4. For personalized audio, choose the full gentle female explanation. Online neural
   voice accepts only general test topics; it never accepts free report text.
   Local female neural speech requires consent. English, Telugu and Hindi models are downloaded during setup; online definition speech remains separate.

## Integrating with your existing NexusCode repository
Use the existing repository and its commit history. Compare the files listed below
against your working tree before copying them. Preserve newer teammate changes
if your repository has diverged from the uploaded ZIP. The archive has no .git
directory, session database, credentials or personal report data.

| Files changed or added | Functional area / review |
| --- | --- |
| dist/static/medical-knowledge.js, serve.py | Medical explanations and backend/voice safety |
| dist/static/i18n.js, dist/index.html, dist/static/auth.js | Language and account interface |
| dist/static/app.js | Shared integration: explanation UI, verified results, Q&A and card |
| dist/static/speech.js, dist/static/styles.css | Audio and user interface |
| tests/test-explanations.cjs, tests/test_voice_topics.py, tests/test-speech.mjs | Regression and speech testing |
| README.md, ROUND3_UPDATE_GUIDE.md | Documentation |

Original team work allocation from the submitted PDF:
- Kakarla Shalini — backend, AI integration and medical report explanation.
- Dhedeepya Jangam — OCR, report data extraction and value verification.
- Pranathi Maddipatla — frontend, UI/UX, database integration and testing.

This is a functional review map, not a statement of authorship of the new changes.
Keep actual contributions and integration work accurately represented in commits.
Review and test the code in NexusCode before submission.

## Tests
From the project root:
```text
node tests/test-explanations.cjs
node tests/test-formats.cjs
node tests/test-logic.cjs
node tests/test-speech.mjs
python -m pip install httpx
python tests/test_accounts.py
python tests/test_voice_topics.py
```

## Before the final submission
- Clinician and native-language review of all explanation content.
- Real browser and mobile workflow testing.
- Live online voice and pronunciation testing.
- Complete technical error localization, sentence-level audio sync.
- Improve OCR accuracy and verification separately; expanded parser and mixed PDF fallback are implemented; further live testing is required.
- Run privacy/cleanup tests and genuine user testing, and document only actual results.

## Final V4 additions
In addition to the V3 module list, review the following functional areas:
- OCR/verification: dist/static/extract.js, tests/test-round3-ocr.cjs,
  evaluation/round3_native_fixture_results.json.
- Backend/privacy: accounts.py, serve.py, tests/test_privacy_round3.py,
  tests/test_private_voice.py.
- Frontend/voice: dist/static/speech-timing.mjs, speech.js,
  styles.css, i18n.js, tests/test-speech.mjs.
- Shared integration: dist/static/app.js and tests/test-explanations.cjs.
- Documentation and pilot: README.md, docs/, evaluation/STUDY.md,
  evaluation/user_testing_template.csv, evaluation/README.md, evaluation/round3_test_results.txt.

These are review and integration areas, not a claim that a named person authored
every change. Keep actual Git contribution and coordination records accurate.
No live deployment or Git push is performed by this archive. A report stays
unverified until checked; genuine human testing and clinical review are pending.
