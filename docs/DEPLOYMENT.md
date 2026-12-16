# Release Flow, Jenkins CI/CD & Hosting Guide

TheLifeLibrary follows an **immutable artifact release pipeline**:
1. **Build & Test (Jenkins):** Runs Maven integration tests (`Java 21 + EmbeddedPostgres`) and Next.js (`typecheck + build`) in parallel.
2. **Build Docker Images:** Builds `ghcr.io/hkbharti/thelifelibrary-api:<git-sha>` and `ghcr.io/hkbharti/thelifelibrary-web:<git-sha>` (plus `:latest`).
3. **Ephemeral Container Smoke Test:** Boots a fresh `postgres:16` + built `api` + built `web` stack via `docker-compose.smoke.yml` and runs `scripts/smoke-test-containers.sh` to verify Flyway migrations, `/actuator/health`, public APIs, search relevance (`cpu scheduling round robin`), the `401` Owner RBAC gate, and Next.js SSR pages.
4. **Publish to GHCR:** Only if every test & container smoke check passes does Jenkins push both verified images to **GitHub Container Registry (`ghcr.io`)**.
5. **Deploy to Render:** Jenkins triggers Render Deploy Hooks so Render runs the exact verified GHCR images — zero rebuilds on Render.

---

## Option 1: Jenkins (or GitHub Actions) → GHCR → Render (Recommended Release Flow)

> **Single Canonical Release Runner:** `.github/workflows/release.yml` is the canonical production release pipeline on `main` — it builds, runs `scripts/smoke-test-containers.sh`, pushes immutable `sha-<short>` + `latest` images (logging exact GHCR digests), and triggers `RENDER_API_DEPLOY_HOOK` / `RENDER_WEB_DEPLOY_HOOK`. `Jenkinsfile` defaults to `RELEASE_ACTION=verify` (build + smoke test only) so Jenkins never races GitHub Actions on Render deployments unless you explicitly choose `publish` or `deploy`.
>
> **Database Restore Rehearsal:** Run `bash scripts/rehearse-backup-restore.sh` to verify `pg_dump` → `pg_restore` round-trip integrity against an ephemeral `postgres:16` container with all Flyway migrations (`V1..V11`).

### 1. Create GitHub Container Registry (GHCR) Token (for Jenkins)
1. Go to GitHub → **Settings → Developer settings → Personal access tokens (Classic)** → Generate token with `write:packages` and `read:packages`.
2. In **Jenkins → Manage Jenkins → Credentials**, add:
   - **`ghcr-credentials`** (*Username with password*): username `hkbharti`, password `<your-github-pat>`.

### 2. Provision Services on Render
You can import [`render.yaml`](../render.yaml) via **Render → New → Blueprint** or create the 3 resources manually:

1. **PostgreSQL Database (`thelifelibrary-db`)**
   - Copy its host/port/database into `HUB_DB_URL` using JDBC format:
     `jdbc:postgresql://<render-db-host>:5432/hub?sslmode=require`
2. **Web Service 1 — `thelifelibrary-api`**
   - Source: **Existing Image** → `ghcr.io/hkbharti/thelifelibrary-api:latest`
   - Health Check Path: `/actuator/health`
   - Environment variables:
     - `HUB_DB_URL`, `HUB_DB_USER`, `HUB_DB_PASSWORD`
     - `HUB_WEB_URL=https://<your-web>.onrender.com`
     - `HUB_COOKIE_SECURE=true`
     - `HUB_OWNER=<your-oidc-subject-uuid>`
     - `SPRING_SECURITY_OAUTH2_CLIENT_PROVIDER_HUB_ISSUER_URI`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_CLIENT_ID`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_CLIENT_SECRET`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_SCOPE=openid,profile,email`
     - `SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_HUB_REDIRECT_URI=https://<your-web>.onrender.com/login/oauth2/code/hub`
     - `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI`
3. **Web Service 2 — `thelifelibrary-web`**
   - Source: **Existing Image** → `ghcr.io/hkbharti/thelifelibrary-web:latest`
   - Environment variables:
     - `HUB_API_URL=https://<your-api>.onrender.com`
     - `HUB_WEB_URL=https://<your-web>.onrender.com`
     - `NEXT_PUBLIC_HUB_API_URL=https://<your-api>.onrender.com`

*(If your GHCR packages are private, add your GHCR credentials under Render → Account Settings → Registry Credentials, or set both GHCR packages to Public in GitHub Packages.)*

### 3. Wire Render Deploy Hooks into Jenkins
1. On each Render service, open **Settings → Deploy Hook** and copy the URL.
2. In **Jenkins → Manage Jenkins → Credentials**, add two **Secret text** credentials:
   - **`render-api-deploy-hook`**
   - **`render-web-deploy-hook`**
3. Create a Jenkins **Pipeline** (or **Multibranch Pipeline**) pointing to `https://github.com/hkbharti/TheLifeLibrary.git` with Script Path `Jenkinsfile`.

---

## Option 2: Self-Hosted Single Linux VPS (Docker Compose + Caddy Auto-HTTPS)

If you prefer self-hosting on DigitalOcean, Hetzner, AWS EC2, or Oracle Free Tier:

1. Point DNS `A` records (`yourdomain.com`, `api.yourdomain.com`, optionally `id.yourdomain.com`) to your VPS IP.
2. Clone the repo to `/opt/thelifelibrary`, copy `.env.example` to `.env`, and fill in secrets.
3. Run:
   ```bash
   chmod +x scripts/deploy.sh scripts/backup-db.sh
   ./scripts/deploy.sh
   ```
   *(Add `COMPOSE_PROFILES_ARGS="--profile auth"` to also run self-hosted Keycloak.)*
4. Schedule daily PostgreSQL backups:
   ```bash
   (crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/thelifelibrary && ./scripts/backup-db.sh >> /var/log/thelifelibrary-backup.log 2>&1") | crontab -
   ```

---

## OIDC / Auth0 / Keycloak Production Checklist
- **Allowed Callback / Redirect URI:** `https://<web-domain>/login/oauth2/code/hub` (proxied first-party to `thelifelibrary-api` so `HUBSESSION` stays first-party on the web origin)
- **Allowed Logout / Post Logout Redirect URI:** `https://<web-domain>/login?signedOut=1`
- **Allowed Web Origins:** `https://<web-domain>`
- Copy your owner user's exact OIDC subject (`sub` — in Auth0, the **User ID** such as `auth0|...`) into `HUB_OWNER` so only your account passes `OwnerSecurity`.
