#!/usr/bin/env node
// PreToolUse hook: refuses `gh pr merge --auto`, and a merge while a review bot's thread is unanswered
// or, when no bot reviewed, before a /code-review comment (scripts/ci/review-diff.mjs MARKER) is on the PR.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const MARKER = '<!-- claude-review -->'

/** The PR number and repo a `gh pr merge` command names, or null when the command merges nothing. */
export function parseMerge(command) {
  const m = /(?:^|[;&|(]|\b(?:then|do))\s*gh\s+pr\s+merge\b([^;&|\n]*)/m.exec(command)
  if (!m) return null
  const words = m[1].trim().split(/\s+/)
  const repoAt = words.findIndex((w) => w === '-R' || w === '--repo')
  const repo =
    repoAt === -1 ? words.find((w) => w.startsWith('--repo='))?.slice(7) : words[repoAt + 1]
  // shortcut: a PR named by branch is read as the current branch's PR; name it by number or URL.
  const pr = words.map((w) => /^(\d+)$|\/pull\/(\d+)/.exec(w)).find(Boolean)
  return {auto: words.includes('--auto'), pr: pr ? (pr[1] ?? pr[2]) : null, repo}
}

/** Why the merge must wait, or null. `pr` is the GraphQL pullRequest node below. */
export function refusal(pr, bots) {
  const isBot = (login) => bots.includes(login)
  const reviewed = pr.reviews.nodes.some((r) => isBot(r.author?.login))
  const open = pr.reviewThreads.nodes.filter((t) => {
    const [first, ...replies] = t.comments.nodes
    return (
      !t.isResolved && isBot(first?.author?.login) && !replies.some((c) => !isBot(c.author?.login))
    )
  })
  if (open.length)
    return (
      `${open.length} review-bot thread(s) have no answer. Fix or reply on each thread, then merge:\n` +
      open.map((t) => `- ${t.comments.nodes[0].url}`).join('\n')
    )
  if (!reviewed && !pr.comments.nodes.some((c) => c.body.trimStart().startsWith(MARKER)))
    return `No review bot reviewed this PR. Run the code-review skill, deal with its findings, and post them as a PR comment starting with ${MARKER} (one \`path:line — summary\` per line, or "no findings").`
  return null
}

const QUERY = `query($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){pullRequest(number:$n){
  reviews(first:100){nodes{author{login}}}
  comments(first:100){nodes{body}}
  reviewThreads(first:100){nodes{isResolved comments(first:50){nodes{url author{login}}}}}}}}`

/** The merge a Bash `gh pr merge` or T3's pull_request_merge tool asks for, or null. */
export function mergeOf({tool_name: tool, tool_input: input = {}}) {
  if (tool === 'Bash') return parseMerge(input.command ?? '')
  if (tool?.endsWith('pull_request_merge'))
    return {
      auto: Boolean(input.auto),
      pr: input.number ? String(input.number) : null,
      repo: input.repository,
    }
  return null
}

function check(merge) {
  if (!merge) return null
  if (merge.auto)
    return 'No `--auto`: merge by hand once checks are green and every bot thread is answered.'
  const gh = (...args) => execFileSync('gh', args, {cwd: ROOT, encoding: 'utf8'}).trim()
  const repoArgs = merge.repo ? ['-R', merge.repo] : []
  const {number, url} = JSON.parse(
    gh('pr', 'view', ...(merge.pr ? [merge.pr] : []), ...repoArgs, '--json', 'number,url')
  )
  const [owner, name] = new URL(url).pathname.split('/').slice(1, 3)
  const data = JSON.parse(
    gh(
      'api',
      'graphql',
      '-f',
      `query=${QUERY}`,
      '-F',
      `owner=${owner}`,
      '-F',
      `name=${name}`,
      '-F',
      `n=${number}`
    )
  )
  const config = JSON.parse(readFileSync(path.join(ROOT, '.factory', 'config.json'), 'utf8'))
  const bots = Object.values(config.modules.reviewBots.bots).map((b) => b.login)
  return refusal(data.data.repository.pullRequest, bots)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const input = JSON.parse(readFileSync(0, 'utf8'))
  let reason
  try {
    reason = check(mergeOf(input))
  } catch (error) {
    reason = `could not read the PR's reviews, so the merge waits: ${error.message.split('\n')[0]}`
  }
  if (reason) {
    process.stderr.write(`merge-guard: ${reason}\n`)
    process.exit(2)
  }
}
