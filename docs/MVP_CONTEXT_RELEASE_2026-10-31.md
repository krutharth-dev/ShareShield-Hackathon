# Context-aware MVP release candidate

Extends PR #5 at b93708a; retains the integrated PR #4 code. Source recordings were supplied but could not be transcribed in this environment. Requirements come from the user's written execution prompt; no judge quotations are asserted.

Changes: independent High/Medium/Low category rankings; sharing-purpose selector and deterministic reasons; grouped counts/pages; labelled medical/blood group and educational detection; mandatory High source-coverage gate plus output scanning; optional Medium/Low residuals permitted; local rule-based AI Guide; coordinate editing for manual rectangles; English+Kannada option. OCR-localized evidence is preferred over broad native PDF line boxes when identical candidates are available. All selections start empty.

Local validation: TypeScript passes; 59 frontend/gateway tests pass; 33 Python tests pass; production build and Wrangler dry run pass. Browser acceptance and exact-revision CI are pending at this checkpoint. This file is not proof of production deployment.

Limitations: Kannada semantics and handwriting remain manual-review only; no new accuracy claim. QR absence and unreadable OCR cannot establish clearance. Label-based clinical detection is not general medical NER. Five PDF pages per batch and 8 MB per file; larger PDFs can be split locally. DOCX remains text-only reconstruction. Source native PDF boxes can remain coarse where OCR localization fails. Face model requires a first-use network download. No paid inference.

Production is controlled by the existing Cloudflare integration-branch build trigger. Do not update the integration branch until browser/security acceptance passes. Retain existing release checks; handwritten recognition is explicitly outside the validated MVP scope. Final production commit/version and browser checks must be recorded after release.
