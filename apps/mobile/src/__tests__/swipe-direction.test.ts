import {SWIPE_THRESHOLD, axisOf, nextSwipe, swipeAxis, swipeWay} from '@/lib/swipe-direction'

const LEFT = -SWIPE_THRESHOLD
const RIGHT = SWIPE_THRESHOLD

describe('swipe direction', () => {
  it('swipes left for Next in a left-to-right Language and right in Hebrew', () => {
    expect(swipeAxis('en')).toBe(1)
    expect(swipeAxis('pt-br')).toBe(1)
    expect(swipeAxis('he')).toBe(-1)
  })

  it('follows the Language until a direction is picked, then keeps the pick in every Language', () => {
    expect(nextSwipe(undefined, 'en')).toBe('left')
    expect(nextSwipe(undefined, 'he')).toBe('right')
    expect(nextSwipe('right', 'en')).toBe('right')
    expect(nextSwipe('right', 'he')).toBe('right')
    expect(nextSwipe('left', 'he')).toBe('left')
  })

  it.each([
    ['left', LEFT],
    ['right', RIGHT],
  ] as const)('a picked %s swipe is Next on screen, in Hebrew too', (direction, tx) => {
    for (const language of ['en', 'he']) {
      const axis = axisOf(nextSwipe(direction, language))
      expect(swipeWay(tx, 0, axis)).toBe(1)
      expect(swipeWay(-tx, 0, axis)).toBe(-1)
    }
  })

  it.each([
    ['en', LEFT, 1],
    ['en', RIGHT, -1],
    ['he', RIGHT, 1],
    ['he', LEFT, -1],
  ] as const)('%s: a drag of %ipx goes %i', (language, tx, way) => {
    expect(swipeWay(tx, 0, swipeAxis(language))).toBe(way)
  })

  it.each([
    ['en', -600, 1],
    ['en', 600, -1],
    ['he', 600, 1],
    ['he', -600, -1],
  ] as const)('%s: a short fling at %ipx/s goes %i', (language, vx, way) => {
    expect(swipeWay(10 * Math.sign(vx), vx, swipeAxis(language))).toBe(way)
  })

  it('ignores a short slow drag', () => {
    expect(swipeWay(RIGHT - 1, 100, 1)).toBe(0)
    expect(swipeWay(LEFT + 1, -100, -1)).toBe(0)
  })
})
