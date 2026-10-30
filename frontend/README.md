# ShareShield frontend

React 18, TypeScript, Vite, responsive CSS. This branch provides the **API-backed UI foundation**; it does not include a processing backend.

## Local development
```sh
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Configure `VITE_API_BASE_URL` to the backend origin (e.g. `http://localhost:8000`) or a Cloudflare Worker prefix (e.g. `/api`). The backend must permit the frontend origin in CORS for cross-origin development. Do not put secrets in `VITE_*` variables: they ship to users.

## Provisional integration contract
Coordinate this contract with Jayanth, Manoj and Nikhil before treating it as final:

- `GET /health` => `{"status":"ok"}`
- `POST /api/v1/analyze` accepts multipart `files` repeated per file, returns `{"files":[{"file_id":"...","filename":"demo.pdf","status":"ready","findings":[{"id":"...","category":"EMAIL","risk":"MEDIUM","confidence":0.9,"preview":"***@example.org"}]}]}`. Response order must match request order and filenames exactly; duplicate filenames are allowed and must stay in input order.
- `POST /api/v1/files/{file_id}/redact` accepts `{"finding_ids":["..."]}`; returns `{"file_id":"...","download_url":"/api/v1/files/.../download","verification":{"status":"UNVERIFIED","summary":"...", "checks":[]}}`.
- Verification status is one of `FLAG`, `UNVERIFIED`, `SCOPED_CLEAR`. `SCOPED_CLEAR` means selected checks passed, not a guarantee of privacy.

Do not return unsanitized sensitive values in error messages or finding previews. Ensure file IDs, job ownership, authorization and downloads are validated server-side. Browsers cannot protect a public unauthenticated API on their own. The UI uses URL validation for the returned download location, but the backend must implement actual authorization.

**Known gaps**: no document-rendering preview/manual region editor, no batch progress polling, no authenticated session/download, no independent verification backend, no real deployed service. These require shared integration once teammate modules are ready. Upload rejection is based on extension and size as a UI convenience; server-side MIME, signature, decompression and resource validation is mandatory.

## Cloudflare Pages
Framework preset: Vite; root directory `frontend`; build command `npm install && npm run build`; build output `dist`. Set `VITE_API_BASE_URL` to the deployed API gateway origin/path in Pages production and preview environments. Configure secrets only on backend/Worker, never as Vite client environment variables. `public/_redirects` supports SPA deep links. **No deployment has been performed by this commit.**


## Cloudflare deployment procedure (not deployed yet)

1. In Cloudflare dashboard → Workers & Pages → Create → Pages → connect the GitHub `krutharth-dev/ShareShield-Hackathon` repository. Use `feature/cloudflare-integration` for preview; reserve `main` for production after PR review.
2. Build settings: **Root directory:** `frontend`; **Build command:** `npm install --no-audit --no-fund && npm run build`; **Build output directory:** `dist`. The `functions/api/[[path]].js` route must deploy alongside the static build.
3. In Pages project settings → Variables and Secrets, configure server-side **`BACKEND_ORIGIN`** as a secret with the verified public HTTPS origin of the actual hackathon FastAPI service. A missing variable intentionally returns HTTP 503. Do not set `VITE_API_BASE_URL` in the Pages site: same-origin /api routes are preferred.
4. Confirm the preview URL serves a page, `/api/health` reaches the FastAPI health response, a fictional PDF upload reaches `/api/v1/analyze`, and the reviewed redaction request returns a server-authorized download.
5. Test malicious cross-origin uploads, unknown routes, oversized files, deliberately remaining PII, and unsupported formats. Keep deployment explicitly non-production if any test fails.
6. Rollback: use Cloudflare Pages deployments UI to roll back to a known-good deployment. Keep the previously passing commit identified in the release notes.

**Do not connect the existing Render `shareshield-demo` automatically.** That service comes from `krutharth-dev/ShareShield` (the older project), not the hackathon repository, and has not been validated against these API contracts.

See [INTEGRATION_CONTRACT.md](./INTEGRATION_CONTRACT.md) for the required teammate adapter and verification status semantics.
