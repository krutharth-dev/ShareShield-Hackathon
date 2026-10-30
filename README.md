# ShareShield — TechShodha 2026

**Detect → Review → Redact → Verify → Share**

ShareShield is a web application for reviewing documents and images before sharing. It identifies possible sensitive information, offers human-controlled redaction (including manual selections), and reinspects exported files so the user can make a better-informed sharing decision.

> **TechShodha 2026 hackathon submission** · 30–31 October 2026 · Separate snapshot of the [original ShareShield project](https://github.com/krutharth-dev/ShareShield).

## Why it matters

A visible black rectangle is not always a safe redaction: underlying PDF text can remain selectable or searchable. ShareShield combines review, export and *scoped* verification rather than treating an attractive preview as proof of privacy.

## Features in the imported prototype

- React + TypeScript interface with guided file upload, findings review and manual selection.
- FastAPI backend for candidate detection, OCR (when Tesseract is installed), redaction and export.
- PDFs and images, plus supported DOCX, PPTX, XLSX, CSV and TXT content.
- User choice of sensitive findings and regions to remove.
- Export verification states: **PASS_SCOPED**, **FLAG** and **UNVERIFIED**.
- Local-first Docker workflow, optional web demonstration and automated tests.

**Important:** Features and results depend on file content, supported formats and installed dependencies. `PASS_SCOPED` is not a complete anonymity or security guarantee. Scans and exports must be manually inspected.

## Run locally

### Option 1 — Docker

```bash
docker compose up --build -d
```

Visit **http://127.0.0.1:8000/**. Stop with `docker compose down`.

### Option 2 — Developer mode

Backend (terminal 1):

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Frontend (terminal 2):

```bash
cd frontend
npm ci
npm run dev
```

Visit **http://127.0.0.1:5173/**. Install [Tesseract](https://github.com/tesseract-ocr/tesseract) separately to enable OCR on scanned material. The project's Dockerfile includes its own configuration. See [detailed prerequisites](docs/PREREQUISITES.md).

## Demo walkthrough

1. Open the local web app and load a **fictional** sample file.
2. Scan for possible IDs, emails or other sensitive fields.
3. Review findings and make a manual selection where needed.
4. Export a redacted copy, keeping the original unchanged.
5. Review the verification status and saved output; explain why an `UNVERIFIED` result must not be presented as safe.

Find the presentation flow, test cases and final submission checks in [the hackathon guide](docs/HACKATHON_GUIDE.md).

## Stack

| Area | Technology |
| --- | --- |
| UI | React, TypeScript, Vite |
| API | Python, FastAPI |
| PDF | PyMuPDF |
| OCR | Tesseract / pytesseract |
| Other formats | python-docx, python-pptx, openpyxl, Pillow |
| Testing and packaging | pytest-style tests, Playwright, Docker |

## Project structure

```text
backend/           API, detection/redaction logic, verification and tests
frontend/          React dashboard and browser tests
scripts/           Local startup and synthetic demonstration files
docs/              Deployment, limitations and hackathon runbook
.github/workflows/ CI checks
Dockerfile         Container build
compose.yaml       Local orchestration
```

## Team and provenance

Built for **TechShodha 2026** by the ShareShield hackathon team. This repository is a separate hackathon workstream based on [ShareShield](https://github.com/krutharth-dev/ShareShield), imported from the development branch `fix/manual-editor-all-formats` (commit `9bffe902` on 27 October 2026). Review and test this snapshot before judging.

**Privacy:** Only use synthetic or expressly authorized files. Do not submit real IDs, credentials or private documents to the educational public demo. The public Render deployment, where available, processes files on a remote server rather than locally.

**Licensing:** No open-source license is granted by default; project ownership and third-party dependency obligations (including PyMuPDF) require review before redistribution.
