ReportMitra V4 real-report OCR fix (V4.1)
=======================================
Close the running app (Ctrl+C in the VS Code terminal).
Extract this ZIP. Copy the dist folder into the existing ReportMitra_AI folder,
merging it with the existing dist folder and replacing only the five files in this ZIP.
Keep all other project files and assets. Copy the tests folder if you want to run the new test.
No new dependencies; no changes to the account data or existing Git history.

Run python launch.py; hard refresh with Ctrl+F5. Upload a de-identified report.
PDF limit: 10 pages, 8 MB. For tests with multiple labelled printed intervals,
choose the applicable interval or explicitly choose manual entry, then verify
the row against the original. Never guess a range. Clinical-note rows that do
not start with numeric results are ignored.

The modified parser was checked against native text spans from the supplied
five-page PDF; six supported result rows were found on page 3, four complete
and two with explicit range choices; no duplicate labels. No values or personal
details from that PDF are included. This was not a browser PDF.js end-to-end test.
Run node tests/test-real-layout.cjs for a synthetic regression test.
