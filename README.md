<div align="center">

# 🛡️ ShareShield
### Intelligent Sensitive Data Detection and Redaction System

**Detect. Redact. Verify. Then share.**

**Tech Shodha 2026 · 24-Hour Technical Hackathon · Cybersecurity**

</div>

---

## About the Project

**ShareShield** is a proposed web-based privacy tool that helps people check documents **before sharing them**. It aims to detect sensitive data, let users decide what to remove, apply actual redaction, and then **reopen the exported file to check for remaining exposure**.

This repository currently contains **project documentation only**. The architecture, technology stack and evaluation below describe the **proposed hackathon MVP**, not features demonstrated by code in this repository.

## The Problem

A document can **look** protected while still exposing private details. For example, a student may cover an ID number with a black rectangle before exporting a certificate as a PDF. The original number might remain in a searchable or copyable text layer.

Similar exposure can occur through metadata, attachments or other content that a visible mask does not remove.

> **Visual masking ≠ confirmed data removal.**

**Who needs this?** Students, job applicants and offices sharing certificates, applications, forms and other personal records.

## Our Proposed Solution

A reviewable workflow that produces a new candidate file and checks it after export:

```text
Upload PDF / Image
        ↓
Detect sensitive fields
        ↓
User reviews and selects what to hide
        ↓
Apply actual redaction to a new copy
        ↓
Reopen the exported file and verify
        ↓
Report: share if checks pass, or return for review
```

### Four stages

| Stage | What happens |
| --- | --- |
| **1. Find** | Use patterns, Presidio and OCR to locate candidate sensitive details. |
| **2. Decide** | Let the user inspect and keep or remove each selected item. |
| **3. Remove** | Apply PDF content redactions or overwrite sensitive image pixels. |
| **4. Re-check** | Inspect the **saved output**, not just the screen preview, and generate a report. |

## Proposed MVP Scope

- **Inputs:** English PDFs, PNG and JPEG images.
- **Detection:** Email addresses, phone numbers and selected ID patterns.
- **Interaction:** A simple review interface and user-confirmed redaction.
- **Output:** A separately saved file with an understandable verification report.
- **Target:** Software that can be built and demonstrated on an ordinary laptop.

Unrecognized content, incomplete checks or potential residual sensitive data should return to review rather than being silently treated as safe.

## How It Works — Technical Design

```mermaid
flowchart LR
    A["PDF / Image"] --> B["Detect: patterns + Presidio + Tesseract"]
    B --> C["User Review"]
    C --> D["Redact: PyMuPDF / image pixel editing"]
    D --> E["Saved Candidate File"]
    E --> F["Independent Export Verification"]
    F --> G{"Exposure or uncertain checks?"}
    G -->|Yes| C
    G -->|No in completed checks| H["Scoped report / user decision"]
```

**Proposed technology stack**

| Layer | Tools | Purpose |
| --- | --- | --- |
| Frontend | React | Upload and guided review |
| Backend | FastAPI / Python | Coordinate document processing |
| Detection | Microsoft Presidio, patterns | Find candidate sensitive information |
| OCR | Tesseract | Read scans and image text |
| Redaction | PyMuPDF, image pixel editing | Remove selected content |
| Verification | pypdf / pdfminer and Tesseract | Independently inspect the exported file |

The verification stage is designed to re-extract text, OCR rendered pages, and check supported metadata and attachments. **Skipped or failed checks must be disclosed.** A clean result only applies to the specific checks actually completed.

## What Makes ShareShield Worth Testing?

Existing tools already provide PII detection, redaction and document sanitization. **Our research question is narrower:**

> Can a separate, post-export verification gate reduce undetected sensitive-information leaks in a defined document workflow?

The proposed contribution is to **integrate and measure** that extra verification step, not to claim that OCR, redaction or PDF sanitization are new inventions.

### Planned comparison

| Same setup in both workflows | Baseline | ShareShield |
| --- | --- | --- |
| Detect candidate fields | ✓ | ✓ |
| User review | ✓ | ✓ |
| Redact | ✓ | ✓ |
| Export | ✓ | ✓ |
| **Check the saved export** | — | ✓ |
| Return to review on suspected leakage | — | ✓ |

Both workflows would use the **same test inputs, detector, review choices and redactor**. Only the verification gate changes.

### Evaluation plan

Use synthetic ground-truth examples across searchable PDFs, scans and images, including intentionally tricky overlay, metadata and attachment cases. Measure:

- Detection precision and recall.
- Residual leaks found by verification.
- Undetected leak rate.
- False alarms.
- Added processing time.

**No experimental results or security guarantees are claimed at this stage.**

## Example Demo Scenario

A fictional student certificate contains an ID number.

1. Upload the file.
2. Detect the ID candidate and show its context.
3. Have the user confirm that the number should be removed.
4. Save a redacted copy.
5. Reopen that copy and independently inspect extractable text, the rendered output and applicable file structures.
6. Display findings; if selected information remains or a required check is incomplete, direct the user back to review.

Any names or identification numbers used for the demo must be entirely fictional.

## Future Scope

1. **Better scan quality:** Handle noisy scans and complicated layouts.
2. **Regional language support:** Add Kannada OCR and evaluate language-specific detection.
3. **More formats and scale:** Explore DOCX, batch processing and reusable sharing profiles.
4. **Stronger verification:** Test adversarial PDFs and more comprehensive structural sanitization.

## Limitations and Responsible Use

This is a student hackathon proposal, **not a certified privacy or security product**. Detection can miss information, PDF internals can be complex, and a completed subset of checks cannot prove that all sensitive content is gone.

Use only synthetic or explicitly authorized documents during development and demonstrations. Never assume that simply placing a dark overlay removes the underlying data.

## Team Kalavidharu

**Malnad College of Engineering**

| Member | Role |
| --- | --- |
| **Krutharth P Gowda** | Team Leader |
| **M Jayanth** | Team Member |
| **Manoj K R** | Team Member |
| **Nikhil D Raj** | Team Member |

**Event:** Tech Shodha 2026, organized by the **ECE Department, Vidyavardhaka College of Engineering, Mysuru**.

---

<div align="center">

**ShareShield · Detect. Redact. Verify. Then share.**

*Hackathon proposal and MVP plan · README only for now*

</div>
