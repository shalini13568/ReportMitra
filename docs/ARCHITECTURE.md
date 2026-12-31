# ReportMitra — architecture and data flow

```mermaid
flowchart TD
  A[Guest or registered account] --> S[FastAPI + SQLite sessions]
  B[De-identified PDF or photo] --> C[Browser PDF.js / Tesseract.js]
  C --> D[Original evidence + extracted fields]
  D --> E[Manual validation: result, unit, printed range]
  E --> F[Exact decimal comparison]
  F --> G[Educational CBC knowledge: EN / TE / HI]
  G --> H[Local question answering + report summary]
  L --> I[Browser audio playback + section timing]
  G --> J[Doctor Visit Card and local export]
  G -. consent; general topic or opt-in de-identified explanation .-> K[Online neural voice]
  G -. explicit consent, localhost by default .-> L[Gentle female Piper voice]
  S -. session authorization .-> K
  S -. session authorization .-> L
```

The report file, extraction, verification, comparison, question answering and card export stay in the browser. Full narration sends the explanation text to the local app server after consent. A report file is not submitted
to a backend extraction route. Questions and answers are rule-based and grounded
in manually verified values. No LLM is involved in interpretation; do not describe
the rule-based engine as generative AI. OCR is local trained-model recognition.

Six printed-English CBC parameters supported: Hb, RBC, WBC, platelets, hematocrit and MCV.
Comparison uses the laboratory's printed reference interval, never a guessed interval.
Repeated rows remain excluded until a user explicitly selects the relevant source page
and enters one result manually. No unit conversion or medical diagnosis is performed.
