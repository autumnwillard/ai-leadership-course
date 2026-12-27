# Rubric: my personal agent setup

Score each line 0, 1 or 2. **Ready: 8 or more out of 10, with no 0.** For each score, point to the file and line that earns it.

| # | Criterion | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | **CLAUDE.md** | Missing, or generic advice ("be accurate") | Some real rules, but also one-offs, long procedures or things the agent can read for itself | Only rules you've corrected at least twice, each concrete enough to check, and nothing the agent could find out itself. Two good rules beat ten |
| 2 | **Skill** | Missing, or a SKILL.md with no frontmatter | Valid frontmatter, but the description doesn't say *when* to use it, or you haven't run it in a fresh session | `name` matches the folder, `description` says what and when, it includes a way to check its output, and you've run it in a fresh session on new input |
| 3 | **MCP connection** | None, or one you can't explain | Connected, but with more access than the job needs (write when read would do, a whole drive when one folder would) | Least access for the job, in `.mcp.json` (project scope), and you can name every tool it grants and the command that removes it |
| 4 | **Log** | Empty | 1–2 rows, or rows that only say what the AI did | 3+ rows from real tasks, each saying what you fixed and whether you'd delegate again |
| 5 | **Safety** | Real customer data, secrets or tokens anywhere in the folder | Nothing sensitive, but a hard "never" rule lives only in CLAUDE.md | Nothing sensitive, and any hard "never" is noted as needing a permission rule or hook (U3.3), not just a line in CLAUDE.md |
