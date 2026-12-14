# Page-by-page implementation plan

Use the approved Developer Workspace prototype as the visual reference. Keep the dark palette, desktop sidebar, compact mobile navigation, and aligned cards. Develop one page or independently reviewable workflow per PR. All routes listed below are proposed unless they already exist in the starter.

| Order | Page or workflow | Build and verify |
| --- | --- | --- |
| 1 | Overview · `/` | Present identity, experience, featured project, and recent notes. Verify links, reading order, and mobile layout. Link the actual résumé once supplied. This change implements the main content. |
| 2 | Projects · `/projects` | Show projects with a short problem statement and clearly labeled development status. Verify every card leads to a case study. |
| 3 | Project case study · `/projects/[slug]` | Show constraints, architecture, decisions, verified outcomes, and related notes. Handle unknown slugs and provide architecture text for screen readers. |
| 4 | Résumé · `/resume` | Present an accessible web résumé and add a download when the final PDF is available. Verify titles and links against the supplied résumé. |
| 5 | Vault · `/vault` | Add PostgreSQL and Flyway. Read published notes from Spring REST endpoints and support keyword search, topic filters, and empty, loading, and error states. |
| 6 | Note and DSA detail · `/vault/[slug]` | Render headings, code, alternatives and complexity where relevant. Verify unknown and unpublished entries return 404. |
| 7 | Owner sign-in · `/login` | Add OIDC sign-in with server-side session handling and Spring Security access-token validation. Verify expired sessions and ownership enforcement. |
| 8 | Owner dashboard · `/studio` | Show quick actions for writing, reading and practice. Test anonymous redirects and signed-in navigation. |
| 9 | Note editor · `/studio/notes/new` and `/studio/notes/[id]` | Save drafts, preview, publish and withdraw. Verify drafts stay private and withdrawn content disappears from the public vault and search. |
| 10 | Bookshelf · `/books` | Show reading status and page progress for the intended audience. Verify empty shelves and completed books. |
| 11 | Book detail · `/books/[slug]` | Show takeaways and links to applied ideas. Add owner-only reading logs and verify rereads and progress validation. |
| 12 | Practice · `/habits` | Show published summaries and an accessible chart. Add private logging at `/studio/practice`. Verify weekly grouping in the owner’s timezone and changes to goals. |
| 13 | GitHub activity on Overview | Refresh public repo activity through Spring, display the last success time, and serve the cached snapshot when a refresh fails. |
| 14 | Global search · `/search` | Open from navigation. Start with keyword results, then integrate embeddings through FastAPI and PostgreSQL with pgvector. Compare top-five retrieval and latency against keyword search. Verify fallback and publication filters. |
| 15 | Release | Run browser checks for public navigation, keyboard use, mobile layouts, and owner workflows. Add Dockerized deployment, database backup and restore, and health monitoring. |

Introduce CI after the first reproducible builds. Run frontend type checking and production builds, Maven verification, and database integration checks when migrations land. Use short-lived Git branches and review one working flow at a time. Put screenshot links and acceptance results in each PR. Reuse the existing model guide to choose the model by task complexity.
