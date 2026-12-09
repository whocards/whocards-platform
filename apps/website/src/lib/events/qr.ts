import {Resvg} from '@resvg/resvg-js'
import {encode} from 'uqr'
import type {QrStyle} from '~data/events'

const QUIET = 4
// Error correction H survives the logo covering up to ~30% of the modules; the logo takes 22% of the width.
const LOGO_SHARE = 0.22
const FINDER = 7

const n = (value: number) => +value.toFixed(3)

const roundRect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}` +
  `a${r} ${r} 0 0 1 -${r} ${r}h-${n(w - 2 * r)}a${r} ${r} 0 0 1 -${r} -${r}v-${n(h - 2 * r)}` +
  `a${r} ${r} 0 0 1 ${r} -${r}z`

const MODULE = {
  square: (x: number, y: number) => `M${x} ${y}h1v1h-1z`,
  rounded: (x: number, y: number) => roundRect(x + 0.05, y + 0.05, 0.9, 0.9, 0.3),
  dots: (x: number, y: number) =>
    `M${n(x + 0.05)} ${y + 0.5}a.45 .45 0 1 0 .9 0a.45 .45 0 1 0 -.9 0z`,
}

/** A QR as SVG in the event's brand: module and corner style, optional gradient, logo in the middle. */
export const brandedQrSvg = (text: string, style: QrStyle, logo?: string): string => {
  const {size, data} = encode(text, {ecc: 'H', border: 0})
  const isFinder = (x: number, y: number) =>
    (x < FINDER && y < FINDER) ||
    (x >= size - FINDER && y < FINDER) ||
    (x < FINDER && y >= size - FINDER)
  const hole = logo ? Math.ceil(size * LOGO_SHARE) | 1 : 0
  const holeStart = (size - hole) / 2
  const inHole = (x: number, y: number) =>
    x >= holeStart && x < holeStart + hole && y >= holeStart && y < holeStart + hole

  const modules = data
    .flatMap((row, y) =>
      row.map((dark, x) =>
        dark && !isFinder(x, y) && !inHole(x, y) ? MODULE[style.modules](x, y) : ''
      )
    )
    .join('')
  const r = style.corners === 'rounded' ? 1 : 0
  const finders = [
    [0, 0],
    [size - FINDER, 0],
    [0, size - FINDER],
  ]
    .map(
      ([x, y]) =>
        roundRect(x, y, 7, 7, 2 * r) +
        roundRect(x + 1, y + 1, 5, 5, 1.5 * r) +
        roundRect(x + 2, y + 2, 3, 3, r)
    )
    .join('')

  const total = size + 2 * QUIET
  const fill = style.gradient ? 'url(#qr-fill)' : style.foreground
  const gradient = style.gradient
    ? `<defs><linearGradient id="qr-fill" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${size}" y2="${size}">` +
      `<stop offset="0" stop-color="${style.foreground}"/><stop offset="1" stop-color="${style.gradient}"/></linearGradient></defs>`
    : ''
  const logoMarkup = logo
    ? `<rect x="${holeStart}" y="${holeStart}" width="${hole}" height="${hole}" rx="${hole / 4}" fill="${style.background}"/>` +
      `<image href="${logo}" x="${holeStart + 1}" y="${holeStart + 1}" width="${hole - 2}" height="${hole - 2}" preserveAspectRatio="xMidYMid meet"/>`
    : ''

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${total * 10}" height="${total * 10}">` +
    `${gradient}<rect width="${total}" height="${total}" fill="${style.background}"/>` +
    `<g transform="translate(${QUIET} ${QUIET})"><path d="${modules}" fill="${fill}"/>` +
    `<path d="${finders}" fill="${fill}" fill-rule="evenodd"/>${logoMarkup}</g></svg>`
  )
}

export const qrPng = (svg: string, width: number): Buffer =>
  new Resvg(svg, {fitTo: {mode: 'width', value: width}}).render().asPng()
