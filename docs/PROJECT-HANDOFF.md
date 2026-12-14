# TheLifeLibrary project handoff

Use this file as context when continuing the project in another coding agent. Start from the private [GitHub repository](https://github.com/hkbharti/TheLifeLibrary), branch `main`, last pushed project commit `e9360ab`. Read `README.md`, `docs/IMPLEMENTATION-PLAN.md`, and the relevant source before editing. The implementation plan contains early prototype descriptions. Treat the source and the status below as the current state.

## Completed work

| Area | What works today | Main files |
| --- | --- | --- |
| Overview | Vertical portfolio with résumé-backed profile, TCS and MetaBrix experience, outcomes, awards, skills, education, certifications, projects, contact links, and a latest-notes preview. | `web/app/page.tsx`, `web/app/overview.module.css`, `web/lib/portfolio.ts` |
| Projects | Listing and separate write-ups for the Personal Knowledge Hub and the résumé’s CPU Scheduling Algorithms Visualizer. The visualizer write-up covers FCFS, SJF, SRT, and Round Robin. | `web/app/projects/` |
| Header and theme | Sticky two-row navbar with HB identity and Portfolio badge. The action row includes Introduction, Search, Owner Login, a green résumé document icon, and a sun/moon toggle. The lower row contains page links and highlights the current tab. Theme follows the system initially and remembers a manual choice in the browser. | `web/app/layout.tsx`, `web/app/navigation.tsx`, `web/app/header-actions.tsx`, `web/app/globals.css` |
| Introduction | Slide-out recruiter brief with four metrics, TCS recognition, skills, education, résumé PDF link, and copy-email and copy-phone controls. | `web/app/header-actions.tsx`, `web/app/globals.css` |
| Résumé | Standalone accessible résumé page and original downloadable PDF. The top icon opens a scrollable formatted CV modal with Copy Text, A4 Print / Save PDF, and close controls. | `web/app/resume/`, `web/app/resume-preview.tsx`, `web/public/` |
| Knowledge Vault | Spring serves published notes from PostgreSQL. The list has keyword search and topic filters with loading, empty, and error states. Unknown, draft, and future-dated notes are excluded from public detail reads. Overview uses the same source and shows up to three notes. The web app uses sample content when `HUB_API_URL` is unset. | `web/app/vault/`, `web/lib/vault.ts`, `api/src/main/java/dev/hrishikesh/hub/showcase/NoteController.java`, `api/src/main/resources/db/migration/` |
| Bookshelf and Habits | Sample reading cards and an eight-week practice chart with an expandable data table. | `web/app/books/`, `web/app/habits/` |
| Owner sign-in | Keycloak OIDC login, Spring Security owner checks, and a protected Studio landing page. The owner is configured by account subject. The app uses a server-managed session and CSRF-protected sign-out. Local sign-out ends the Hub session. | `web/app/login/`, `web/app/studio/`, `web/lib/owner.ts`, `api/src/main/java/dev/hrishikesh/hub/OwnerSecurity.java` |
| Git and local setup | Clean four-commit baseline on `main` covering workspace setup, API, frontend, and documentation. Remote `main` was verified to match local HEAD. Local credentials, data, dependencies, and build output are excluded. | `.gitignore`, `TheLifeLibrary.code-workspace`, `README.md` |

## How to run the project

The web app uses Next.js 16.5.1, React 19.2, TypeScript, and CSS. The API uses Java 21, Spring Boot 4.2.0, Spring MVC and Security, JDBC, PostgreSQL, Flyway, and Maven. Next.js fetches Vault content from Spring on the server.

On the previously provisioned Windows checkout, start the following commands in separate PowerShell terminals from the project root. Wait for Keycloak before starting the API. The API launcher starts PostgreSQL if needed.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .local/start-id.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .local/start-api.ps1
npm.cmd --prefix web run dev -- --hostname 127.0.0.1
```

- Website at `http://127.0.0.1:3000`, Spring API at `http://127.0.0.1:8080`, Keycloak at `http://127.0.0.1:8180`, and PostgreSQL on loopback port `55432`.
- The web checkout uses `HUB_API_URL=http://127.0.0.1:8080` in `web/.env.local`. A fresh clone needs its own service setup and configuration. The ignored `.local` directory holds the provisioned tools, database, launcher scripts, and credentials.
- Keep secrets, passwords, tokens, and database files out of prompts and Git. Read credentials only from the local configuration when needed.

## Verification and open checks

- The frontend production build and TypeScript checks passed. The Maven integration test passed on Java 21 against temporary PostgreSQL.
- Local HTTP checks passed for the public routes, both project write-ups, the résumé PDF, and the database-backed note `/vault/first-note`. A missing note returned 404. The API reported healthy.
- End-to-end HTTP sign-in checks confirmed successful owner access, rejection of the configured visitor account, and application sign-out.
- Browser checks for desktop and mobile appearance, theme switching and persistence, clipboard actions, and résumé printing are pending.
- Header Search and Ctrl+K or ⌘K currently lead to the Vault. Global and semantic search are future features. The CPU project is a write-up. A browser simulator, recruiter preview, and Log Entry controls are future work.

## Design references and next milestone

The earlier prototype was `Hrishikesh-complete-website.html` alongside the original project folder. The final navbar, Introduction, and résumé modal screenshots supplied in the Codex conversation refined that prototype. Attach those screenshots to the new agent conversation if the task involves the UI. Keep the compact dark header layout, theme support, and current working links.

The **Owner Dashboard** is available at `/studio`. Projects now use PostgreSQL, with public reads for published projects and owner controls for drafts, publishing, editing, and deletion. The project case studies share the `/projects/[slug]` route, and the CPU case study includes an interactive simulator. The DSA, Bookshelf, and Habits logging controls currently update browser state.

The next milestone is an authenticated Vault note editor for creating and editing drafts, previewing, publishing, and withdrawing notes. Use the existing Keycloak session and Spring owner checks for writes. Verify that visitors cannot write, drafts remain private, published notes appear in the Vault, and withdrawn notes disappear.
