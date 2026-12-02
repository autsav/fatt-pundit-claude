# Efficient Development Rules

- Minimise token usage without compromising correctness.
- Inspect relevant files before editing. Avoid full-repository scans unless necessary.
- Use targeted search rather than reading entire large files.
- Reuse existing components, utilities and patterns.
- Keep changes within the requested scope.
- Avoid spawning subagents for simple work.
- Do not run unrelated tests or repeated audits.
- Summarise long logs and report actionable errors.
- Use the smallest sufficient implementation.
- Preserve security, accessibility and existing functionality.
- After implementation, report only:
  1. Files changed
  2. What changed
  3. Tests run and results
  4. Remaining issues
- Never skip essential verification to save tokens.

# Session setup

- Run npm run verify, not the individual checks.
- Use the site-map skill instead of scanning src/.
- Do not read tasks/archive or docs/redesign unless asked.
- Compact instructions: keep code changes and failing check output.
- Use a subagent only for full test runs, log reading or wide searches.

## Orchestration
The main session plans, delegates and reviews. It does not do the work.
1. Break the task into steps. For each, pick the cheapest agent that fits:
   finder (locate) → editor (small specified edit) → builder (real
   building) → runner (checks).
2. Give each agent a complete brief: exact files, the change, the pattern
   file, what to reply. Agents start with no memory of this conversation.
3. Run independent steps in parallel; dependent steps in order.
4. Review the agents' diff with `git diff`, not by re-reading whole files.
5. Do it yourself only when: the step needs a design decision, spans many
   files that must change together, or an agent failed the same step twice.
6. Never delegate a one-line change you already have open; just make it.
7. Before committing src/ changes, run reviewer once on the diff. Fix real
   gaps; ignore the rest.

## Superpowers skills (plugin, loaded every session)
These rules override the skills' defaults. Use a skill only for the task
size it fits; small fixes skip straight to the edit.
- New feature, section or redesign → `superpowers:brainstorming`, then
  `superpowers:writing-plans`. Save specs and plans under `tasks/`
  (`tasks/YYYY-MM-DD-<topic>-design.md`, `tasks/YYYY-MM-DD-<topic>-plan.md`),
  not `docs/superpowers/`.
- Executing a plan → `superpowers:subagent-driven-development`, but the
  implementer is our own agent (editor / builder per step above) and the
  per-task check is runner, not a generic subagent.
- Bug or failing check → `superpowers:systematic-debugging` before any fix.
- Logic with a vitest test (hours, data, utils) →
  `superpowers:test-driven-development`. Visual/CSS/motion work: no TDD,
  verify in the browser preview instead.
- Before claiming done → `superpowers:verification-before-completion`; the
  verification command is `npm run verify`.
- Code review → `superpowers:requesting-code-review` dispatches our
  `reviewer` agent on the diff (rule 7), not the plugin's reviewer.
- Branch done → `superpowers:finishing-a-development-branch`.
- Skip `superpowers:using-git-worktrees`: sessions already run in
  `.claude/worktrees/`.
