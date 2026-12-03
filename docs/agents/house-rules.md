# House rules

What every agent brief here repeats. A brief points at this file instead.

- **Commits:** `git commit --trailer "Factory-Session: $CLAUDE_CODE_SESSION_ID"`.
- **References:** never a bare `#123`. A PR is `[#123 🔀](https://github.com/whocards/whocards-platform/pull/123)`, an issue `[#123 📋](https://github.com/whocards/whocards-platform/issues/123)`. Unsure which: `gh pr view` / `gh issue view` first.
- **PR bodies:** a few blunt lines on top; the rest in `<details><summary>For AI</summary>`.
- **Pixels:** a visual change ships with screenshots of the changed state in both themes; a new brand look is mocked for Avi first ([AGENTS.md](../../AGENTS.md)).
- **Devices:** simlock leases only, headless; release what you lease; never `open -a Simulator` or boot one yourself ([testing.md](testing.md)).
- **Never:** `pnpm release`, `pnpm mobile:ota`, EAS, a fastlane `upload:true`, or a tag. Reading the stores is fine: `pnpm -F mobile store:status`, or a lane without `upload:true`.
- **Merging:** `gh pr merge <n> --squash --delete-branch`, never `--auto`. First: checks green, every Greptile and CodeRabbit thread fixed or answered; no bot review (failed or rate limited counts as none) means a code-review pass, posted as a PR comment.
- **Tickets and labels:** none new without asking Avi; factory paperwork (claims, memos, odd jobs boxes) is fine.
- **Checks:** `pnpm check` before every push; a new worktree runs `pnpm wt:setup` before any other `pnpm` command ([local-dev.md](local-dev.md)).

## Tool noise

`gh pr view` (and `gh pr create`) on an open PR prints an eight-line `gh event listen` hint on stderr whenever it sees an agent (`CLAUDECODE`, `AI_AGENT` or `CODEX_THREAD_ID` set). gh 2.106 has no config key or env var for it. Ignore it, or drop it for one call: `env -u CLAUDECODE -u AI_AGENT -u CODEX_THREAD_ID gh pr view <n>`.
