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
