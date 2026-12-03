#!/usr/bin/env node
// Guarded OTA: publish to the production channel only when this commit's native fingerprint
// equals the runtime version of the latest finished production store build, per platform.
// Usage: pnpm mobile:ota "<message>"

import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

export const PLATFORMS = ['ios', 'android']

// Returns one line per platform and whether every platform matches.
export function compare(local, live) {
  const lines = PLATFORMS.map((p) => {
    const ok = Boolean(local[p]) && local[p] === live[p]
    const verdict = ok ? 'match' : 'needs a new binary'
    return {ok, text: `${p}: local ${local[p] ?? '?'} / live ${live[p] ?? 'none'} (${verdict})`}
  })
  return {ok: lines.every((l) => l.ok), lines: lines.map((l) => l.text)}
}

const MOBILE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../apps/mobile')
const run = (cmd, args, cwd = MOBILE_DIR) =>
  execFileSync(cmd, args, {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']})
const eas = (...args) => run('pnpx', ['eas-cli@latest', ...args, '--non-interactive'])

// {runtimeVersion, fingerprintSources} of the app checked out at mobileDir.
export const resolveFingerprint = (platform, mobileDir = MOBILE_DIR) =>
  JSON.parse(
    run('npx', ['expo-updates', 'runtimeversion:resolve', '--platform', platform], mobileDir)
  )

function liveRuntime(platform) {
  const [build] = JSON.parse(
    eas(
      'build:list',
      '--platform',
      platform,
      '--status',
      'finished',
      '--build-profile',
      'production',
      '--distribution',
      'store',
      '--limit',
      '1',
      '--json'
    )
  )
  return build?.runtime?.version
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const message = process.argv[2]?.trim()
  if (!message) {
    console.error(
      'mobile:ota: a message is required, e.g. pnpm mobile:ota "v1.1.0 patch 1: fix share (abc1234)"'
    )
    process.exit(1)
  }
  const local = Object.fromEntries(PLATFORMS.map((p) => [p, resolveFingerprint(p).runtimeVersion]))
  const live = Object.fromEntries(PLATFORMS.map((p) => [p, liveRuntime(p)]))
  const result = compare(local, live)
  console.log(result.lines.join('\n'))
  if (!result.ok) {
    console.error(
      '\nmobile:ota: refusing to publish. This change needs a new binary: pnpm release.'
    )
    process.exit(1)
  }
  // EAS's production environment is empty: the EXPO_PUBLIC_* values live in eas.json, as for builds.
  const buildEnv = JSON.parse(readFileSync(path.join(MOBILE_DIR, 'eas.json'), 'utf8')).build
    .production.env
  // One platform at a time: `--platform all` also exports web, whose static render crashes.
  for (const p of PLATFORMS) {
    execFileSync(
      'pnpx',
      [
        'eas-cli@latest',
        'update',
        '--platform',
        p,
        '--channel',
        'production',
        '--environment',
        'production',
        '--message',
        message,
        '--non-interactive',
      ],
      {cwd: MOBILE_DIR, stdio: 'inherit', env: {...process.env, ...buildEnv}}
    )
  }
}
