<div align="center">

<h1>🛡️ ShareShield – Intelligent Sensitive<br>Data Detection and Redaction<br>System</h1>

**Detect · Review · Redact · Verify · Share**

**Tech Shodha 2026** · 24-Hour Technical Hackathon · Cybersecurity

**Hackathon workstream begins: 30 October 2026**

**Team Kalavidharu** · Malnad College of Engineering

</div>

---

> [!IMPORTANT]
> **Hackathon build status (30 October 2026): Planning and documentation.** This separate Tech Shodha repository currently contains only the README—no application or backend code. Implementation tasks for this hackathon workstream are planned for 30–31 October. The diagrams below show the proposed MVP and experiment, not completed work or validated results. The broader ShareShield concept and other development work predate this hackathon repository; this timeline applies **only to the Tech Shodha workstream**.

## Contents

- [Hackathon sprint](#hackathon-sprint)
- [The problem](#the-problem)
- [Our solution](#our-solution)
- [End-to-end workflow](#end-to-end-workflow)
- [System architecture](#system-architecture)
- [Detection and user review](#detection-and-user-review)
- [Export verification workflow](#export-verification-workflow)
- [Why the verification gate matters](#why-the-verification-gate-matters)
- [MVP scope and technology](#mvp-scope-and-technology)
- [Planned demo](#planned-demo)
- [Validation plan](#validation-plan)
- [Future scope](#future-scope)
- [Limitations and privacy](#limitations-and-privacy)
- [Team and event](#team-and-event)
- [References](#references)

## Hackathon sprint

**30 October 2026 — project kickoff for the dedicated Tech Shodha workstream.** We are using this repository to organize the hackathon-specific MVP, workflows, implementation priorities and eventual demonstration. Previous ShareShield project exploration exists separately; this repo does not claim the whole idea was first conceived today.

| When | Hackathon workstream goal | Status in this repository |
| --- | --- | --- |
| **Day 1 · 30 Oct** | Define MVP, document workflows, establish test cases and begin implementation | README/documentation in place; implementation not yet committed |
| **Day 2 · 31 Oct** | Integrate, test, measure and prepare a demo | Planned; not yet evidenced |

**Current repository contents:** `README.md` only. Code, results and demonstrations will be described as completed only after they are actually added or verified.

## The problem

**A document can look protected and still expose an ID.**

Imagine a student who adds a black rectangle over an identification number on a PDF certificate. It appears hidden, but the original text can sometimes still be searched, selected, or copied from the exported PDF. Other sensitive content may remain in metadata or attachments.

```text
What the student sees:             What a text extractor might still find:

  CERTIFICATE / APPLICATION          "Student ID: 24CS00091"
  Student: Maya Rao
  Student ID: ████████████            A visual cover is not data removal.
```

*Fictional example used for explanation.*

This matters to students, job applicants, and offices sharing certificates, forms, and personal records.

**Core principle: Visual masking ≠ confirmed data removal.**

## Our solution

ShareShield proposes a **reviewable document-privacy workflow** that helps a user find sensitive information, choose what to remove, redact it in a **new file**, and check the **actual saved output** before sharing.

Rather than hiding everything automatically, the system presents *candidate* detections. The user decides what needs removal; uncertain or failed verification returns the file to review.

### The four core stages

| Stage | Planned action | Outcome |
| --- | --- | --- |
| **01 · Find** | Extract PDF text or run OCR on scans/images; use Presidio and patterns to detect candidate fields | Suggested sensitive regions |
| **02 · Decide** | Show findings in context and let users keep or select each one | User-approved redaction selection |
| **03 · Remove** | Apply true PDF redaction or overwrite image pixels; save a separate candidate file | New redacted output |
| **04 · Re-check** | Reopen saved output, re-extract text, render/OCR and check supported file structures | Scoped verification report |

## End-to-end workflow

This is the **user-facing journey** proposed for the hackathon MVP.

```mermaid
flowchart TD
    A["Choose a PDF, PNG or JPEG"] --> B{"File supported and within limits?"}
    B -->|No| X["Reject file and explain why"]
    B -->|Yes| C["Extract text or perform OCR"]
    C --> D["Detect candidate sensitive data"]
    D --> E["Show findings to user"]
    E --> F["User keeps or selects each finding"]
    F --> G["Apply redaction to a new copy"]
    G --> H["Save and reopen exported file"]
    H --> I["Run independent export checks"]
    I --> J{"Verification result"}
    J -->|Residual exposure| K["FLAG: return to review"]
    J -->|Failed, skipped or uncertain| L["UNVERIFIED: do not claim clear"]
    J -->|Completed scoped checks clear| M["Show scoped report for final user review"]
    K --> E
    L --> E
    M --> N["User decides whether to share"]
```

A *scoped clear* outcome means **the completed checks found no selected exposure**. It does **not** establish that every hidden or identifying detail has been removed.

## System architecture

The MVP is planned as a **CPU-friendly, locally run web application**, using no paid APIs. A React interface communicates with a local FastAPI service that coordinates detection, redaction, and verification.

```mermaid
flowchart TB
    U["User in browser"] --> UI["React review interface"]
    UI <--> API["FastAPI local service"]

    subgraph Processing["Document processing"]
        EX["Text extraction / PDF parsing"]
        OCR["Tesseract OCR"]
        DET["Presidio + pattern matching"]
    end

    API --> EX
    API --> OCR
    EX --> DET
    OCR --> DET
    DET --> API

    API --> RED["PyMuPDF / image pixel redaction"]
    RED --> SAVE["New saved output"]

    subgraph Verification["Post-export checks"]
        TEXT["Fresh text extraction: pypdf / pdfminer"]
        VIS["Render pages + OCR"]
        STRUCT["Inspect metadata and attachments"]
    end

    SAVE --> TEXT
    SAVE --> VIS
    SAVE --> STRUCT
    TEXT --> REPORT["Scoped verification report"]
    VIS --> REPORT
    STRUCT --> REPORT
    REPORT --> API
```

### Planned responsibilities

| Component | Technology | Role |
| --- | --- | --- |
| User interface | React | File upload, finding selection, review, report |
| Service | Python + FastAPI | Validate files and orchestrate workflow |
| Candidate detection | Microsoft Presidio + patterns | Identify selected text-based personal data |
| OCR | Tesseract | Read text in scans and images |
| Redaction | PyMuPDF + image pixel editing | Remove selected PDF content or image pixels |
| Export verification | pypdf / pdfminer + Tesseract | Inspect the **saved bytes**, including rendered output |
| File hygiene | PDF rewrite and supported structure checks | Remove and check supported metadata/attachments |

**Independence matters:** verification should reread the saved export through a separate parser where practical, not simply trust the initial detection result or original preview. OCR and detector blind spots can still be shared between the two stages.

## Detection and user review

The proposed initial detection scope is **email addresses, phone numbers, and selected ID patterns** in English PDFs and images. OCR handles scanned or image-based text when confidence is sufficient.

```mermaid
flowchart TD
    A["Extracted or OCR text"] --> B["Presidio and pattern checks"]
    B --> C["Candidate fields with context"]
    C --> D{"User's decision"}
    D -->|Remove| E["Add to redaction selection"]
    D -->|Keep| F["Leave unchanged"]
    D -->|Missed or uncertain| G["Review and manually identify region"]
    E --> H["Confirmed removal plan"]
    F --> H
    G --> H
    H --> I["Perform file-format-specific redaction"]
```

The user keeps control. An automatic detection is **a suggestion**, not proof that all personal data has been found. Low OCR confidence should be treated as **uncertain**, never automatically *clear*.

## Export verification workflow

This is the main engineering focus of ShareShield. A new file is not considered checked just because the on-screen result looks correct.

```mermaid
flowchart TD
    A["Redacted candidate file saved"] --> B["Reopen saved bytes"]
    B --> C["Re-extract PDF text"]
    B --> D["Render pages and run OCR"]
    B --> E["Inspect supported metadata / attachments"]
    C --> F["Compare against selected values + rescan"]
    D --> F
    E --> F
    F --> G{"What did the checks find?"}
    G -->|Selected exposure remains| H["FLAG"]
    G -->|Check failed, skipped or inconclusive| I["UNVERIFIED"]
    G -->|No exposure in completed checks| J["SCOPED CLEAR"]
    H --> K["Return to user review"]
    I --> K
    J --> L["Show report and limits"]
    L --> M["Final user review before share"]
```

### How to read a report

| Illustrative result | Interpretation | Planned action |
| --- | --- | --- |
| **FLAG** | A selected sensitive value still appears in checked output | Return for correction; pause sharing |
| **UNVERIFIED** | A required check failed, was skipped, timed out or is unreliable | Do **not** claim the file is safe |
| **Scoped clear** | No selected exposure found by the checks actually completed | Present evidence and limitations for user review |

For PDFs, the proposed MVP includes checking that selected content is removed, metadata/attachments are handled, and a **full rewritten save** is performed with appropriate garbage collection. Encrypted or unsupported inputs are rejected rather than silently passed through.

## Why the verification gate matters

Tools such as Adobe Acrobat already provide PDF redaction and sanitization. Presidio already performs sensitive-data detection. ShareShield **does not claim to invent those capabilities**.

Instead, it asks a testable question:

> **Can a separate post-export verification gate reduce undetected leaks in our defined document workflow?**

### Proposed paired experiment

```mermaid
flowchart LR
    I["Same synthetic inputs"] --> A["Same detector"]
    A --> R["Same user review"]
    R --> D["Same redactor and sanitization"]
    D --> E["Export"]
    E --> B["Baseline: no additional gate"]
    E --> S["ShareShield: re-open and verify"]
    S --> T{"Check outcome"}
    T -->|Clear within scope| P["Report for review"]
    T -->|Leak / uncertainty| F["Flag and return"]
```

The **only experimental change** should be the added export-verification gate. The baseline must still use proper redaction, sanitization, and user review; deliberately weak black-box overlays belong in a **separate stress-test set**, not as an unfair primary baseline.

## MVP scope and technology

The team has defined a deliberately small, testable hackathon target.

| Area | Proposed MVP |
| --- | --- |
| Formats | English PDFs, PNG and JPEG |
| Compute | Ordinary laptop, CPU |
| Hosting | Local FastAPI service with browser interface |
| Paid services | None required |
| Detection | Email, phone and selected ID patterns first |
| Review | User-controlled confirmation and correction |
| Redaction | PDF content removal and image pixel overwrite |
| Export checks | Re-extraction, rendered-page OCR and supported metadata/attachment checks |
| Input safety | File/page-size limits; reject encrypted and unsupported files |
| Privacy | Synthetic test data; no plaintext personal-data logs |

This scope is intentional. DOCX, regional-language OCR, batch processing and broad document-format support are **future work**, not MVP commitments.

## Planned demo

The presentation uses a **fictional certificate containing a student ID**. The planned demonstration follows this sequence:

```mermaid
flowchart LR
    A["Load fictional certificate"] --> B["Find ID candidate"]
    B --> C["User confirms removal"]
    C --> D["Export redacted copy"]
    D --> E["Independently recheck"]
    E --> F["Show findings and next action"]
```

**Demo checklist**

- [ ] Prepare an English PDF with a fictional student ID
- [ ] Prepare a scanned/image sample with fictional text
- [ ] Demonstrate candidate detection and user confirmation
- [ ] Show that the original file remains unchanged
- [ ] Reopen the output and show actual text/OCR checks
- [ ] Demonstrate a **FLAG** or **UNVERIFIED** outcome honestly
- [ ] Explain the limits of a scoped-clear result

These are **planned steps**, not claims that the demonstration has already been completed.

## Validation plan

Build synthetic files with known ground truth: searchable PDFs, scans, image samples, overlays, metadata and attachment cases. Compare the baseline against the verification-gated workflow on **paired artifacts**.

| Measure | Question |
| --- | --- |
| **Precision** | How many flagged detections or leaks were genuine? |
| **Recall** | How much of the known sensitive content was found? |
| **Residual leaks caught** | How many exposures did the extra gate identify? |
| **Undetected leak rate** | How often did sensitive content survive without being flagged? |
| **False alarms** | How often did the gate incorrectly warn? |
| **Added processing time** | What latency did independent verification introduce? |

Ground-truth inspection should be separate from the main pipeline. **No benchmark scores, measured improvements or successful experiments are claimed in this README.**

## Future scope

1. **Improve scan quality:** Handle noisy scans and complex page layouts.
2. **Regional languages:** Add Kannada OCR and evaluate language-specific recognizers.
3. **More formats and scale:** Extend to DOCX, batch jobs and reusable sharing profiles.
4. **Stronger verification:** Test adversarial PDFs and expand structural sanitization checks.

## Limitations and privacy

ShareShield is a **proposed student cybersecurity project**, not an anonymity guarantee, certified redaction product or permission to share sensitive records without review.

- **Detection gaps:** OCR may miss faint text or complex layouts; pattern recognizers may miss unfamiliar formats and contextual identifiers.
- **Verification gaps:** Shared OCR/parser/model weaknesses can evade both detection and rechecking. Glyph-position inference, steganography, arbitrary embedded structures and contextual re-identification are outside the MVP assurance.
- **Fail cautiously:** Timeouts, low-confidence OCR, skipped checks, unsupported structures and errors must remain **uncertain**, not silently become a clear result.
- **Privacy by design:** Use fictional or explicitly authorized examples; never commit real identities, private documents, tokens or plaintext sensitive-data logs.
- **No automatic sharing:** The final decision remains with the user, informed by the report and its limitations.

## Team and event

**Project title:** ShareShield – Intelligent Sensitive Data Detection and Redaction System

**Team Kalavidharu** · **Malnad College of Engineering**

| Team member | Role |
| --- | --- |
| **Krutharth P Gowda** | Team Leader |
| **M Jayanth** | Team Member |
| **Manoj K R** | Team Member |
| **Nikhil D Raj** | Team Member |

**Event:** Tech Shodha 2026, a 24-hour technical hackathon organized by the **ECE Department, Vidyavardhaka College of Engineering (VVCE), Mysuru**.

**Domain:** Cybersecurity, with document processing, OCR, NLP and privacy engineering.

## References

Background references listed in the team's Tech Shodha presentation (links are provided for technical context, not as proof of implementation):

1. [Adobe — Redact sensitive content in Acrobat Pro](https://helpx.adobe.com/in/acrobat/desktop/protect-documents/redact-pdfs/redact.html)
2. [Adobe — Sanitize PDFs in Acrobat Pro](https://helpx.adobe.com/acrobat/desktop/protect-documents/redact-pdfs/sanitize.html)
3. [Microsoft Presidio documentation](https://presidio.dataprivacystack.org/)
4. [PyMuPDF — Page redaction API](https://pymupdf.readthedocs.io/en/latest/page.html)
5. [PyMuPDF — Document saving API](https://pymupdf.readthedocs.io/en/latest/document.html)
6. [Tesseract — Improving OCR quality](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html)
7. [Bland, Iyer & Levchenko (2023) — *Story Beyond the Eye: Glyph Positions Break PDF Text Redaction*](https://doi.org/10.56553/popets-2023-0069)
8. [Adhatarao & Lauradoux (2021) — *Exploitation and Sanitization of Hidden Data in PDF Files*](https://arxiv.org/abs/2103.02707)

---

<div align="center">

**ShareShield · Detect. Redact. Verify. Then share.**

*Tech Shodha 2026 · Team Kalavidharu · Hackathon workstream started 30 October 2026*

</div>
