<div align="center">

<h1>🛡️ ShareShield – Intelligent Sensitive<br>Data Detection and Redaction<br>System</h1>

**Detect · Prioritize · Review · Redact · Verify · Share**

**Tech Shodha 2026 · 24-Hour Technical Hackathon · Cybersecurity**

**Team Kalavidharu · Malnad College of Engineering**

</div>

---

> [!IMPORTANT]
> **ShareShield Nexus — evaluation candidate (29 December 2026).** This branch builds on the integrated hackathon application, not the separate academic mini-project. The historical proposal below describes the original design and must not be interpreted as current feature coverage or verified results. See [Nexus evaluation release](docs/NEXUS_EVALUATION.md) for actual supported formats, limitations, release checks and the isolated deployment plan.

## Project at a glance

**ShareShield** is a proposed web platform for detecting and redacting sensitive information in **multiple file formats** and **English, Kannada and Hindi**. It aims to recognize ordinary printed text, scanned pages and **handwritten content where recognition is reliable enough**, give the most sensitive findings priority, let the user approve redactions, and independently recheck the *saved* output before any sharing decision.

**Expanded hackathon requirements:** batch/multi-file upload; PDF, DOCX, XLSX/CSV, PPTX, TXT and image inputs; three-language detection; handwritten-image/scanned-PDF support; risk-based review; file-specific redaction; export verification; a public Cloudflare-based frontend.

> The goal is **risk-aware, verified redaction**—not simply drawing a black rectangle over visible text.

### Navigation

- [Problem and proposed solution](#problem-and-proposed-solution)
- [Complete new workflow](#complete-new-workflow)
- [Multi-file and multilingual processing](#multi-file-and-multilingual-processing)
- [Risk-prioritized review](#risk-prioritized-review)
- [Redaction and post-export verification](#redaction-and-post-export-verification)
- [Deployment architecture](#deployment-architecture)
- [Technical stack and MVP priorities](#technical-stack-and-mvp-priorities)
- [Innovation and evaluation](#innovation-and-evaluation)
- [Round 1 judging pitch](#round-1-judging-pitch)
- [24-hour team execution plan](#24-hour-team-execution-plan)
- [Demo and acceptance checklist](#demo-and-acceptance-checklist)
- [Limitations and privacy](#limitations-and-privacy)
- [Team and event](#team-and-event)
- [References](#references)

## Problem and proposed solution

A student adds a black rectangle over an ID on a PDF certificate. It *looks* private, but the number may remain extractable from the underlying PDF text. The same sharing workflow becomes harder when users have **spreadsheets, presentations, scanned forms, different languages or handwritten documents**.

ShareShield proposes a workflow in which the system finds candidate sensitive information, **prioritizes higher-risk exposure**, offers user-controlled removal, and then opens the **actual exported file** to check for remaining data.

**Example with fictional information:** “Student ID: 24CS00091” may still be copyable even when its on-screen representation is visually obscured.

## Complete new workflow

This is the target **end-to-end user journey**. Each uploaded file has its own processing and verification status, and the batch report summarizes those results.

```mermaid
flowchart TD
    A["Open ShareShield web app"] --> B["Upload one or many files"]
    B --> C["Validate type, size, encryption and safety"]
    C --> D{"Supported file?"}
    D -->|No| X["Reject / explain unsupported format"]
    D -->|Yes| E["Extract structured content or render pages"]
    E --> F["Language-aware OCR when necessary"]
    F --> G["Detect sensitive information"]
    G --> H["Classify privacy risk and recognition confidence"]
    H --> I["Prioritized findings for every file"]
    I --> J["User approves, edits or manually marks regions"]
    J --> K["Apply format-specific redaction"]
    K --> L["Save new file without overwriting original"]
    L --> M["Independently reopen and verify exported output"]
    M --> N{"Verification status for this file"}
    N -->|Exposure remains| O["FLAG: correct and retry"]
    N -->|Incomplete / uncertain| P["UNVERIFIED: review required"]
    N -->|Scoped checks pass| Q["Show evidence + reviewed download"]
    O --> I
    P --> I
    Q --> R["Combined batch report"]
```

**Important:** A scoped-clear result is not a guarantee of anonymity or universal security. Every unsupported operation, failed check, uncertain OCR result and uninspected structure must be visible to the user.

## Multi-file and multilingual processing

A user can select **multiple different input files in the same session**. The system detects the format first, uses an appropriate parser or OCR path, and records results separately.

| Input | Planned extraction | Redaction strategy | Important verification caveat |
| --- | --- | --- | --- |
| Searchable PDF | PDF text extraction | True PDF content redaction + full rewrite | Check output text, rendering and supported structures |
| Scanned / handwritten PDF | Render pages + OCR / handwriting recognition | Redact relevant page regions; remove underlying content | Low-confidence handwriting must remain **UNVERIFIED** |
| PNG / JPEG images | OCR / handwriting recognition | Permanently replace selected pixels | Reinspect output pixels and rerun OCR |
| DOCX | Paragraphs, tables, supported embedded text/images | Modify relevant content and create a new document | Hidden/embedded objects may prevent a clear result |
| XLSX / CSV | Cells, sheets, formulas where applicable | Redact identified cells and other selected content | Hidden sheets, formulas and comments need explicit checks |
| PPTX | Slide text, tables and supported images | Modify relevant text/objects in a new presentation | Notes, masters and embedded objects need explicit checks |
| TXT | Plain-text parsing | Replace selected spans in a new file | Recheck the exported file |

**No claim of arbitrary-file support:** unsupported, password-protected or unusually complex files should be rejected or labeled unverified. Detection in a format is not the same thing as guaranteed safe export.

### Language-routing workflow

**Target languages:** English, Kannada (ಕನ್ನಡ) and Hindi (हिन्दी). A single file may contain multiple languages.

```mermaid
flowchart TD
    A["Document / image content"] --> B{"Content type"}
    B -->|Digital text| C["Direct parser / Unicode text"]
    B -->|Scanned or photographed| D["Printed-text OCR"]
    B -->|Handwriting| E["Handwriting recognizer if available"]
    C --> F["Identify language per region"]
    D --> F
    E --> G{"Recognition reliable?"}
    G -->|Yes| F
    G -->|No| H["Uncertain region + manual review"]
    F --> I["English / Kannada / Hindi aware detection"]
    I --> J["Candidate findings + location + confidence"]
    H --> J
```

Printed-text OCR and handwriting recognition are **different engineering problems**. Tesseract language packs can support printed English, Kannada and Hindi; handwritten Kannada/Hindi needs a separately evaluated recognizer or a manual-region fallback. Unknown or low-confidence text must never be silently treated as “no sensitive data.”

## Risk-prioritized review

After detection, the system assigns a **privacy-risk priority** independently of its **recognition confidence**. Users see high-priority findings first and can change any suggested redaction.

| Example risk tier | Example content | Proposed UI behavior |
| --- | --- | --- |
| **Critical** | Passwords, API tokens, secret credentials | Put first; strongly recommend removal |
| **High** | Aadhaar, PAN, bank-account/payment identifiers | Highlight and preselect for user review |
| **Medium** | Phone number, email, DOB, personal address | Group and suggest redaction as appropriate |
| **Context-dependent** | Name, organization, unclassified personal details | Let surrounding document context affect risk |

These categories are **initial policy rules, not measured model scores**. A name together with a bank statement or medical context may deserve a higher priority than a name alone.

```mermaid
flowchart TD
    A["Candidate sensitive region"] --> B["Identify category and context"]
    B --> C["Determine risk tier"]
    A --> D["Estimate recognition confidence"]
    C --> E["Risk-prioritized dashboard"]
    D --> E
    E --> F{"User decision"}
    F -->|Remove| G["Queue for redaction"]
    F -->|Keep| H["Leave with user approval"]
    F -->|Uncertain / missed area| I["Manual marking or correction"]
    I --> G
    G --> J["Create output and verify"]
    H --> J
```

**Example:** A blurry handwritten bank-account number could have **high privacy risk but low OCR confidence**. That must become a **high-priority manual-review task**, not a false clear result.

## Redaction and post-export verification

The redaction method must match the file type: **remove data, not just hide it visually**. Original files are preserved; ShareShield creates separately named outputs.

```mermaid
flowchart TD
    A["New redacted output file"] --> B["Reopen actual saved bytes"]
    B --> C["Fresh text / object extraction"]
    B --> D["Render and OCR output where applicable"]
    B --> E["Check supported metadata, notes, sheets, attachments"]
    C --> F["Compare selected values and run fresh candidate scan"]
    D --> F
    E --> F
    F --> G{"Evidence"}
    G -->|Residual sensitive content| H["FLAG"]
    G -->|Skipped, failed or uncertain checks| I["UNVERIFIED"]
    G -->|No exposure found within completed checks| J["SCOPED CLEAR"]
    H --> K["Return to review / redaction"]
    I --> K
    J --> L["Present checks, limitations and file report"]
    L --> M["User reviews before download/share"]
```

### Planned verification report

Each file should display: filename/format, selected redactions, risk categories, checks attempted, checks passed, checks skipped, remaining findings, warnings and an unambiguous **FLAG / UNVERIFIED / SCOPED CLEAR** label. A batch is **not all-clear** if even one file fails or remains unverified.

## Deployment architecture

**Cloudflare is the preferred public-facing platform.** The planned architecture separates the website from CPU-heavy parsing, OCR and document rewriting.

```mermaid
flowchart TD
    U["Browser / user"] --> CF["Cloudflare Pages: React frontend"]
    CF --> API["API proxy / request routing"]
    API --> PY["Python FastAPI processing backend"]
    PY --> PARSE["PDF / Office / spreadsheet / image parsers"]
    PY --> LANG["Printed OCR + optional handwriting model"]
    PY --> RISK["PII recognition + risk ranking"]
    PY --> RED["Format-specific redaction"]
    RED --> VERIFY["Reopen output and verify"]
    VERIFY --> PY
    PY --> API
    API --> CF
```

**Preferred backend:** Cloudflare Containers if a suitable **Workers Paid** account is available. **Practical fallback:** Cloudflare Pages frontend + a Docker/FastAPI backend hosted on Render. A standard static Pages site cannot run an entire native Python/Tesseract/Office-processing service by itself.

- Cloudflare Pages React guide: https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/
- Cloudflare Containers pricing and availability: https://developers.cloudflare.com/containers/platform/pricing/

**Deployment status:** Planned, **not deployed from this repository**. Public-server uploads are processed **remotely** and must not be described as private on-device processing. Use only synthetic files for the public hackathon demo; enforce file-size limits, isolation and temporary-file deletion.

## Technical stack and MVP priorities

| Layer | Candidate technology | Purpose |
| --- | --- | --- |
| Frontend | React + TypeScript + Vite | Upload, multi-file worklist and review |
| API | Python + FastAPI | Routing, validation and job processing |
| Text-sensitive-data detection | Patterns + Microsoft Presidio where suitable | Identify candidate fields |
| PDF | PyMuPDF | Parse and apply content redactions |
| Office | python-docx, python-pptx, openpyxl | Parse and edit supported content |
| OCR | Tesseract: English, Kannada and Hindi language data | Printed-text extraction |
| Handwriting | Evaluated handwriting model or manual region marking | Best-effort handwritten content |
| Verification | Separate parsers + rendered OCR + format-specific structural checks | Inspect actual exported bytes |
| Deployment | Cloudflare Pages; Containers or Render for FastAPI | Host frontend and processing service |

### Reality-based priorities for a 24-hour event

| Priority | Acceptance target |
| --- | --- |
| **P0 — Working core** | Real PDF/image upload, batch selection, English detection/OCR, risk-prioritized UI, user approval, content redaction, scoped export verification and a reachable web demo |
| **P1 — Expansion** | DOCX/XLSX/PPTX parsing + supported redaction, printed Kannada/Hindi OCR, per-file warnings and combined report |
| **P2 — Stretch** | Dependable handwritten English/Kannada/Hindi recognition, complex hidden-object sanitization and advanced batch processing |

The **full product vision** includes every listed format and language; the **demonstrated MVP must state exactly which combinations actually work**. A best-effort detector is not permission to mark uninspected documents safe.

## Innovation and evaluation

The research contribution is **not** inventing OCR or file redaction. Adobe Acrobat already redacts/sanitizes PDFs, and Presidio already detects PII. ShareShield asks:

> **Can risk-prioritized human review and an independent post-export verification gate reduce undetected leaks across the supported file/language combinations?**

### Planned fair comparison

```mermaid
flowchart LR
    A["Same synthetic ground-truth documents"] --> B["Same extraction / detection"]
    B --> C["Same user review and redactor"]
    C --> D["Create candidate export"]
    D --> E["Baseline: no extra post-export gate"]
    D --> F["ShareShield: independent export check"]
    F --> G{"Leak or uncertainty?"}
    G -->|Yes| H["Flag / return to review"]
    G -->|No in completed checks| I["Scoped report"]
```

**Compare paired files** using the same formats, detectors, user choices and redaction procedures. Measure precision, recall, residual leaks caught, undetected leak rate, false alarms and added processing time. Difficult overlays are useful **stress tests**, not an intentionally weak primary baseline.

**No measured accuracy, benchmark results, universal novelty or certification are claimed.**

## Round 1 judging pitch

> Good afternoon, respected judges. We are Team Kalavidharu from Malnad College of Engineering, and our project is **ShareShield – Intelligent Sensitive Data Detection and Redaction System**.
>
> When people share certificates, resumes, financial sheets or scanned forms, they may accidentally expose personal information. Even a black rectangle over a PDF can leave the original text accessible.
>
> We propose a web application where users can upload multiple files, including PDFs, documents, spreadsheets, presentations and images. Our target is to detect information in English, Kannada and Hindi, including printed scans and, where recognition is reliable, handwritten content.
>
> ShareShield prioritizes higher-risk information such as identification numbers, financial details and credentials. The user reviews the suggestions, approves redaction, and receives a newly saved file.
>
> Our key differentiator is what happens **after** redaction: we reopen the exported file and independently check whether sensitive content is still exposed. If a check fails, the system reports uncertainty instead of claiming the file is safe.
>
> We will prioritize a reliable PDF/image demonstration, then expand file and language coverage, and deploy the web interface through Cloudflare. **Our goal is not to promise perfect protection, but to make privacy checks more transparent and verifiable. Thank you.**

## 24-hour team execution plan

The times below follow the **Tech Shodha event timeline** shared by the team. Roles are **suggested assignments** and can be adjusted to members' strengths.

### Suggested ownership

| Member | Primary responsibility | Deliverable |
| --- | --- | --- |
| **Krutharth P Gowda** — Lead | React UI, workflow integration, demos and presentations | Upload screen, prioritized findings UI, coherent judges' demo |
| **M Jayanth** | Python API, parsers and output redaction | Working PDF/image pipeline; additional formats if time |
| **Manoj K R** | Printed multilingual OCR, candidate detection and risk rules | English detection first; Kannada/Hindi printed OCR; confidence handling |
| **Nikhil D Raj** | Independent verification, QA and Cloudflare deployment | Scoped result report, synthetic test fixtures, hosted demo and fallback |

### Event-aligned milestones

| Date / event | Target | Evidence judges can see |
| --- | --- | --- |
| **30 Oct · 8:30 AM Registration** | Team and devices ready | Project brief and source repo |
| **9:30 AM Inauguration** | Review official rules, including prior-code eligibility | Confirmed scope and submission conditions |
| **11:00 AM Design Phase** | Define architecture and interfaces | README diagrams, component contracts |
| **12:00 PM Judgement Round 1** | Explain problem, innovation and feasibility | Pitch + planned workflow |
| **1:00 PM Lunch** | Freeze P0 requirements and team responsibilities | Clear tasks and minimal demo dataset |
| **5:00 PM High Tea** | P0 integration checkpoint | File upload, candidate findings and risk UI |
| **7:00 PM Judgement Round 2** | Show a working vertical slice | At least one real upload → detect → review → redact flow |
| **8:30 PM Dinner** | Resolve integration gaps, begin deployment | End-to-end file handoff |
| **31 Oct · 12:00 AM Midnight Tea** | Add output verification and test failure cases | A FLAG/UNVERIFIED demonstration |
| **8:00 AM Breakfast** | Code freeze, backup and rehearsal | Stable hosted + local backup demo |
| **11:00 AM Final Judgement** | Demonstrate verified redaction honestly | Working flow, scoped report and known limitations |
| **1:00 PM Lunch; 3:00 PM Valedictory** | Presentation and wrap-up | Final submission materials |

**Build rule:** Any unfinished P1/P2 format, language or handwriting capability must appear as **planned / limited / unverified**, never as successfully secured. Cloudflare frontend and Python backend should be integrated early enough to avoid a final-hour deployment surprise.

## Demo and acceptance checklist

- [ ] Upload at least **two synthetic files** in one session; list a result for each.
- [ ] Show a searchable PDF with a **fictional ID** and an image containing printed text.
- [ ] Detect at least one high-risk field and place it at the top of the review list.
- [ ] Let the user accept, reject or manually correct a suggested region.
- [ ] Export a **new** file; preserve the original.
- [ ] Reopen the **saved output**; detect and **FLAG** a synthetic residual-leak case.
- [ ] Mark any unsupported/low-confidence case **UNVERIFIED**.
- [ ] Demonstrate the working English flow, then show only genuinely working Kannada/Hindi or handwriting examples.
- [ ] Test formats separately; explicitly explain notes, hidden sheets, formulas and embedded-object limitations.
- [ ] Verify the deployment URL from another device; retain a working localhost fallback.
- [ ] Keep the live demo limited to fictional/non-sensitive data.

## Limitations and privacy

**This is an educational hackathon proposal, not a certified privacy product.** Handwriting in regional scripts is challenging, sensitive text can be missed by OCR/recognition, and Office files can contain hidden structures. PDF glyph positions, steganography, uninspected attachments and contextual re-identification are not comprehensively addressed by the proposed MVP. Even separate checks can share common blind spots.

**Fail cautiously:** reject unsupported/encrypted input, impose file/page/time limits, avoid logging plaintext personal information, use only authorized or fictional files, and keep incomplete outputs marked **UNVERIFIED**. A public Cloudflare/Render processing service receives uploaded documents on its server; do not present this as fully on-device or confidential-by-default.

## Team and event

**ShareShield – Intelligent Sensitive Data Detection and Redaction System**

**Team Kalavidharu · Malnad College of Engineering**

| Member | Role |
| --- | --- |
| Krutharth P Gowda | Team Leader |
| M Jayanth | Team Member |
| Manoj K R | Team Member |
| Nikhil D Raj | Team Member |

**Tech Shodha 2026 · 30–31 October 2026**  
Organized by the **ECE Department, Vidyavardhaka College of Engineering (VVCE), Mysuru**.

## References

1. [Adobe — Redact sensitive content in Acrobat Pro](https://helpx.adobe.com/in/acrobat/desktop/protect-documents/redact-pdfs/redact.html)
2. [Adobe — Sanitize PDFs in Acrobat Pro](https://helpx.adobe.com/acrobat/desktop/protect-documents/redact-pdfs/sanitize.html)
3. [Microsoft Presidio documentation](https://presidio.dataprivacystack.org/)
4. [PyMuPDF — Page redaction](https://pymupdf.readthedocs.io/en/latest/page.html)
5. [PyMuPDF — Document saving](https://pymupdf.readthedocs.io/en/latest/document.html)
6. [Tesseract — OCR output quality](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html)
7. [Bland, Iyer & Levchenko (2023) — Glyph positions and PDF text redaction](https://doi.org/10.56553/popets-2023-0069)
8. [Adhatarao & Lauradoux (2021) — Hidden PDF data and sanitization](https://arxiv.org/abs/2103.02707)
9. [Cloudflare Pages — React deployment](https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/)
10. [Cloudflare Containers — Platform pricing](https://developers.cloudflare.com/containers/platform/pricing/)

---

<div align="center">

**ShareShield · Detect. Prioritize. Review. Redact. Verify. Then share.**

*Team Kalavidharu · Tech Shodha 2026 · Hackathon documentation workstream*

</div>

