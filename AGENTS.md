# For coding agents

Before you say a change is done, run `npm run lint`, `npm run typecheck` and `npm test`. Lint takes about a second, so run it after each edit too.

When a lint rule fires, fix the code. If the rule is wrong for that line, disable that one rule on that line and give the reason after `--`.

Before you design or change a lesson, activity or journey in maths, English or science, run `npm run curriculum:brief -- <outcome or lesson id>`. It says what the child should end up able to do and why it matters. Design for that.

`README.md` has the architecture. `research/content/AUTHORING.md` has the rules for content packs.
