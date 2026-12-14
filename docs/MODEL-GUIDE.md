# Model allocation and task handoffs

Choose by task difficulty. Model labels and availability vary by subscription. Recommendations use the official model catalog checked on December 14, 2026.

| Work | Suggested model | Scope |
| --- | --- | --- |
| Architecture, auth, migrations, transaction design | GPT-6.3 Astra | Decisions and security review |
| Overview, projects, vault, books and habits implementation | GPT-6.2 Sol | One complete vertical feature per task |
| Responsive visual review and wording | GPT-6.1 Terra | Screenshots, alignment and accessibility feedback |
| Small copy changes, seed content and repetitive edits | GPT-6 Luna | Clearly specified, local changes |
| Search evaluation and relevance failures | GPT-6.3 Astra | Experiment design and diagnosis |

Use Sol as the default implementation model. Reserve Astra for decisions with broad consequences. A page does not need a permanently assigned model. A bookshelf card is a small task, while reading progress consistency needs deeper reasoning.

## Keep context useful

Supply the goal, relevant files, current error and acceptance checks. Refer to this README and existing styles instead of pasting the HTML prototype repeatedly. Ask for a bounded change and a short verification report. End each milestone with a concise handoff containing completed work, current commands, unresolved errors and next task. Keep secrets out of prompts. Track actual token usage before judging savings.

## Next implementation prompt

Read README.md and the relevant source files. Implement PostgreSQL-backed public notes with Flyway migrations and Spring REST endpoints. Connect the existing vault and detail routes to the API. Preserve the responsive layout, return 404 for missing or unpublished notes, and verify the normal browsing and search journeys. Report changed files and checks performed.

Source https://developers.openai.com/api/docs/models
