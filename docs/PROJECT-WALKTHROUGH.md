# TheLifeLibrary implementation and model guide

## What is built

The project consists of a Next.js web app and a separate Spring Boot API scaffold. The web app reads local sample content and can run by itself. The original HTML file served as the visual reference for the Overview.

| Route | Current behavior |
| --- | --- |
| `/` | Professional overview with profile, social links, TCS experience, example notes, Bookshelf and Habits shortcuts, and the featured project. The main sections flow vertically. |
| `/projects` | A case study for the personal knowledge hub covering the problem, architecture, current milestone, and next milestone. |
| `/vault` | Instant, case-insensitive keyword filtering across sample note titles, topics, and body text. Shows a result count and an empty state. |
| `/vault/[slug]` | Individual sample notes, with code where available. An unknown slug returns a 404. |
| `/books` | Three sample books with authors and takeaway cards. |
| `/habits` | An eight-week sample practice chart and an expandable table containing the same data. |

## How the Overview is put together

1. `web/app/layout.tsx` provides the shared page shell and sticky top header. It also defines site metadata and the skip-to-content link.
2. `web/app/navigation.tsx` reads the current path with Next.js `usePathname`. It highlights the current tab and marks the Vault as the current section when a note is open.
3. `web/app/page.tsx` defines the home page sections and uses Next.js links to connect them to existing routes. It imports sample notes directly from `web/lib/notes.ts`.
4. `web/app/globals.css` defines the dark theme, header, shared UI styles, and general responsive rules.
5. `web/app/overview.module.css` scopes the Overview card and section styles to that page. The header tabs scroll horizontally when space is tight.

## Technology stack

| Technology | Where it is used | Role |
| --- | --- | --- |
| Next.js 16.5.1 App Router | `web/app/` | Maps files to routes and prerenders the public pages and known note URLs during the production build. |
| React 19.2 and TypeScript | `web/app/`, `web/lib/` | Define components and local data. The navigation and Vault search run in the browser where route state and input state are needed. |
| CSS and CSS Modules | `globals.css`, `overview.module.css` | Provide the shared theme and the page-specific responsive layout. |
| Node.js and npm | `web/package.json`, `web/package-lock.json` | Run the development server, production build, and TypeScript checks. |
| Java 21 and Spring Boot 4.2.0 | `api/pom.xml`, `api/src/main/java/` | Configure the API scaffold. Spring MVC maps `GET /api/public/profile` to a Java record that it serializes as JSON. |
| Spring Boot Actuator and Maven | `api/pom.xml`, `application.properties` | Actuator provides the health endpoint at `/actuator/health`. Maven resolves dependencies and builds the API. The configured API port is 8080. |

**Current data flow.** Browser → Next.js page → local TypeScript data or sample values in React components. The separate API currently returns a fixed profile response. Connecting the web app to Spring, adding PostgreSQL and Flyway, and building owner sign-in, publication workflows, GitHub data, and semantic search are future milestones. Docker and Jenkins appear in the profile as experience.

## Run and verify

From the repository root in PowerShell:

```powershell
npm.cmd --prefix web run dev
npm.cmd --prefix web run build
npm.cmd --prefix web run typecheck
```

Open http://localhost:3000 after starting the dev server. Run the build and type check separately from the dev server. The production build passed and generated the five public pages and three note details. Desktop and mobile browser validation is pending.

The API requires Java 21 and Maven. This machine currently reports Java 18 and PowerShell cannot find Maven. Backend compilation and endpoint smoke tests are pending. Once those prerequisites are available, run `mvn -f api/pom.xml spring-boot:run` to start the API.

## Which model to use

**Start with GPT-6.2 Sol for routine implementation.** Use the light or low setting, where available, for a clearly scoped frontend change. Start with medium effort for work that spans the frontend and API or requires debugging. Availability depends on the picker and plan. [OpenAI model selection guide](https://developers.openai.com/api/docs/guides/model-selection)

| Task in this project | Model |
| --- | --- |
| Edit labels, copy, or a clearly described spacing rule | GPT-6 Luna at low effort |
| Build a page, add search filters, or integrate a REST endpoint | GPT-6.2 Sol, with effort based on scope |
| Compare a screenshot with the HTML reference | GPT-6.1 Terra |
| Design authentication and publishing rules, plan a migration, or debug a difficult cross-service failure | GPT-6.3 Astra for the design or diagnosis, then Sol for implementation once the decisions are clear |

### Reduce token use and rework

- Give each task one outcome and name the files or route involved. For visual work, point to the relevant HTML section and attach the screenshot showing the issue.
- Reference this file and the repository paths in a fresh task. Reuse the same session for closely related corrections so the model can use the context already established.
- Ask for a small verification report with the changes, checks, and any blockers. Request a detailed walkthrough when you want to learn how the code works.
- Track usage and verification results across a few comparable tasks. Token count, cost per token, and rework all affect the total cost.

### Example prompt

> Update the Projects page at `web/app/projects/page.tsx` to follow the Featured Engineering Projects section in the reference HTML. Keep the shared top navigation and current project facts. Make the page usable at 390 px and 1440 px. Run the frontend build and summarize the changed files, checks, and blockers.
