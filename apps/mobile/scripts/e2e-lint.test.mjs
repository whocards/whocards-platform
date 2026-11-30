import assert from 'node:assert/strict'
import {readdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

const E2E = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e')
// A point written as a number: `tapAt({x: 40, y: 120})` misses on another screen size (it did, on the foldable).
const LITERAL_POINT = /\b(tapAt|swipe)\((?:[^()]|\([^()]*\))*?\b[xy]:\s*-?\d+(?:\.\d+)?\s*[,}]/s

void test('the rule catches a literal point and passes a derived one', () => {
  assert.match('screen.tapAt({x: 40, y: 120})', LITERAL_POINT)
  assert.match('screen.swipe({from: {x: 10, y}, to: {x: 300, y}})', LITERAL_POINT)
  assert.doesNotMatch(
    'screen.tapAt({x: box.x + box.width / 2, y: Math.round(box.y * 2)})',
    LITERAL_POINT
  )
  assert.doesNotMatch('screen.tapAt({x: 0.5 * box.width + box.x, y: box.y})', LITERAL_POINT)
})

void test('no flow taps or swipes a literal point: derive it from an element on screen', () => {
  for (const file of readdirSync(E2E).filter((f) => f.endsWith('.ts'))) {
    const hit = LITERAL_POINT.exec(readFileSync(path.join(E2E, file), 'utf8'))
    assert.equal(hit, null, `${file}: ${hit?.[0]}`)
  }
})
