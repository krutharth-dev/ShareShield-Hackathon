# ShareShield Nexus — isolated evaluation release

**Status:** review candidate, not a certified privacy product or commercial release. The working product name is provisional pending name and trademark checks. This branch is based only on ShareShield-Hackathon main at commit `6e4bf6534ac897499127953621c109f970c414d0`; the academic mini-project is not a dependency.

## Current scope

- Browser-local upload, detection, prioritization, manual region marking, redaction and scoped verification.
- PDF (image-based export; five pages per batch), PNG/JPEG, UTF-8 TXT/CSV, and DOCX text-only reconstruction; 8 MB input limit.
- Printed English OCR; Kannada and Hindi experimental. Handwriting, undetected QR codes, names and addresses require manual review. Face detection can download model assets from external hosts.
- Use only fictional files for public evaluation. SCOPED_CLEAR is not a guarantee; FLAG and UNVERIFIED must remain visible.
- The Nexus Worker rejects all document-processing API routes; it does not activate Workers AI or a backend. Static assets and read-only health are its only intended functions.

## Ownership and release gates

The original hackathon is credited to Team Kalavidharu (Krutharth P Gowda, M Jayanth, Manoj K R, Nikhil D Raj). No LICENSE file was present in the audited commit. Do not assume repository administration gives sole commercial rights. Obtain documented agreement on commercialization, licensing, name, contributors and revenue before marketplace listing or sharing private materials. Do not import academic mini-project code.

Keep original `frontend/wrangler.jsonc`, existing Worker and manual production release workflow unchanged. Do not deploy from this branch until the designated Cloudflare account is confirmed, ownership/permission is established and applicable security acceptance gates in [RELEASE_GATES.md](RELEASE_GATES.md) pass. The new config `frontend/wrangler.nexus.jsonc` targets `shareshield-nexus` only. Do not reuse original credentials or backend bindings.

## Verification and deployment workflow

From the repo root:

```sh
cd frontend
npm ci
npm test
npm run typecheck
npm run build
npx wrangler deploy --dry-run --config wrangler.nexus.jsonc
```

After reviewers manually inspect downloaded bytes, complete browser acceptance, and explicitly approve the intended account and new name, run the deployment from the reviewed exact revision, using only a scoped credential for the approved account:

```sh
npx wrangler whoami
npx wrangler deploy --config wrangler.nexus.jsonc
```

Then verify `/health`, `/app`, synthetic file detection/redaction and exported-file evidence from the new URL. The prior hackathon and mini-project URLs must be unchanged. No live link is claimed until verified.

## Local validation — 29 December 2026

- Base snapshot: 64 frontend tests passed.
- Nexus candidate: 67 frontend tests passed (three new Worker tests), TypeScript check and Vite production build passed, and Nexus Wrangler dry-run passed (25 static asset files, ASSETS binding only).
- Python locked dependencies: 33 tests passed; two dependency deprecation warnings.
- Playwright smoke: guided demo, review priority, zero-selection handling, manual region edit, text redaction and independent reopening of downloaded rasterized PDF passed using synthetic inputs. Face-model CDN request failed in this environment; face detection is unverified.
- Browser layout inspected at 375, 390 and 1280 px. No horizontal header/page overflow observed; mobile notice layout improved.
- Production npm audit reported no known vulnerable packages at test time; this is not a comprehensive security audit.
- Production build emits a pre-existing large-chunk warning. No deployment or Cloudflare account was created.
- Outstanding: complete independently inspected format/language and network/privacy acceptance, Kannada OCR benchmark, contributor permissions, name clearance, and account selection. Public evaluation release is not yet approved.

## CI stabilization follow-up — 29 December 2026

GitHub's `ubuntu-latest` resolved to Ubuntu 26.04, unsupported by Playwright 1.56.1. Both pull-request and push browser workflows stopped before the acceptance test. The browser job now pins Ubuntu 24.04, installs the exact lockfile including Playwright, and fails explicitly if the local preview cannot start. Browser assertions and downloaded-file inspection remain mandatory.

A non-forced npm audit fix updated Vite to 6.4.6, Wrangler to 4.177.0, Miniflare, semver and ws in the lockfile. A fresh `npm ci` followed by all 67 frontend and 33 backend tests, typecheck, production build, browser smoke and both Worker dry runs succeeded locally. Full npm audit reported 0 known vulnerabilities. Face model network access remains unverified, and the existing large-chunk warning persists. Cloudflare deployment remains deferred.
