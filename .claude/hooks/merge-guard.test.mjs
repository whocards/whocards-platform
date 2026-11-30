import assert from 'node:assert/strict'
import {test} from 'node:test'

import {MARKER, mergeOf, parseMerge, refusal} from './merge-guard.mjs'

const BOTS = ['greptile-apps', 'coderabbitai']
const thread = (isResolved, ...logins) => ({
  isResolved,
  comments: {nodes: logins.map((login, i) => ({url: `u${i}`, author: {login}}))},
})
const pr = ({reviews = [], comments = [], threads = []} = {}) => ({
  reviews: {nodes: reviews.map((login) => ({author: {login}}))},
  comments: {nodes: comments.map((body) => ({body}))},
  reviewThreads: {nodes: threads},
})

test('parseMerge reads the PR, repo and --auto, and ignores other commands', () => {
  assert.deepEqual(parseMerge('gh pr merge 12 --squash --delete-branch'), {
    auto: false,
    pr: '12',
    repo: undefined,
  })
  assert.deepEqual(parseMerge('cd x && gh pr merge --auto -R o/r https://github.com/o/r/pull/7'), {
    auto: true,
    pr: '7',
    repo: 'o/r',
  })
  assert.equal(parseMerge('gh pr merge --squash').pr, null)
  assert.equal(parseMerge('gh pr view 12'), null)
  assert.equal(parseMerge('echo gh pr merged'), null)
  assert.equal(parseMerge("echo 'gh pr merge 3'"), null)
  assert.equal(parseMerge('git push\ngh pr merge 3').pr, '3')
})

test('mergeOf covers Bash and the T3 merge tool', () => {
  assert.equal(
    mergeOf({tool_name: 'Bash', tool_input: {command: 'gh pr merge 3 --auto'}}).auto,
    true
  )
  assert.deepEqual(
    mergeOf({tool_name: 'mcp__t3-code__pull_request_merge', tool_input: {number: 4, auto: true}}),
    {
      auto: true,
      pr: '4',
      repo: undefined,
    }
  )
  assert.equal(mergeOf({tool_name: 'Read', tool_input: {}}), null)
})

test('refusal holds a bot thread nobody answered', () => {
  const reason = refusal(
    pr({reviews: ['greptile-apps'], threads: [thread(false, 'greptile-apps')]}),
    BOTS
  )
  assert.match(reason, /1 review-bot thread/)
})

test('refusal lets a thread through once a person replied or it is resolved', () => {
  const threads = [thread(false, 'greptile-apps', 'acharlop'), thread(true, 'coderabbitai')]
  assert.equal(refusal(pr({reviews: ['greptile-apps'], threads}), BOTS), null)
  assert.match(
    refusal(
      pr({reviews: ['greptile-apps'], threads: [thread(false, 'coderabbitai', 'coderabbitai')]}),
      BOTS
    ),
    /no answer/
  )
})

test('refusal asks for a code-review pass when no bot reviewed', () => {
  assert.match(refusal(pr({comments: ['rate limited']}), BOTS), /code-review/)
  assert.equal(refusal(pr({comments: [`${MARKER}\nno findings`]}), BOTS), null)
})
