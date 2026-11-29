import assert from 'node:assert/strict'
import {test} from 'node:test'
import {compare} from './ota.mjs'

void test('publishes only when every platform matches its live build', () => {
  assert.equal(compare({ios: 'a', android: 'b'}, {ios: 'a', android: 'b'}).ok, true)
  assert.equal(compare({ios: 'a', android: 'b'}, {ios: 'a', android: 'x'}).ok, false)
})

void test('a missing live build or local fingerprint never matches', () => {
  assert.equal(compare({ios: 'a', android: 'b'}, {ios: 'a'}).ok, false)
  assert.equal(compare({}, {}).ok, false)
})

void test('names both values and the verdict per platform', () => {
  const {lines} = compare({ios: 'a', android: 'b'}, {ios: 'a', android: 'x'})
  assert.deepEqual(lines, [
    'ios: local a / live a (match)',
    'android: local b / live x (needs a new binary)',
  ])
})
