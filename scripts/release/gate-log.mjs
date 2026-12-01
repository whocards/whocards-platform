// The gate's steps: each one's output goes to a log file, and only a line per step reaches the terminal,
// on stderr, which is what release-it shows when a hook fails (it buffers hook output and drops stdout).
import {execSync} from 'node:child_process'
import {
  appendFileSync,
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'

const FAILING = /error|fail|✗|✖|×|exception|not found|timed out/i

/** The lines worth showing from a failed step's output: the error-looking ones, else its last lines. */
export function failingLines(text, max = 30) {
  const lines = text.split('\n').filter((l) => l.trim())
  const hits = lines.filter((l) => FAILING.test(l) && !/warning/i.test(l))
  return (hits.length ? hits : lines).slice(-max)
}

/** `prefix` marks each terminal line, since two platforms' gates print at once. */
export function createGateLog(file, prefix = '') {
  const say = (text) => console.error(text.replace(/^(?=.)/gm, prefix))
  mkdirSync(path.dirname(file), {recursive: true})
  writeFileSync(file, '')
  const timings = []

  /** Runs `cmd` with its output in the log and returns that output; prints ✓ or ✖ with the time, and the failing lines on ✖. */
  function step(label, cmd, {cwd, env} = {}) {
    const start = Date.now()
    const from = statSync(file).size
    appendFileSync(file, `\n▶ ${label}\n$ ${cmd}\n`)
    const fd = openSync(file, 'a')
    try {
      execSync(cmd, {cwd, env: {...process.env, ...env}, stdio: ['ignore', fd, fd]})
    } catch {
      const seconds = (Date.now() - start) / 1000
      timings.push([label, seconds, 'failed'])
      const out = readFileSync(file).subarray(from).toString()
      say(`   ✖ ${label} failed after ${seconds.toFixed(0)} s. From ${file}:`)
      say(
        failingLines(out)
          .map((l) => `     ${l}`)
          .join('\n')
      )
      throw new Error(`${label} failed (full output: ${file})`)
    } finally {
      closeSync(fd)
    }
    const seconds = (Date.now() - start) / 1000
    timings.push([label, seconds])
    say(`   ✓ ${label} (${seconds.toFixed(0)} s)`)
    return readFileSync(file).subarray(from).toString()
  }

  const summary = () =>
    timings
      .map(
        ([label, s, failed]) =>
          `   ${s.toFixed(0).padStart(5)} s  ${label}${failed ? ' (failed)' : ''}`
      )
      .join('\n')

  return {say, step, summary}
}
