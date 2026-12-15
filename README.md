# TheLifeLibrary

Initial source project for the approved Developer Workspace design.

## Current milestone

Next.js App Router with a sticky, responsive top navigation, overview, project case study, searchable example vault, note detail routes, bookshelf and accessible practice chart. Spring Boot has an initial public profile endpoint and health endpoint. The Overview and Vault read published notes from Spring when HUB_API_URL is configured. Otherwise the web app uses local examples.

See [the project walkthrough and model guide](docs/PROJECT-WALKTHROUGH.md) for the route inventory, technology stack, and model recommendations, and [the deployment & Jenkins CI/CD guide](docs/DEPLOYMENT.md) for Docker, Caddy auto-HTTPS, Jenkins, and VPS/PaaS hosting.

## Local development

Use Node.js 22 or newer and Java 21 with Maven 3.9 or newer.

```powershell
Set-Location web
npm.cmd install
npm.cmd run dev
```

The web app opens at http://localhost:3000.

For database mode, create a PostgreSQL database named hrishikesh_hub owned by the hub role. Set HUB_DB_PASSWORD in the API terminal. Override HUB_DB_URL (JDBC URL) and HUB_DB_USER for other installations. Spring runs Flyway migrations on startup. From the project root run

```powershell
Set-Location api
mvn spring-boot:run
```

Public endpoints are http://localhost:8080/api/public/profile and http://localhost:8080/actuator/health.

Set HUB_API_URL=http://localhost:8080 in web/.env.local and restart Next.js. GET /api/public/notes lists published notes newest first. GET /api/public/notes/{slug} returns 404 for drafts, scheduled notes and unknown slugs. A new database starts empty. For a local smoke test, run this in the development database after startup.

```sql
INSERT INTO vault_note (slug, title, topic, body, published_at)
VALUES ('first-note', 'First note', 'SQL', 'Published from PostgreSQL.', now())
ON CONFLICT (slug) DO NOTHING;
```

### Restart the workspace-local setup

Start local Keycloak first in its own terminal and wait for it to listen on 127.0.0.1 port 8180.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .local/start-id.ps1
```

Use http://127.0.0.1:3000/login with username owner and the password in `.local/owner-password`. Use a separate private window for the visitor account. Hub sign-out ends the application session. Keycloak can still remember the account. The test realm, secrets and launchers are local to this checkout.

If this checkout already has the provisioned tools and database under the ignored
`.local` directory, start the API from the repository root in one terminal.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .local/start-api.ps1
```

In another terminal, run `npm.cmd --prefix web run dev -- --hostname 127.0.0.1`.
The database listens on loopback port 55432 and keeps its data in `.local/database`.
The API uses the local JDK and reads the database password from `.local/db-password`.

## Build checks

```powershell
npm.cmd --prefix web run typecheck
npm.cmd --prefix web run build
mvn -f api/pom.xml verify
```

Dependencies must be installed first. Exact dependency resolution is recorded by package-lock.json after installation.

## Delivery order

1. Verify foundation builds and review the layout on desktop and mobile.
2. Verify the Vault with a persistent development database.
3. Add OIDC owner sign-in, Spring Security JWT validation, ownership enforcement and publication tests.
4. Add persistent books, reading runs, habits and dated sessions.
5. Add GitHub snapshots and evaluated hybrid search with pgvector.
6. Add CI checks, Docker images, deployment, backups and operational checks.

Create one short-lived branch per feature, submit focused PRs and record acceptance checks. Introduce CI with the first verified build. Never port the HTML demo PIN into the real authentication system.
