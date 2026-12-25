# TheLifeLibrary — Project Handoff

Use this document as the current operational baseline when continuing work on TheLifeLibrary (`https://github.com/hkbharti/TheLifeLibrary`, branch `main`). Treat the live source code and this handoff as the source of truth rather than early prototype drafts.

## 1. Architecture & Current Feature Map

TheLifeLibrary is a dual-mode platform: a **public engineering portfolio** for visitors/recruiters and a strictly gated **Owner Workspace** backed by PostgreSQL 16 (Flyway `V1`–`V14`), Spring Boot 4 (Java 21), and Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS).

| Area | Current Production Behavior | Key Files |
| --- | --- | --- |
| **Overview & Portfolio** | Bento overview with résumé metrics, TCS/MetaBrix experience, featured projects, live GitHub snapshot, and Owner-only Weekly Review summary. Accessible 30-second recruiter brief drawer, interactive 4-tier architecture modal, and print-ready A4 résumé modal. | `web/app/page.tsx`, `web/components/modals/brief-drawer.tsx`, `web/components/modals/arch-modal.tsx`, `web/components/modals/resume-modal.tsx` |
| **Projects Showcase** | PostgreSQL-backed project catalog (`project_item`) with collections, screenshots, full case studies (`/projects/[slug]`), embedded CPU Scheduling Visualizer v2 demo, and Owner 3-tab CRUD editor (draft → publish → withdraw). | `api/src/main/java/dev/hrishikesh/hub/showcase/ProjectController.java`, `web/app/projects/`, `web/components/projects-workspace.tsx` |
| **Knowledge Vault** | PostgreSQL-backed technical & DSA notes (`vault_note`) with Markdown preview, `[[slug]]` backlinks, tags, transactional revision history (`vault_note_revision`), and optimistic locking (`version` check returning `409 Conflict` on stale tab edits). | `api/src/main/java/dev/hrishikesh/hub/showcase/NoteController.java`, `web/app/vault/`, `web/components/vault-workspace.tsx` |
| **Study Hub (Owner-only)** | Topic-wise engineering prep workspace (`study_note`) seeded across 6 tracks (**System Design**, **REST API**, **SQL & Databases**, **Java & Spring Boot**, **Microservices & Kafka**, **Docker & CI/CD**). Includes Quiz Mode, spaced-repetition scheduling (`Again / Good / Easy`, `Due Today` filter), and 1-click printable PDF topic cheat sheets. | `api/src/main/java/dev/hrishikesh/hub/showcase/StudyNoteController.java`, `web/app/study/`, `web/components/study-workspace.tsx` |
| **Bookshelf & Reading Journal** | PostgreSQL-backed books, inline chapter takeaways (with Vault/Project links), and dated reading sessions (`book_session`) applied atomically inside `@Transactional` `FOR UPDATE` locks, with optional auto-sync to the Reading habit. | `api/src/main/java/dev/hrishikesh/hub/showcase/BookController.java`, `web/app/books/`, `web/components/modals/book-detail-modal.tsx` |
| **Flexible Habits & Streaks** | Supports `duration`, `check`, `quit`, and `count` habit tracks with private owner-only tracks, mood/slip logging, date-scoped streak resets, and read-time timezone-aware (`hub.timezone=Asia/Kolkata`) streak & bounded 7-day metrics. | `api/src/main/java/dev/hrishikesh/hub/showcase/HabitController.java`, `web/app/habits/`, `web/components/weekly-review-card.tsx` |
| **Private Daily Journal (Owner-only)** | Chronological engineering & life journal (`journal_entry`) with Markdown write/preview, mood/category/tag filters, and 1-click **"Insert Today's Activity"** pulling logged habits, reading sessions, and Study Hub reviews. | `api/src/main/java/dev/hrishikesh/hub/showcase/JournalController.java`, `web/app/journal/`, `web/components/journal-workspace.tsx` |
| **Search (`⌘K` & `/search`)** | Live PostgreSQL full-text search (`websearch_to_tsquery` + `ts_rank`). Public queries search only published projects/notes and public books/habits; Owner queries additionally search drafts, private habits, Study Hub, and Journal. | `api/src/main/java/dev/hrishikesh/hub/showcase/SearchController.java`, `web/components/modals/command-modal.tsx`, `web/components/search-workspace.tsx` |
| **Auth, Proxy & Reliability** | First-party OIDC proxy (`/oauth2/authorization/hub` → `/login/oauth2/code/hub` → `/logout`) keeps `HUBSESSION` first-party on the Web domain. All 23+ Next.js `/api/owner/**` routes share `web/lib/owner-proxy.ts` (timeouts, CSRF token lookup, unified `401`/`502`/`504` errors, binary-safe forwarding). Explicit `ApiOutageBanner` prevents silent sample fallback when `HUB_API_URL` is configured. | `api/src/main/java/dev/hrishikesh/hub/OwnerSecurity.java`, `web/lib/owner-proxy.ts`, `web/app/login/`, `web/components/api-outage-banner.tsx` |
| **Backup & Export (Owner-only)** | `GET /api/owner/export` downloads a complete read-only PostgreSQL JSON snapshot (`thelifelibrary-backup-YYYY-MM-DD.json`) across all 10 tables from the header or Weekly Review card. | `api/src/main/java/dev/hrishikesh/hub/showcase/ExportController.java`, `web/app/api/owner/export/route.ts` |

---

## 2. Running the Project

### A. Local Development (Windows / Linux / macOS)
Prerequisites: **Java 21**, **Maven 3.9+**, **Node.js 22+**, **PostgreSQL 16**, and an OIDC provider (local Keycloak or Auth0 dev tenant).

1. Configure `web/.env.local`:
   ```env
   HUB_API_URL=http://127.0.0.1:8080
   HUB_WEB_URL=http://127.0.0.1:3000
   ```
2. On the provisioned Windows workspace (tools under git-ignored `.local/`):
   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .local/start-id.ps1
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .local/start-api.ps1
   npm.cmd --prefix web run dev -- --hostname 127.0.0.1
   ```
   - Web: `http://127.0.0.1:3000` · API: `http://127.0.0.1:8080` · Local Keycloak: `http://127.0.0.1:8180` · Postgres: `127.0.0.1:55432`.
3. Never commit `.local/`, `.env`, `.env.local`, database files, or OIDC client secrets.

### B. Full Stack via Docker Compose
- **Smoke / CI stack (3 containers — Postgres + API + Web):**
  ```bash
  docker build -t ghcr.io/hkbharti/thelifelibrary-api:local ./api
  docker build -t ghcr.io/hkbharti/thelifelibrary-web:local ./web
  API_IMAGE=ghcr.io/hkbharti/thelifelibrary-api:local \
  WEB_IMAGE=ghcr.io/hkbharti/thelifelibrary-web:local \
  bash scripts/smoke-test-containers.sh
  ```
- **Self-hosted Compose stack (`docker-compose.yml` + Caddy HTTPS):** copy `.env.example` to `.env`, populate secrets, and run `./scripts/deploy.sh`.

### C. Hosted Production (GitHub Actions → GHCR → Render)
- **Live Web:** `https://thelifelibrary-web.onrender.com`
- **Live API:** `https://thelifelibrary-api.onrender.com`
- **Identity Provider:** Auth0 OIDC (`HUB_OWNER` set to owner's exact Auth0 `sub`).
- **Canonical Release Runner:** `.github/workflows/release.yml` runs on every push to `main`, builds SHA-tagged images, runs `scripts/smoke-test-containers.sh`, pushes verified images to GHCR, and triggers `RENDER_API_DEPLOY_HOOK` and `RENDER_WEB_DEPLOY_HOOK`. `Jenkinsfile` defaults to `RELEASE_ACTION=verify` so Jenkins never races GitHub Actions.

---

## 3. Verification Checklists

### Automated Tests & Typechecks
```powershell
# Backend: full EmbeddedPostgres + Flyway (V1..V14) integration test suite
$env:JAVA_HOME='D:\Projects\TheLifeLibrary\.local\jdk-21.0.13.1+2'
.\.local\maven\bin\mvn.cmd -o -f api/pom.xml -B test

# Frontend: TypeScript + production Next.js build
npm.cmd --prefix web run typecheck
npm.cmd --prefix web run build
```

### Verifying Owner Sign-In (Local & Hosted)
1. **Automated OAuth proxy test:** `OwnerOAuthProxyFlowTest` verifies `/oauth2/authorization/hub` → callback → `HUBSESSION` cookie → CSRF token → Owner write → `/logout` session invalidation.
2. **Manual browser check:**
   - Visit `/login` — verify API health pre-warmer reports ready, click **Continue to Owner Sign-In**.
   - Confirm callback returns to `/login/oauth2/code/hub` on the **web origin** (not the raw API origin) and redirects to `/`.
   - Confirm Owner tabs (`Projects`, `Vault`, `Study`, `Books`, `Habits`, `Journal`) appear and a write (e.g., logging a habit or saving a draft) persists across a hard page refresh.
   - Open an incognito window and verify `/api/owner/notes`, `/api/owner/study`, `/api/owner/journal`, and `/api/owner/export` all return `401`.
   - Click **Logout** and confirm `HUBSESSION` is cleared and Owner controls disappear.

### Verifying Flyway Migrations
- Every Maven test run boots a clean `EmbeddedPostgres` instance and executes all migrations from `V1` through the latest `V*` in `api/src/main/resources/db/migration/`.
- On production PostgreSQL, confirm migration status with:
  ```sql
  SELECT installed_rank, version, description, success, installed_on
  FROM flyway_schema_history
  ORDER BY installed_rank DESC
  LIMIT 10;
  ```
- Never modify an already-applied migration file; always add a new forward-only, backward-compatible `V<N+1>__*.sql` migration.

### Recovering from a Failed Release
See the step-by-step rollback and database restore runbook in [`docs/DEPLOYMENT.md`](DEPLOYMENT.md#recovery-from-a-failed-release).
