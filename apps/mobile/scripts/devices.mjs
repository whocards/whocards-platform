#!/usr/bin/env node
// WhoCards' own simulators and emulator. Other projects keep devices on this Mac, so every
// WhoCards script boots, slims and picks only these.
//
//   node scripts/devices.mjs                 create any that are missing, and list them
//   node scripts/devices.mjs prepare <key>   also boot it (and slim an iOS one), then print its id
//   node scripts/devices.mjs shutdown <key>… shut down the ones a WhoCards script booted
// Devices boot without a window; SHOW_DEVICE=1 opens one and keeps what was booted running.
import {execFileSync, spawn} from 'node:child_process'
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

export const MOBILE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// The Android that simlock leases run too (modules.simlock in .factory/config.json).
const ANDROID_IMAGE = 'system-images;android-37.2;google_apis_ps16k;arm64-v8a'

export const DEVICES = {
  pro: {
    platform: 'ios',
    name: 'WhoCards iPhone 17 Pro',
    type: 'com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro',
  },
  // The App Store's required 6.5" screenshot slot (1284×2778).
  plus: {
    platform: 'ios',
    name: 'WhoCards iPhone 14 Plus',
    type: 'com.apple.CoreSimulator.SimDeviceType.iPhone-14-Plus',
  },
  // The foldable iPhone, checked folded and unfolded.
  iduo: {
    platform: 'ios',
    name: 'WhoCards iPhone Duo',
    type: 'com.apple.CoreSimulator.SimDeviceType.iPhone-Duo',
  },
  // Google Play phone screenshots (1344×2992, inside Play's 2.3:1 cap).
  pixel: {
    platform: 'android',
    name: 'WhoCards_Pixel_9_Pro_XL',
    displayName: 'WhoCards Pixel 9 Pro XL',
    hardware: 'pixel_9_pro_xl',
    image: ANDROID_IMAGE,
  },
  // Surface Duo images are x86_64-only and don't run on Apple silicon, so a foldable stands in.
  duo: {
    platform: 'android',
    name: 'WhoCards_Duo',
    displayName: 'WhoCards Duo',
    hardware: 'pixel_9_pro_fold',
    image: ANDROID_IMAGE,
  },
}

const log = (text) => console.error(`devices: ${text}`)
const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, {encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts}).trim()
const ok = (cmd, args, opts) => {
  try {
    run(cmd, args, opts)
    return true
  } catch {
    return false
  }
}
const simctl = (...args) => run('xcrun', ['simctl', ...args], {timeout: 300_000})

export const APP_ID = {ios: 'cc.whocards.mobile', android: 'com.whocards.mobile'}
const platformOf = (id) => (id.startsWith('emulator-') ? 'android' : 'ios')

/** Whether the WhoCards app is on the simulator (udid) or emulator (serial). */
export function hasApp(id) {
  if (platformOf(id) === 'ios') return ok('xcrun', ['simctl', 'get_app_container', id, APP_ID.ios])
  try {
    return run(ADB, ['-s', id, 'shell', 'pm', 'path', APP_ID.android]).includes('package:')
  } catch {
    return false
  }
}

const statusbarDisable = (id, ...flags) =>
  run(ADB, ['-s', id, 'shell', 'cmd', 'statusbar', 'send-disable-flag', ...flags])

/** Saves the device's screen to `file` as a PNG; on Android without the status bar icons or gesture handle. */
export function screenshot(id, file) {
  if (platformOf(id) === 'ios') iosScreenshot(id, file)
  else {
    // A foldable has a display per panel, and screencap would pick the first, lit or not.
    const lit = /uniqueId="local:(\d+)".*state ON/.exec(
      run(ADB, ['-s', id, 'shell', 'dumpsys', 'display'])
    )
    const display = lit ? ['-d', lit[1]] : []
    // Sheets open in their own window, out of the app's hidden status bar's reach; held only for the capture so the flow's navigation is untouched.
    statusbarDisable(id, 'home', 'system-icons', 'clock', 'notification-icons')
    try {
      execFileSync('sleep', ['1']) // the gesture handle fades out
      const png = execFileSync(ADB, ['-s', id, 'exec-out', 'screencap', '-p', ...display], {
        maxBuffer: 64 * 1024 * 1024,
      })
      writeFileSync(file, png)
    } finally {
      statusbarDisable(id, 'none')
    }
  }
}

// A foldable iPhone has a display per panel and simctl won't pick one; the unlit panel captures solid black, the smallest PNG.
function iosScreenshot(id, file) {
  try {
    simctl('io', id, 'screenshot', file)
    return
  } catch (error) {
    const displays = [...String(error.stderr).matchAll(/--display=(\d+)/g)].map((m) => m[1])
    if (displays.length < 2) throw error
    const shots = displays.map((display) => {
      const shot = path.join(os.tmpdir(), `whocards-${id}-${display}.png`)
      simctl('io', id, 'screenshot', `--display=${display}`, shot)
      return shot
    })
    const lit = shots.reduce((a, b) => (statSync(b).size > statSync(a).size ? b : a))
    copyFileSync(lit, file)
    for (const shot of shots) rmSync(shot)
  }
}

// ── iOS ────────────────────────────────────────────────────────────────────────────────

const simulators = () =>
  Object.values(JSON.parse(simctl('list', 'devices', 'available', '-j')).devices).flat()

/** The simulator named `device.name`, created on the newest runtime that runs its model. */
export function ensureSimulator(device) {
  const found = simulators().find((d) => d.name === device.name)
  if (found) return found
  const runtime = JSON.parse(simctl('list', 'runtimes', 'available', '-j'))
    .runtimes.filter(
      (r) =>
        r.platform === 'iOS' && r.supportedDeviceTypes?.some((t) => t.identifier === device.type)
    )
    .toSorted((a, b) => a.version.localeCompare(b.version, undefined, {numeric: true}))
    .at(-1)
  if (!runtime) throw new Error(`no installed iOS runtime runs ${device.type}`)
  log(`creating ${device.name} on ${runtime.name}`)
  const udid = simctl('create', device.name, device.type, runtime.identifier)
  return {udid, name: device.name, state: 'Shutdown'}
}

/** Boots the simulator and slims it to simslim.json; slimming reboots it. */
export function bootSimulator(sim) {
  if (sim.state !== 'Booted') {
    log(`booting ${sim.name}`)
    ok('xcrun', ['simctl', 'boot', sim.udid])
  }
  simctl('bootstatus', sim.udid, '-b')
  slim(sim)
  // The flows read the app in English until they pick a Language, and an earlier run may have left the simulator in another.
  simctl('spawn', sim.udid, 'defaults', 'write', '-g', 'AppleLanguages', '-array', 'en')
  // Store frames hide the status bar, but the iPhone Duo's floating status column can still show: pin it to Apple's marketing look.
  simctl(
    'status_bar',
    sim.udid,
    'override',
    '--time',
    '9:41',
    '--batteryState',
    'charged',
    '--batteryLevel',
    '100',
    '--wifiBars',
    '3',
    '--cellularMode',
    'active',
    '--cellularBars',
    '4'
  )
}

function slim(sim) {
  if (!ok('which', ['simslim'])) {
    log('simslim not installed, so not slimming (brew install mobai-app/tap/simslim)')
    return
  }
  const profile = path.join(MOBILE_DIR, 'simslim.json')
  if (ok('simslim', ['verify', sim.udid, '--profile', profile], {timeout: 60_000})) return
  log(`slimming ${sim.name}, which reboots it`)
  run('simslim', ['on', sim.udid, '--profile', profile], {timeout: 900_000})
}

/** The udid of the named WhoCards simulator when it's booted. */
export const bootedSimulator = (device) =>
  simulators().find((d) => d.name === device.name && d.state === 'Booted')?.udid ?? null

// ── Android ────────────────────────────────────────────────────────────────────────────

const SDK =
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  path.join(os.homedir(), 'Library', 'Android', 'sdk')
const tool = (subdir, name) => {
  const candidate = path.join(SDK, subdir, name)
  return existsSync(candidate) ? candidate : name
}
export const ADB = tool('platform-tools', 'adb')
export const EMULATOR = tool('emulator', 'emulator')
const SDKMANAGER = tool('cmdline-tools/latest/bin', 'sdkmanager')
const AVDMANAGER = tool('cmdline-tools/latest/bin', 'avdmanager')

// Where avdmanager and the emulator keep AVDs, honouring the same overrides they do.
const AVD_HOME =
  process.env.ANDROID_AVD_HOME ||
  path.join(process.env.ANDROID_USER_HOME || path.join(os.homedir(), '.android'), 'avd')
const avdConfig = (avd) => path.join(AVD_HOME, `${avd.name}.avd`, 'config.ini')

/** Whether an AVD's config.ini runs `image`, a system image's sdkmanager package id. */
export function avdOnImage(configIni, image) {
  const sysdir = /^image\.sysdir\.1\s*=\s*(.*)$/m.exec(configIni)?.[1].trim().replace(/\/+$/, '')
  return sysdir === image.split(';').join('/')
}

/** The AVD named `avd.name` on its system image (installed when missing); one on another image is recreated. */
export function ensureAvd(avd) {
  if (existsSync(avdConfig(avd))) {
    if (avdOnImage(readFileSync(avdConfig(avd), 'utf8'), avd.image)) return
    const running = emulatorSerial(avd)
    if (running) {
      throw new Error(
        `${avd.displayName} (${running}) runs an old image; shut it down (adb -s ${running} emu kill) and rerun to recreate it on ${avd.image}`
      )
    }
    log(`recreating ${avd.displayName} (${avd.name}) on ${avd.image}`)
    run(AVDMANAGER, ['delete', 'avd', '-n', avd.name])
  }
  if (!existsSync(path.join(SDK, ...avd.image.split(';')))) {
    log(`installing ${avd.image}`)
    run(SDKMANAGER, ['--install', avd.image], {input: 'y\n', timeout: 1_800_000})
  }
  log(`creating ${avd.displayName} (${avd.name}, ${avd.hardware})`)
  run(AVDMANAGER, ['create', 'avd', '-n', avd.name, '-k', avd.image, '-d', avd.hardware], {
    input: 'no\n',
  })
  appendFileSync(avdConfig(avd), `avd.ini.displayname=${avd.displayName}\n`)
}

/** The adb serial of the running emulator of this AVD, or null; other emulators are never picked. */
export function emulatorSerial(avd) {
  let devices
  try {
    devices = run(ADB, ['devices'], {timeout: 10_000})
  } catch {
    return null
  }
  for (const [, serial] of devices.matchAll(/^(emulator-\d+)\s+device$/gm)) {
    try {
      const name = run(ADB, ['-s', serial, 'emu', 'avd', 'name'], {timeout: 10_000})
      if (name.split('\n')[0].trim() === avd.name) return serial
    } catch {
      // that emulator's console didn't answer; it isn't ours to use either way
    }
  }
  return null
}

/** Starts the AVD's emulator detached and returns its process; the caller waits for the serial. */
export function startEmulator(avd) {
  log(`booting ${avd.displayName}`)
  const quiet = process.env.SHOW_DEVICE ? [] : ['-no-window', '-no-boot-anim', '-no-audio']
  const child = spawn(EMULATOR, ['-avd', avd.name, '-no-snapshot-save', '-gpu', 'host', ...quiet], {
    detached: true,
    stdio: 'ignore',
  })
  child.unref()
  return child
}

/** Polls until the AVD's emulator is online with boot completed; returns its serial or null. */
export function waitForEmulator(avd, timeoutMs = 240_000) {
  for (const deadline = Date.now() + timeoutMs; Date.now() < deadline;) {
    const serial = emulatorSerial(avd)
    if (serial) {
      try {
        const done = run(ADB, ['-s', serial, 'shell', 'getprop', 'sys.boot_completed'], {
          timeout: 5_000,
        })
        if (done === '1') return serial
      } catch {
        // adb shell can hang or fail while the device is still coming up
      }
    }
    execFileSync('sleep', ['2'])
  }
  return null
}

// ── CLI ────────────────────────────────────────────────────────────────────────────────

function ensure(device) {
  if (device.platform === 'ios') return ensureSimulator(device).udid
  ensureAvd(device)
  return device.name
}

// Marks a device a script booted, and which run (DEVICES_RUN) booted it, so `shutdown` stops only those.
const bootMarker = (device) => path.join(os.tmpdir(), `whocards-booted-${device.name}`)
const markerRun = () => process.env.DEVICES_RUN ?? null
const mark = (device, id) =>
  process.env.SHOW_DEVICE ||
  writeFileSync(bootMarker(device), JSON.stringify({id, run: markerRun()}))

/** Creates, boots and (iOS) slims the device; returns its udid or adb serial, and whether this call booted it. */
export function prepare(device) {
  if (device.platform === 'ios') {
    const sim = ensureSimulator(device)
    const booted = sim.state !== 'Booted'
    if (booted) mark(device, sim.udid)
    bootSimulator(sim)
    if (booted && process.env.SHOW_DEVICE) ok('open', ['-a', 'Simulator'])
    return {id: sim.udid, booted}
  }
  ensureAvd(device)
  const booted = !emulatorSerial(device)
  if (booted) {
    mark(device, null)
    startEmulator(device)
  }
  const id = waitForEmulator(device)
  if (!id) throw new Error(`${device.displayName} did not finish booting`)
  if (booted) mark(device, id)
  return {id, booted}
}

/** Shuts the device down if this run (DEVICES_RUN, or none) booted it; keeps the mark when that fails. */
export function shutdown(device) {
  let marker
  try {
    marker = JSON.parse(readFileSync(bootMarker(device), 'utf8'))
  } catch {
    return
  }
  if (marker.run !== markerRun()) return
  log(`shutting down ${device.displayName ?? device.name}`)
  const done =
    device.platform === 'ios'
      ? ok('xcrun', ['simctl', 'shutdown', marker.id])
      : marker.id
        ? ok(ADB, ['-s', marker.id, 'emu', 'kill'], {timeout: 10_000})
        : ok('pkill', ['-f', `-avd ${device.name} `])
  if (done) rmSync(bootMarker(device))
  else log(`could not shut down ${device.displayName ?? device.name}; it is still marked`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...keys] = process.argv.slice(2)
  const unknown = keys.filter((k) => !DEVICES[k])
  if (unknown.length) {
    log(`unknown device "${unknown[0]}"; one of ${Object.keys(DEVICES).join(', ')}`)
    process.exit(1)
  }
  if (command === 'prepare') {
    console.log(prepare(DEVICES[keys[0]]).id)
  } else if (command === 'shutdown') {
    for (const k of keys) shutdown(DEVICES[k])
  } else if (command) {
    log(`unknown command "${command}"`)
    process.exit(1)
  } else {
    for (const [k, device] of Object.entries(DEVICES))
      console.log(`${k}\t${device.displayName ?? device.name}\t${ensure(device)}`)
  }
}
