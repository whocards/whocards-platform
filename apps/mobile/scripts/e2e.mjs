// `pnpm -F mobile e2e [--device pro|plus|pixel|duo] [<flow ...> | --changed [<base>]] [e2e run flags]` runs
// the flows in apps/mobile/e2e on a WhoCards device (default `WhoCards iPhone 17 Pro`) that has the app
// installed. `--changed` runs the flows that cover what changed since <base> (default origin/main).
import {execFileSync, spawnSync} from 'node:child_process'
import {existsSync, mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import path from 'node:path'

import {DEVICES, hasApp, MOBILE_DIR, prepare, shutdown} from './devices.mjs'
import {flowsFor} from './e2e-flows.mjs'

const args = process.argv.slice(2)
const at = args.indexOf('--device')
const key = at === -1 ? 'pro' : args.splice(at, 2)[1]
const device = DEVICES[key]
if (!device) {
  console.error(`e2e: --device is one of ${Object.keys(DEVICES).join(', ')}`)
  process.exit(1)
}

const git = (...a) =>
  execFileSync('git', a, {cwd: path.join(MOBILE_DIR, '../..'), encoding: 'utf8'})
    .split('\n')
    .filter(Boolean)

const changedAt = args.indexOf('--changed')
if (changedAt !== -1) {
  const next = args[changedAt + 1]
  const base = next && !next.startsWith('-') ? next : 'origin/main'
  args.splice(changedAt, base === next ? 2 : 1)
  const [since] = git('merge-base', 'HEAD', base)
  const flows = flowsFor([
    ...git('diff', '--name-only', since),
    ...git('ls-files', '--others', '--exclude-standard'),
  ])
  console.error(
    `e2e: changed since ${base}: ${flows === 'all' ? 'every flow' : flows.join(', ') || 'no flow'}`
  )
  if (flows.length === 0) process.exit(0)
  if (flows !== 'all') args.unshift(...flows)
}

let booted = false
// A cancelled run (Ctrl-C, or the capture scripts' TERM) still reaches the shutdown below.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => (process.exitCode = 130))
let id
try {
  ;({id, booted} = prepare(device))
} catch (error) {
  shutdown(device)
  throw error
}
if (!hasApp(id)) {
  if (booted) shutdown(device)
  console.error(
    `e2e: no WhoCards build on ${device.displayName ?? device.name}. ` +
      `\`pnpm release:check ${device.platform}\` builds and installs a Release one.`
  )
  process.exit(1)
}

// A bare flow name is its file; anything else (an e2e run flag) passes through.
const runArgs = args.map((arg) =>
  existsSync(path.join(MOBILE_DIR, 'e2e', `${arg}.e2e.ts`)) ? `e2e/${arg}.e2e.ts` : arg
)
// The store-screenshot flow runs only when asked for (`pnpm -F mobile screenshots`).
if (!runArgs.includes('--tag')) runArgs.push('--exclude-tag', 'screenshots')
if (process.env.SHOTS_DIR) mkdirSync(process.env.SHOTS_DIR, {recursive: true})

const {status, error} = spawnSync(
  path.join(MOBILE_DIR, 'node_modules/.bin/e2e'),
  ['run', '--target', device.platform, ...runArgs],
  {
    cwd: MOBILE_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      E2E_DEVICE: id,
      E2E_SESSION: `whocards-${key}`,
      E2E_TELEMETRY_DISABLED: '1',
      // WhoCards' own daemon, per machine (the iOS runner build lives here): one another tool starts in ~/.agent-device may be a newer version, which this client refuses.
      AGENT_DEVICE_STATE_DIR:
        process.env.AGENT_DEVICE_STATE_DIR ?? path.join(homedir(), '.agent-device-whocards'),
    },
  }
)
if (error) console.error(`e2e: ${error.message}`)
if (booted) shutdown(device)
process.exitCode = status ?? 1
