# Release Flow, CI/CD, Verification & Recovery Guide

TheLifeLibrary follows an **immutable artifact release pipeline** so production always runs the exact container images that passed smoke testing:

1. **Build Docker Images:** Builds `ghcr.io/hkbharti/thelifelibrary-api:<git-sha12>` and `ghcr.io/hkbharti/thelifelibrary-web:<git-sha12>` (plus `:latest`).
2. **Ephemeral 3-Container Smoke Test:** Boots fresh `postgres:16` + built `api` + built `web` containers via `docker-compose.smoke.yml` and executes `scripts/smoke-test-containers.sh` to verify Flyway migrations (`V1`–`V14`), `/actuator/health`, public APIs, search results, `401` Owner RBAC gates across all private endpoints, and Next.js SSR pages.
3. **Publish Verified Images to GHCR:** Pushes both immutable `sha-<commit>` and `:latest` tags to **GitHub Container Registry (`ghcr.io`)** and prints exact image digests (`RepoDigests`).
4. **Auto-Deploy to Render:** Triggers `RENDER_API_DEPLOY_HOOK` and `RENDER_WEB_DEPLOY_HOOK` so Render pulls the verified GHCR images without rebuilding.

> **Single Canonical Release Runner:** `.github/workflows/release.yml` is the single production release runner on `main`. `Jenkinsfile` defaults to `RELEASE_ACTION=verify` (build + Maven/Next tests + smoke test only) so Jenkins never races GitHub Actions on Render deployments unless you manually choose `publish` or `deploy`.

---

## 1. Hosted Production Setup (GitHub Actions → GHCR → Render)

### Required GitHub Repository Secrets
Under **GitHub Repo → Settings → Secrets and variables → Actions**:
- `RENDER_API_DEPLOY_HOOK` — Deploy Hook URL from Render `thelifelibrary-api` service
- `RENDER_WEB_DEPLOY_HOOK` — Deploy Hook URL from Render `thelifelibrary-web` service

*(GHCR authentication inside GitHub Actions uses the built-in `GITHUB_TOKEN` with `packages: write`.)*

### Render Services (`render.yaml`)
1. **PostgreSQL Database (`thelifelibrary-db`)**
   - JDBC URL format for `HUB_DB_URL`: `jdbc:postgresql://<render-db-host>:5432/hub?sslmode=require`
2. **Web Service 1 — `thelifelibrary-api`**
   - Source: **Existing Image** → `ghcr.io/hkbharti/thelifelibrary-api:latest` (or pin a specific `<git-sha12>` tag during rollback)
   - Health Check Path: `/actuator/health`
   - Required Environment Variables:
     - `HUB_DB_URL`, `HUB_DB_USER`, `HUB_DB_PASSWORD`
     - `HUB_WEB_URL=https://thelifelibrary-web.onrender.com`
     - `HUB_COOKIE_SECURE=true`
     - `HUB_TIMEZONE=Asia/Kolkata`
     - `HUB_OWNER=<exact-oidc-sub>` (e.g., `auth0|...`)
     - `SPRING_SECURITY_OAUTH2_CLIENT_PROVIDER_HUB_ISSUER_URI`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_CLIENT_ID`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_CLIENT_SECRET`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_SCOPE=openid,profile,email`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_REDIRECT_URI=https://thelifelibrary-web.onrender.com/login/oauth2/code/hub`
     - `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI`
3. **Web Service 2 — `thelifelibrary-web`**
   - Source: **Existing Image** → `ghcr.io/hkbharti/thelifelibrary-web:latest`
   - Required Environment Variables:
     - `HUB_API_URL=https://thelifelibrary-api.onrender.com`
     - `HUB_WEB_URL=https://thelifelibrary-web.onrender.com`
     - `NEXT_PUBLIC_HUB_API_URL=https://thelifelibrary-api.onrender.com`

*(Ensure both GHCR packages are set to **Public** under GitHub Packages settings, or configure Render Registry Credentials.)*

### OIDC / Auth0 / Keycloak Production Checklist
- **Allowed Callback URL:** `https://thelifelibrary-web.onrender.com/login/oauth2/code/hub` (proxied first-party from Web to API so `HUBSESSION` is issued on the Web domain)
- **Allowed Logout URL:** `https://thelifelibrary-web.onrender.com/login?signedOut=1`
- **Allowed Web Origins:** `https://thelifelibrary-web.onrender.com`
- **Owner Subject (`HUB_OWNER`):** Must exactly match the OIDC `sub` claim of your owner account; any other authenticated user receives `403 Forbidden` on `/api/owner/**`.

---

## 2. Optional Jenkins Pipeline & Self-Hosted Docker Compose

### Jenkins Credentials (only if using `RELEASE_ACTION=publish` or `deploy`)
- **`ghcr-credentials`** (*Username with password*): GitHub username + Classic PAT with `write:packages, read:packages`
- **`render-api-deploy-hook`** & **`render-web-deploy-hook`** (*Secret text*): Render Deploy Hook URLs

### Self-Hosted Linux VPS (Docker Compose + Caddy Auto-HTTPS)
1. Point DNS `A` records (`yourdomain.com`, `api.yourdomain.com`) to your VPS IP.
2. Clone the repo to `/opt/thelifelibrary`, copy `.env.example` to `.env`, and set production secrets.
3. Run:
   ```bash
   chmod +x scripts/deploy.sh scripts/backup-db.sh
   ./scripts/deploy.sh
   ```
   *(Pass `COMPOSE_PROFILES_ARGS="--profile auth"` to include self-hosted Keycloak.)*
4. Schedule daily PostgreSQL dumps:
   ```bash
   (crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/thelifelibrary && ./scripts/backup-db.sh >> /var/log/thelifelibrary-backup.log 2>&1") | crontab -
   ```

---

## 3. Verifying Sign-In, Migrations & CI Checks

### Pre-Release Automated Verification
- **Backend + Flyway:** Run Maven tests (`mvn -f api/pom.xml test`) to execute all Flyway migrations (`V1`–`V14`) on a clean `EmbeddedPostgres` instance and verify `OwnerOAuthProxyFlowTest`, `BooksAndHabitsTest`, `JournalAndStudyTest`, `ProjectApiTest`, `SearchTest`, and `VaultTest`.
- **Container Smoke Test:** Run `bash scripts/smoke-test-containers.sh` against locally built images to verify:
  - API `/actuator/health` is `UP` and Flyway seed rows load cleanly.
  - Public routes (`/`, `/projects`, `/books`, `/habits`, `/login`, `/search?q=java`, `/resume`, `/sitemap.xml`) return `200`.
  - `/api/health` returns `{"ready":true}`.
  - Anonymous requests to `/api/owner/notes`, `/api/owner/journal`, `/api/owner/study`, and `/api/owner/export` return `401` on both API and Web proxy.
- **Post-Deploy Sign-In Verification:**
  1. Open `https://thelifelibrary-web.onrender.com/login` and wait for the health pill to report API ready.
  2. Sign in with the Owner Auth0 account; confirm redirect back to `/` with `ADMIN` badge visible.
  3. Create/edit an entry or click **Backup JSON** (`/api/owner/export`) to confirm `HUBSESSION` + CSRF round-trip works end-to-end.
  4. Sign out via **Logout** and verify `/api/owner/export` returns `401` with `SESSION_EXPIRED`.

### Database Backup & Restore Rehearsal
Run the automated restore rehearsal before major schema migrations:
```bash
bash scripts/rehearse-backup-restore.sh
```
This boots an ephemeral `postgres:16` container, applies all Flyway migrations, runs `pg_dump`, restores into a fresh database with `pg_restore`, and validates row counts.

---

## 4. Recovery from a Failed Release

### Scenario A: Bad Application Image (No Destructive DB Change)
Because every GitHub Actions release pushes an immutable 12-character SHA tag (`ghcr.io/hkbharti/thelifelibrary-api:<sha12>` and `thelifelibrary-web:<sha12>`):
1. Open the last passing run in **GitHub Actions → Release Docker Images (GHCR + Render)** and copy its `<sha12>` tag from the **"Push verified images to GHCR"** step log.
2. In Render, open `thelifelibrary-api` (and/or `thelifelibrary-web`) → **Settings → Image URL**, temporarily change `:latest` to `:<last-good-sha12>`, and click **Save & Deploy**.
3. Verify `/actuator/health` returns `UP` and `/login` + public pages return `200`.
4. Revert the offending commit on `main` (`git revert <bad-sha> && git push origin main`) so `:latest` is restored to a clean build, then switch Render back to `:latest`.

### Scenario B: Failed Flyway Migration
Flyway executes each PostgreSQL migration inside a transaction, so a syntax or constraint error rolls back automatically and leaves `flyway_schema_history` clean.
1. Inspect the exact error in Render `thelifelibrary-api` deploy logs.
2. Pin Render API back to the previous `:<last-good-sha12>` image immediately so production traffic recovers.
3. If an incomplete migration row was recorded (`success = false` in `flyway_schema_history`), inspect the database, roll back partial DDL manually, delete the failed row (or run Flyway repair), and ship a corrected forward migration.
4. Always follow **Expand-and-Contract** for schema changes (add nullable columns first, backfill, drop old columns only in a later release) so rolling back the application image never breaks against a newer schema.

### Scenario C: Data Corruption / Accidental Deletion
1. Put the API into read-only / maintenance mode or pause writes.
2. Restore from the latest Render automated snapshot or VPS `pg_dump` archive (`scripts/backup-db.sh`), or re-import personal data from your downloaded Owner JSON backup (`/api/owner/export`).
3. Verify row counts across `project_item`, `vault_note`, `study_note`, `book_item`, `habit_track`, and `journal_entry`, then re-enable traffic and confirm `/actuator/health` and Owner sign-in.

---

## 5. Zero Cold-Start Experience on Render Free Tier

Render free web services spin down after 15 minutes of inactivity, which can cause a 30–50 second cold start for a recruiter opening your resume link. Two complementary options keep both services warm:

### Option A: Built-In GitHub Actions Keep-Warm (Active Automatically)
[`.github/workflows/keep-warm.yml`](../.github/workflows/keep-warm.yml) automatically pings both Render services every 10 minutes during daytime/evening hours (`02:00–18:59 UTC` / `07:30 AM – 12:29 AM IST`) and can be triggered manually via **GitHub Actions → Keep Render Services Warm → Run workflow**.

### Option B: External 24/7 Free Monitor (UptimeRobot or cron-job.org — Recommended)
For true 24/7 zero-jitter pings without consuming GitHub Actions minutes, configure **two free HTTP(S) monitors** (10-minute interval, 45–60s request timeout):

| Monitor Name | Method & URL | Interval | Expected Check |
| --- | --- | :---: | --- |
| **TheLifeLibrary API** | `GET https://thelifelibrary-api.onrender.com/actuator/health` | Every `10` min | HTTP `200` (Keyword: `"UP"`) |
| **TheLifeLibrary Web** | `GET https://thelifelibrary-web.onrender.com/` | Every `10` min | HTTP `200` |

**Quick Setup (2 minutes):**
1. Sign in to [UptimeRobot](https://uptimerobot.com/) (Free plan: 50 monitors, 5-min minimum interval) or [cron-job.org](https://cron-job.org/) (Free plan: custom 10-min schedule).
2. Create the two `GET` monitors above (for **API**, optionally set Monitor Type to *Keyword* with `"UP"` so you also get an email alert if PostgreSQL or Spring goes down).
3. Once your external 24/7 monitor is active, you can optionally disable `.github/workflows/keep-warm.yml` in GitHub Actions to save Actions minutes.

