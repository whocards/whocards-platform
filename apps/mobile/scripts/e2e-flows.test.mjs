import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

import {flowsFor, RULES} from './e2e-flows.mjs'

const E2E = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e')

void test('a mapped screen runs its flows only', () => {
  assert.deepEqual(flowsFor(['apps/mobile/src/components/pick-player.tsx']), ['pick-a-card'])
  assert.deepEqual(flowsFor(['apps/mobile/src/lib/play-link.ts', 'apps/mobile/src/lib/games.ts']), [
    'deep-link-back',
    'deep-link-warm-override',
    'game-persist',
  ])
})

void test('an unmapped app file, native config or a shared package runs everything', () => {
  assert.equal(flowsFor(['apps/mobile/src/lib/answer-queue.ts']), 'all')
  assert.equal(flowsFor(['apps/mobile/app.json']), 'all')
  assert.equal(flowsFor(['packages/decks/src/index.ts']), 'all')
  assert.equal(flowsFor(['pnpm-workspace.yaml']), 'all')
  assert.equal(flowsFor(['patches/@expo__ui.patch']), 'all')
})

void test('a changed flow runs itself; other apps and unit tests run nothing', () => {
  assert.deepEqual(flowsFor(['apps/mobile/e2e/theme-persist.e2e.ts', 'apps/website/x.ts']), [
    'theme-persist',
  ])
  assert.deepEqual(flowsFor(['apps/mobile/src/lib/__tests__/games.test.ts']), [])
})

void test('every flow a rule names exists', () => {
  for (const flow of new Set(RULES.flatMap(([, flows]) => flows)))
    assert.ok(existsSync(path.join(E2E, `${flow}.e2e.ts`)), flow)
})
