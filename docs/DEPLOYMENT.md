# Deployment & Jenkins CI/CD Guide

TheLifeLibrary ships with:
- Multi-stage non-root Dockerfiles (`api/Dockerfile` and `web/Dockerfile`)
- Local Docker Compose (`docker-compose.yml`)
- Production Docker Compose with automatic Let's Encrypt HTTPS via Caddy (`docker-compose.prod.yml` + `deploy/Caddyfile`)
- Declarative **Jenkins** CI/CD pipeline (`Jenkinsfile`)
- Automated Bash deployment & PostgreSQL backup scripts (`scripts/deploy.sh`, `scripts/backup-db.sh`)
- GitHub Actions CI (`.github/workflows/ci.yml`)

---

## Option 1: Host on a Single Linux VPS (Recommended — DigitalOcean, Hetzner, AWS EC2, or Oracle Free Tier)

A single 2 vCPU / 2 GB RAM Ubuntu 24.04 VPS runs PostgreSQL 16, Spring Boot 4, Next.js 16, Caddy 2 (auto-HTTPS), and optionally Keycloak cleanly.

### 1. Point DNS Records to Your Server IP
Create `A` records pointing to your VPS public IP:
- `yourdomain.com` → `<VPS_IP>` (Next.js portfolio & workbench)
- `api.yourdomain.com` → `<VPS_IP>` (Spring Boot API)
- `id.yourdomain.com` → `<VPS_IP>` (optional self-hosted Keycloak)

### 2. Install Docker & Clone Repo on the VPS
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

sudo mkdir -p /opt/thelifelibrary && sudo chown $USER:$USER /opt/thelifelibrary
git clone https://github.com/hkbharti/TheLifeLibrary.git /opt/thelifelibrary
cd /opt/thelifelibrary
```

### 3. Configure Production Environment
```bash
cp .env.example .env
nano .env
```
Set strong values for:
- `DOMAIN=yourdomain.com`
- `POSTGRES_PASSWORD`
- `HUB_OWNER` (your OIDC `sub` UUID from Keycloak/Auth0)
- `OIDC_ISSUER_URI`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`
- *(Optional)* `HUB_GITHUB_TOKEN` (increases GitHub API rate limit to 5,000 req/hr)

### 4. Deploy with Automatic HTTPS
```bash
chmod +x scripts/deploy.sh scripts/backup-db.sh
./scripts/deploy.sh
```
If you also want to self-host Keycloak on the same VPS:
```bash
COMPOSE_PROFILES_ARGS="--profile auth" ./scripts/deploy.sh
```
Caddy automatically provisions and renews Let's Encrypt TLS certificates for `https://yourdomain.com` and `https://api.yourdomain.com`.

### 5. Schedule Daily PostgreSQL Backups (Cron)
```bash
(crontab -l 2>/dev/null; echo "0 3 * * * cd /opt/thelifelibrary && ./scripts/backup-db.sh >> /var/log/thelifelibrary-backup.log 2>&1") | crontab -
```

---

## Option 2: Jenkins CI/CD Pipeline Setup

The repository includes a ready-to-use `Jenkinsfile` that runs:
1. **Parallel Build & Test**:
   - `mvn -f api/pom.xml -B clean verify` (Java 21 + EmbeddedPostgres integration tests + JUnit report publishing)
   - `npm --prefix web ci && npm --prefix web run typecheck && npm --prefix web run build`
2. **Docker Image Build**: builds `thelifelibrary-api` and `thelifelibrary-web` tagged by `BUILD_NUMBER` and `latest`.
3. **Zero-Downtime Deploy (`main` branch)**: runs `scripts/deploy.sh` using `/opt/thelifelibrary/.env`.
4. **Post-Deploy Smoke Check**: verifies `/actuator/health`, `/api/public/projects`, and Next.js `/` return `200`.

### Required Jenkins Agent Tools & Plugins
- **Agent tools:** Java 21 (`jdk-21`), Maven 3.9+, Node.js 22, Docker + Docker Compose v2 (`jenkins` user in `docker` group).
- **Jenkins plugins:** *Pipeline*, *Git*, *JUnit*, *Timestamper*.
- **Job setup:**
  1. In Jenkins, click **New Item → Multibranch Pipeline** (or **Pipeline**).
  2. Point Branch Source to `https://github.com/hkbharti/TheLifeLibrary.git`.
  3. Set Script Path to `Jenkinsfile`.
  4. Add a GitHub Webhook (`https://<your-jenkins>/github-webhook/`, event: *Just the push event*) for automatic CI/CD on every push to `main`.

---

## Option 3: Managed PaaS Hosting (Railway / Render / Fly.io)

Because both services have self-contained Dockerfiles, you can deploy without managing a VPS:
1. Provision a managed **PostgreSQL 16** database.
2. Deploy **`api/Dockerfile`** as a web service on port `8080` with `HUB_DB_URL`, `HUB_DB_USER`, `HUB_DB_PASSWORD`, `HUB_WEB_URL`, `HUB_COOKIE_SECURE=true`, `HUB_OWNER`, and OIDC env vars.
3. Deploy **`web/Dockerfile`** as a web service on port `3000` with `HUB_API_URL` (internal or public API URL), `HUB_WEB_URL`, and `NEXT_PUBLIC_HUB_API_URL`.

---

## Keycloak / OIDC Production Checklist
- In your Keycloak `hub` realm, configure client `hub-api`:
  - **Valid Redirect URIs:** `https://api.yourdomain.com/login/oauth2/code/oidc`
  - **Valid Post Logout Redirect URIs:** `https://yourdomain.com/login?signedOut=1`
  - **Web Origins:** `https://yourdomain.com`
- Copy your owner user's **ID (UUID)** into `HUB_OWNER` in `.env` so only your account passes `OwnerSecurity`.
