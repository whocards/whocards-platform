import {SWIPE_THRESHOLD, swipeAxis, swipeStep} from '@/lib/swipe-direction'

const LEFT = -SWIPE_THRESHOLD
const RIGHT = SWIPE_THRESHOLD

describe('swipe direction', () => {
  it('swipes left for Next in a left-to-right Language and right in Hebrew', () => {
    expect(swipeAxis('en')).toBe(1)
    expect(swipeAxis('pt-br')).toBe(1)
    expect(swipeAxis('he')).toBe(-1)
  })

  it.each([
    ['en', LEFT, 1],
    ['en', RIGHT, -1],
    ['he', RIGHT, 1],
    ['he', LEFT, -1],
  ] as const)('%s: a drag of %ipx steps %i', (language, tx, step) => {
    expect(swipeStep(tx, 0, swipeAxis(language))).toBe(step)
  })

  it.each([
    ['en', -600, 1],
    ['en', 600, -1],
    ['he', 600, 1],
    ['he', -600, -1],
  ] as const)('%s: a short fling at %ipx/s steps %i', (language, vx, step) => {
    expect(swipeStep(10 * Math.sign(vx), vx, swipeAxis(language))).toBe(step)
  })

  it('ignores a short slow drag', () => {
    expect(swipeStep(RIGHT - 1, 100, 1)).toBe(0)
    expect(swipeStep(LEFT + 1, -100, -1)).toBe(0)
  })
})
