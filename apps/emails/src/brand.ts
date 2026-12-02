import {colors} from '@whocards/tokens'

const glow = (hex: string, alpha: number, at: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
  return `radial-gradient(circle 560px at ${at}, rgba(${r},${g},${b},${alpha}) 0%, rgba(${r},${g},${b},0) 100%)`
}

/** Gmail iOS dark mode flips solid colours but not gradients; only use fills outside `GmailKeepColors`, which flips back. */
const fill = (hex: string) => `linear-gradient(${hex}, ${hex})`

/** Email-safe translations of shared tokens. Custom web fonts are avoided. */
export const emailBrand = {
  colors: {
    background: colors.background,
    card: colors.dark,
    cardMuted: colors.gray.light,
    ink: colors.white,
    inkMuted: colors.gray.lighter,
    accent: colors.yellow[400],
    secondaryAccent: colors.primary.dark,
  },
  fills: {
    /** The app's Backdrop: purple glow top right, yellow bottom left, over the canvas. */
    canvas: [
      glow(colors.primary.dark, 0.32, '100% 0%'),
      glow(colors.yellow[400], 0.16, '0% 100%'),
      fill(colors.background),
    ].join(', '),
    card: fill(colors.dark),
  },
  /** Images live in the website's public/email folder, so they deploy with whocards.cc. */
  assetUrl: (file: string) => `https://whocards.cc/email/${file}`,
  /** The `pnpm email:button` image for a label. */
  buttonFile: (label: string) =>
    `button-${label
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, '-')
      .replaceAll(/^-|-$/g, '')}.png`,
  fonts: {
    sans: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
    title: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
  },
} as const
