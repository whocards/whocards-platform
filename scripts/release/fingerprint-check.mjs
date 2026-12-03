#!/usr/bin/env node
// Fails when this checkout's native fingerprint differs from the ref's (default: the latest v* tag, the
// last binary): such a change can't ship over the air. Usage: pnpm mobile:fingerprint [ref]

import {execFileSync} from 'node:child_process'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {PLATFORMS, resolveFingerprint} from './ota.mjs'

// A package's filePath carries pnpm's peer hash, so packages are keyed by name.
const key = (s) => `${s.type}:${s.name ?? s.filePath ?? s.id}`
const label = (s) => (s.type === 'package' ? `${s.name}@${s.version}` : (s.filePath ?? s.id))

// One line per source added (+), removed (-) or changed (~) between two fingerprints.
export function diffSources(before, after) {
  const was = new Map(before.map((s) => [key(s), s]))
  const now = new Map(after.map((s) => [key(s), s]))
  const lines = []
  for (const [k, s] of now) {
    const old = was.get(k)
    if (!old) lines.push(`+ ${label(s)}`)
    else if (old.hash !== s.hash)
      lines.push(label(old) === label(s) ? `~ ${label(s)}` : `~ ${label(old)} -> ${label(s)}`)
  }
  for (const [k, s] of was) if (!now.has(k)) lines.push(`- ${label(s)}`)
  return lines
}

const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim()

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let ref = process.argv[2]
  if (!ref) {
    try {
      ref = git('describe', '--tags', '--abbrev=0', '--match', 'v*', 'HEAD')
    } catch {
      console.error('no v* tag reachable from HEAD (fetch tags, or pass a ref)')
      process.exit(1)
    }
  }
  const dir = mkdtempSync(path.join(tmpdir(), 'fingerprint-'))
  let added = false
  try {
    git('worktree', 'add', '--detach', dir, ref)
    added = true
    execFileSync(
      'pnpm',
      ['install', '--frozen-lockfile', '--ignore-scripts', '--filter', 'mobile...'],
      {cwd: dir, stdio: ['ignore', 'ignore', 'inherit']}
    )
    let changed = false
    for (const p of PLATFORMS) {
      const was = resolveFingerprint(p, path.join(dir, 'apps/mobile'))
      const now = resolveFingerprint(p)
      if (was.runtimeVersion === now.runtimeVersion) {
        console.log(`${p}: ${now.runtimeVersion} (same as ${ref})`)
        continue
      }
      changed = true
      console.log(`${p}: ${was.runtimeVersion} (${ref}) -> ${now.runtimeVersion}`)
      for (const line of diffSources(was.fingerprintSources, now.fingerprintSources))
        console.log(`  ${line}`)
    }
    if (changed) {
      const msg = `native fingerprint changed vs ${ref}: this change can't ship over the air`
      console.error(process.env.GITHUB_ACTIONS ? `::error title=Native fingerprint::${msg}` : msg)
      process.exitCode = 1
    }
  } finally {
    if (added) git('worktree', 'remove', '--force', dir)
    rmSync(dir, {recursive: true, force: true})
  }
}
