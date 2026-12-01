import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {test} from 'node:test'

import {createGateLog, failingLines} from './gate-log.mjs'

void test('failingLines picks the error lines and leaves warnings out', () => {
  const out = 'CompileC a.o\nwarning: unused\nerror: no such module\n** BUILD FAILED **\nlast'
  assert.deepEqual(failingLines(out), ['error: no such module', '** BUILD FAILED **'])
})

void test('failingLines falls back to the last lines when nothing looks like an error', () => {
  assert.deepEqual(failingLines('a\nb\nc', 2), ['b', 'c'])
})

void test('step keeps the output in the log, not the terminal, and throws naming the log', () => {
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), 'gate-')), 'gate.log')
  const {step, summary} = createGateLog(file)
  assert.match(step('ok', 'echo kept-in-log'), /kept-in-log/)
  assert.throws(() => step('bad', 'echo "error: boom" && exit 3'), new RegExp(file))
  assert.match(readFileSync(file, 'utf8'), /kept-in-log[\s\S]*error: boom/)
  assert.match(summary(), /ok\n.*bad \(failed\)/)
})
