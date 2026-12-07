#!/usr/bin/env node
// Mobile e2e gate: builds and installs a Release app on WhoCards' own devices and runs apps/mobile/e2e on
// them. Run by release-it's before:init hook, by the mobile:rebuild:* scripts, and as `pnpm release:check`.
//
//   pnpm release:check [ios|android]      both platforms run at once unless one is named
//
// Native code is rebuilt only when the native fingerprint (the app's runtime version) changed; a JS-only
// change re-bundles the JS into the last build. A platform that passed is skipped until the tree changes.
// Each step's output is in apps/mobile/.e2e/gate-<platform>.log; the terminal gets one line per step and, on a
// failure, the failing lines.
//
// RELEASE_SKIP_E2E=1 skips the gate, RELEASE_SKIP_BUILD=1 trusts the installed app, RELEASE_FORCE_E2E=1
// rebuilds and reruns everything, RELEASE_SKIP_BOOT=1 leaves booting to you, RELEASE_KEEP_DEVICES=1 keeps
// what the gate booted running, SHOW_DEVICE=1 opens the simulator's window.

import {execFileSync, execSync, spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

import {
  ADB,
  bootSimulator,
  bootedSimulator,
  DEVICES,
  emulatorSerial,
  ensureAvd,
  ensureSimulator,
  startEmulator,
  waitForEmulator,
} from '../../apps/mobile/scripts/devices.mjs'
import {createGateLog} from './gate-log.mjs'

const only = process.argv[2]?.toLowerCase()
if (only && only !== 'ios' && only !== 'android') {
  console.error(`pre-release: unknown platform "${only}" (expected "ios" or "android")`)
  process.exit(1)
}

if (process.env.RELEASE_SKIP_E2E) {
  console.error('⚠️  pre-release: RELEASE_SKIP_E2E set; skipping the mobile e2e gate.')
  process.exit(0)
}

// The gate's builds are test builds: play links carry their state and the toolbar stays up (src/env.ts).
process.env.EXPO_PUBLIC_TEST_BUILD ??= 'true'

// Both platforms: one gate per platform at once, each with its own devices, cache and log.
if (!only) {
  const self = fileURLToPath(import.meta.url)
  const codes = await Promise.all(
    ['ios', 'android'].map(
      (p) =>
        new Promise((resolve) =>
          spawn(process.execPath, [self, p], {stdio: 'inherit'}).on('close', resolve)
        )
    )
  )
  process.exit(codes.every((code) => code === 0) ? 0 : 1)
}

const sleep = (seconds) => execSync(`sleep ${seconds}`)

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const MOBILE_DIR = path.join(REPO_ROOT, 'apps', 'mobile')
const IOS_DIR = path.join(MOBILE_DIR, 'ios')
const ANDROID_DIR = path.join(MOBILE_DIR, 'android')
const IOS_BUILD = path.join(IOS_DIR, 'build')
const IOS_PRODUCTS = path.join(IOS_BUILD, 'Build', 'Products', 'Release-iphonesimulator')
const APK = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
const LOG_FILE = path.join(MOBILE_DIR, '.e2e', `gate-${only}.log`)

const SIM = DEVICES.pro
// The Pixel is what testers have; the nightly run takes the foldable (RELEASE_ANDROID_DEVICE=duo).
const ANDROID_KEY = process.env.RELEASE_ANDROID_DEVICE ?? 'pixel'
const AVD = DEVICES[ANDROID_KEY]

const {say, step, summary} = createGateLog(LOG_FILE, `[${only}] `)

// ── cache ─────────────────────────────────────────────────────────────────────────────
// Per platform: the native fingerprint and JS key of the last build, the build's mtime (another script
// building into the same folder makes it untrustworthy), and the device and JS key that passed.
// One file per checkout and platform, so worktrees and the nightly run never read each other's builds.
const CHECKOUT = createHash('sha1').update(REPO_ROOT).digest('hex').slice(0, 8)
const CACHE_FILE = path.join(os.tmpdir(), `whocards-prerelease-e2e-${CHECKOUT}-${only}.json`)
const CACHE_VERSION = 3

// The JS in a build: the tree (HEAD, changes, untracked files) plus the env the bundle inlines.
function jsKey() {
  const git = (...args) => execFileSync('git', args, {cwd: REPO_ROOT, encoding: 'utf8'})
  const hash = createHash('sha1').update(git('rev-parse', 'HEAD')).update(git('diff', 'HEAD'))
  for (const file of git('ls-files', '--others', '--exclude-standard', '-z')
    .split('\0')
    .filter(Boolean)) {
    try {
      hash.update(file).update(readFileSync(path.join(REPO_ROOT, file)))
    } catch {
      // removed mid-run
    }
  }
  const env = path.join(REPO_ROOT, `.env${process.env.ENV ? `.${process.env.ENV}` : ''}`)
  if (existsSync(env)) hash.update(readFileSync(env))
  for (const [k, v] of Object.entries(process.env).toSorted(([a], [b]) => a.localeCompare(b)))
    if (k.startsWith('EXPO_PUBLIC_')) hash.update(`${k}=${v}`)
  return hash.digest('hex')
}

function loadCache() {
  if (process.env.RELEASE_FORCE_E2E) return {}
  try {
    const data = JSON.parse(readFileSync(CACHE_FILE, 'utf8'))
    if (data.version === CACHE_VERSION) return data.platforms
  } catch {
    // missing or unreadable: start empty
  }
  return {}
}

const saveCache = (platforms) =>
  writeFileSync(CACHE_FILE, JSON.stringify({version: CACHE_VERSION, platforms}))

const mtime = (file) => (existsSync(file) ? statSync(file).mtimeMs : null)

function fingerprint(platform) {
  const bin = path.join(MOBILE_DIR, 'node_modules', '.bin', 'expo-updates')
  const out = execFileSync(bin, ['runtimeversion:resolve', '--platform', platform], {
    cwd: MOBILE_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  return JSON.parse(out).runtimeVersion
}

// ── builds ────────────────────────────────────────────────────────────────────────────
function prebuild(platform) {
  // CI=1 is expo's signal to skip prompts.
  step(`${platform}: expo prebuild`, `pnpm with-env expo prebuild -p ${platform} --pnpm`, {
    cwd: MOBILE_DIR,
    env: {CI: '1'},
  })
  if (platform !== 'ios') return
  const lock = path.join(IOS_DIR, 'Podfile.lock')
  if (!existsSync(lock) || !readFileSync(lock, 'utf8').includes('React-Core-prebuilt'))
    throw new Error(
      'Pods resolved React Native from source (React-Core-prebuilt missing). Run: CI=1 pnpm -F mobile with-env expo prebuild -p ios --pnpm --clean'
    )
}

const iosApp = () =>
  existsSync(IOS_PRODUCTS) ? readdirSync(IOS_PRODUCTS).find((f) => f.endsWith('.app')) : undefined

// The file whose mtime stands for the build: a JS re-bundle or another script's build both rewrite it.
const artifact = {
  ios: () => (iosApp() ? path.join(IOS_PRODUCTS, iosApp(), 'main.jsbundle') : null),
  android: () => (existsSync(APK) ? APK : null),
}

function buildIos(udid) {
  // A killed build leaves ios/build half-written, and the next one fails with ENOTEMPTY.
  rmSync(IOS_BUILD, {recursive: true, force: true})
  prebuild('ios')
  const cmd =
    `pnpm with-env xcodebuild -workspace ios/WhoCards.xcworkspace -scheme WhoCards ` +
    `-configuration Release -sdk iphonesimulator -destination "id=${udid}" ONLY_ACTIVE_ARCH=YES ` +
    `-derivedDataPath ios/build -allowProvisioningUpdates build`
  try {
    step('ios: xcodebuild Release', cmd, {cwd: MOBILE_DIR})
  } catch {
    // React Native's codegen can lose a race with the compile on a fresh build; the retry is incremental.
    say('   retrying the iOS build once (codegen race on a fresh build)')
    step('ios: xcodebuild Release (retry)', cmd, {cwd: MOBILE_DIR})
  }
  if (!iosApp()) throw new Error('iOS build finished but produced no .app bundle')
}

// What Xcode's "Bundle React Native code and images" phase runs, into the last build's .app.
function rebundleIos() {
  const app = path.join(IOS_PRODUCTS, iosApp())
  const js = path.join(mkdtempSync(path.join(os.tmpdir(), 'whocards-js-')), 'main.jsbundle')
  step(
    'ios: bundle JS',
    `pnpm with-env expo export:embed --entry-file node_modules/expo-router/entry.js --platform ios ` +
      `--dev false --reset-cache --minify false --bundle-output "${js}" --assets-dest "${app}"`,
    {cwd: MOBILE_DIR}
  )
  const hermesc = execFileSync(
    'node',
    [
      '-p',
      "require.resolve('hermes-compiler/package.json', {paths: [require.resolve('react-native/package.json')]})",
    ],
    {cwd: MOBILE_DIR, encoding: 'utf8'}
  )
  const bin = path.join(path.dirname(hermesc.trim()), 'hermesc', 'osx-bin', 'hermesc')
  step(
    'ios: compile Hermes bytecode',
    `"${bin}" -emit-binary -O -out "${app}/main.jsbundle" "${js}"`
  )
  rmSync(path.dirname(js), {recursive: true})
}

// JDK 17 for the current Gradle/AGP pin, wherever it is installed.
function findJdk17() {
  try {
    return execSync('/usr/libexec/java_home -v 17', {encoding: 'utf8'}).trim()
  } catch {
    return process.env.JAVA_HOME
  }
}

// Release lint crashes in analysis, and KSP outgrows the generated gradle.properties' Metaspace (only -D reaches
// the daemon; -P is ignored). Only the emulator's ABI is built. With native unchanged, Gradle redoes just the JS
// bundle and the packaging.
function gradleRelease(label) {
  const javaHome = findJdk17()
  step(
    label,
    'pnpm with-env android/gradlew -p android :app:assembleRelease -x lintVitalAnalyzeRelease ' +
      '-PreactNativeArchitectures=arm64-v8a "-Dorg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g"',
    {cwd: MOBILE_DIR, env: javaHome ? {JAVA_HOME: javaHome} : {}}
  )
  if (!existsSync(APK)) throw new Error('Android build finished but produced no app-release.apk')
}

const build = {
  ios: buildIos,
  android: () => {
    prebuild('android')
    gradleRelease('android: gradle assembleRelease')
  },
}
const rebundle = {ios: rebundleIos, android: () => gradleRelease('android: re-bundle JS (gradle)')}
const install = {
  ios: (udid) =>
    step('ios: install', `xcrun simctl install ${udid} "${path.join(IOS_PRODUCTS, iosApp())}"`),
  android: (serial) => step('android: install', `"${ADB}" -s ${serial} install -r "${APK}"`),
}

// Brings the platform's build up to date with the tree; returns the updated record.
function provision(id, deviceId, state, js) {
  const fp = fingerprint(id)
  const native = state.fingerprint === fp && mtime(artifact[id]()) === state.mtime
  if (!native) {
    say(`   ${id}: native fingerprint ${fp.slice(0, 8)} has no build yet: full native build`)
    build[id](deviceId)
    state = {fingerprint: fp, js}
  } else if (state.js !== js) {
    say(
      `   ${id}: native unchanged (${fp.slice(0, 8)}), JS changed: re-bundling into the last build`
    )
    rebundle[id]()
    state = {...state, js}
  } else {
    say(`   ${id}: native and JS unchanged: reusing the last build`)
  }
  return {...state, mtime: mtime(artifact[id]())}
}

// ── device boot ───────────────────────────────────────────────────────────────────────
// Each returns a handle for a device the gate booted, so it is shut down again, or null.
function ensureIosBooted() {
  if (process.env.RELEASE_SKIP_BOOT) return null
  let sim
  try {
    sim = ensureSimulator(SIM)
  } catch (err) {
    say(`   pre-release: ${err.message}; skipping iOS auto-boot.`)
    return null
  }
  const wasBooted = sim.state === 'Booted'
  say(`   ${wasBooted ? 'Slimming' : 'Booting'} ${SIM.name} (${sim.udid})`)
  try {
    bootSimulator(sim)
  } catch (err) {
    say(`   pre-release: could not boot or slim ${SIM.name}: ${err.message}`)
  }
  if (process.env.SHOW_DEVICE) execSync('open -a Simulator', {stdio: 'ignore'})
  return wasBooted ? null : {kind: 'ios', id: sim.udid}
}

function ensureAndroidBooted() {
  if (process.env.RELEASE_SKIP_BOOT) return null
  if (emulatorSerial(AVD)) {
    say(`   ${AVD.displayName} already booted.`)
    return null
  }
  try {
    ensureAvd(AVD)
  } catch (err) {
    say(`   pre-release: ${err.message}; skipping Android auto-boot.`)
    return null
  }
  const child = startEmulator(AVD)
  // Returned on every path, or the emulator leaks; the pid is the fallback until a serial exists.
  const handle = {kind: 'android', id: null, pid: child.pid}
  handle.id = waitForEmulator(AVD)
  if (!handle.id) {
    say(`   pre-release: ${AVD.displayName} boot not confirmed; continuing anyway.`)
    return handle
  }
  say(`   ${AVD.displayName} booted.`)
  warmUpAndroidShareSheet(handle.id)
  return handle
}

// A fresh emulator's first share sheet can come up before the resolver has indexed targets, which flakes
// share-question-url. Best-effort: fire and dismiss one throwaway chooser first.
function warmUpAndroidShareSheet(serial) {
  try {
    const animDeadline = Date.now() + 60_000
    while (Date.now() < animDeadline) {
      let anim = ''
      try {
        anim = execSync(`"${ADB}" -s ${serial} shell getprop init.svc.bootanim`, {
          encoding: 'utf8',
          timeout: 5_000,
        }).trim()
      } catch {
        // not ready yet
      }
      if (anim === 'stopped') break
      sleep(2)
    }
    const adb = (args, timeout = 5_000) =>
      execSync(`"${ADB}" -s ${serial} shell ${args}`, {stdio: 'ignore', timeout})
    adb('wm dismiss-keyguard')
    adb(
      'am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT warmup',
      10_000
    )
    sleep(2)
    adb('input keyevent KEYCODE_BACK')
    adb('input keyevent KEYCODE_HOME')
  } catch {
    // the suite still runs without the warm-up
  }
}

const boot = {ios: ensureIosBooted, android: ensureAndroidBooted}
const bootedDevice = {ios: () => bootedSimulator(SIM), android: () => emulatorSerial(AVD)}

// Best-effort: a teardown failure must never mask the gate's own result.
function teardown(handle) {
  if (!handle || process.env.RELEASE_KEEP_DEVICES || process.env.SHOW_DEVICE) return
  try {
    if (handle.kind === 'ios') execSync(`xcrun simctl shutdown ${handle.id}`, {stdio: 'ignore'})
    else if (handle.id)
      execSync(`"${ADB}" -s ${handle.id} emu kill`, {stdio: 'ignore', timeout: 10_000})
    else {
      // Never got a serial: kill the detached process group we spawned.
      try {
        process.kill(-handle.pid)
      } catch {
        process.kill(handle.pid)
      }
    }
  } catch {
    say('   pre-release: device shutdown failed; leaving it running.')
  }
}

// ── gate ──────────────────────────────────────────────────────────────────────────────
const suites = [
  ['ios', 'iOS', SIM.name, 'pnpm --filter mobile e2e --device pro'],
  ['android', 'Android', AVD.displayName, `pnpm --filter mobile e2e --device ${ANDROID_KEY}`],
].filter(([id]) => id === only)

const platforms = loadCache()
const js = jsKey()
const booted = []
const started = Date.now()

function fail(message) {
  booted.forEach(teardown)
  say(`\n${summary()}\n\n✖  pre-release: ${message}\n   Full output: ${LOG_FILE}\n`)
  process.exit(1)
}

say(`▶  pre-release: mobile e2e gate; full output in ${LOG_FILE}`)

for (const [id, label, device, cmd] of suites) {
  const handle = boot[id]()
  if (handle) booted.push(handle)
  const deviceId = bootedDevice[id]()
  if (!deviceId) fail(`no booted ${device}.`)
  let state = platforms[id] ?? {}
  // A pass counts for the device it ran on: a Pixel pass doesn't skip the Duo.
  const passKey = `${device}@${js}`

  if (process.env.RELEASE_SKIP_BUILD) {
    say(`\n— ${label}: RELEASE_SKIP_BUILD set; trusting the installed build.`)
  } else {
    say(`\n— ${label}`)
    try {
      state = provision(id, deviceId, state, js)
    } catch (err) {
      fail(`${label} build/install failed: ${err.message}`)
    }
    platforms[id] = state
    saveCache(platforms)
  }

  if (state.passed === passKey) {
    say(
      `   ${label} already passed for this tree; skipping the suite (RELEASE_FORCE_E2E=1 reruns).`
    )
    continue
  }
  // Always installed before a suite: another checkout or the store capture may have put its own build here.
  if (!process.env.RELEASE_SKIP_BUILD) {
    try {
      install[id](deviceId)
    } catch (err) {
      fail(`${label} install failed: ${err.message}`)
    }
  }
  try {
    const out = step(`${id}: e2e suite on ${device}`, cmd, {cwd: REPO_ROOT})
    // A flow that passed only on its retry (e2e.config.ts `retries`) passes the gate, named as a flake.
    for (const line of out.split('\n').filter((l) => /\bflaky\b/i.test(l)))
      say(`   flake: ${line.trim()}`)
  } catch {
    fail(
      `${label} e2e failed. Reports: apps/mobile/.e2e/. Ship anyway only with RELEASE_SKIP_E2E=1.`
    )
  }
  if (!process.env.RELEASE_SKIP_BUILD) {
    platforms[id] = {...state, passed: passKey}
    saveCache(platforms)
  }
}

booted.forEach(teardown)
say(
  `\n${summary()}\n\n✓  pre-release: e2e gate passed in ${((Date.now() - started) / 1000).toFixed(0)} s.\n`
)
