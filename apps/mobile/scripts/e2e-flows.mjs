// Which e2e flows cover a change: `pnpm -F mobile e2e --changed [<base>]` runs only these.
// A changed path under apps/mobile or packages that no rule names, or a dependency change, runs every flow.

const LANGUAGE = ['language-persist', 'play-language-share', 'rtl-alignment', 'cjk-cards']
const LINKS = ['deep-link-back', 'deep-link-warm-override']
const PLAYER = [
  ...LINKS,
  'play-language-share',
  'pick-a-card',
  'language-persist',
  'share-question-url',
]

// First match wins; paths are relative to apps/mobile/src.
export const RULES = [
  // Tests and test helpers: nothing on screen.
  [/__tests__\/|\.test\.tsx?$|^test-utils\//, []],
  [/^i18n\/|^lib\/(i18n|language-|device-language)/, LANGUAGE],
  [
    /^lib\/(theme-store|color-scheme)|^hooks\/use-theme-setting|^global\.css|^components\/screen-background/,
    ['theme-persist', 'cjk-cards'],
  ],
  [/^lib\/(game-store|games)\b/, ['game-persist']],
  [/^components\/settings-modal/, ['game-persist', 'language-persist', 'theme-persist']],
  [/^components\/share-modal|^lib\/share-/, ['share-question-url', 'play-language-share']],
  [/^components\/pick-player/, ['pick-a-card']],
  [/^components\/question-text/, ['cjk-cards', 'rtl-alignment']],
  [/^app\/\+native-intent|^lib\/play-link/, LINKS],
  [
    /^app\/play\/|^components\/(unified-player|player-bar|play-transition-overlay)|^hooks\/use-play/,
    PLAYER,
  ],
]

/** The flows to run for these repo-relative paths, or 'all'. */
export function flowsFor(paths) {
  const flows = new Set()
  for (const file of paths) {
    if (file.startsWith('apps/mobile/e2e/') && file.endsWith('.e2e.ts')) {
      flows.add(file.slice('apps/mobile/e2e/'.length, -'.e2e.ts'.length))
      continue
    }
    // Dependencies and patches reach the app from the root.
    if (/^(package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|patches\/)/.test(file)) return 'all'
    if (!file.startsWith('apps/mobile/') && !file.startsWith('packages/')) continue
    if (!file.startsWith('apps/mobile/src/')) return 'all'
    const rule = RULES.find(([re]) => re.test(file.slice('apps/mobile/src/'.length)))
    if (!rule) return 'all'
    for (const flow of rule[1]) flows.add(flow)
  }
  return [...flows].toSorted((a, b) => a.localeCompare(b))
}
