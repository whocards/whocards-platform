import {describe, expect, it} from 'vitest'
import {VISITS_KEY, recordVisit} from './visits'

const memory = () => {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    map,
  }
}
const day = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`)

const blocked = () => {
  throw new DOMException('denied', 'SecurityError')
}

describe('recordVisit', () => {
  it('reports a first visit with no days since', () => {
    expect(recordVisit(day('2026-12-01'), () => memory())).toEqual({visit_number: 1})
  })

  it('counts a new calendar day as a return visit', () => {
    const storage = memory()
    recordVisit(day('2026-12-01'), () => storage)
    expect(recordVisit(day('2026-12-04'), () => storage)).toEqual({
      visit_number: 2,
      days_since_last_visit: 3,
    })
    expect(recordVisit(day('2026-12-05'), () => storage)).toEqual({
      visit_number: 3,
      days_since_last_visit: 1,
    })
  })

  it('does not count a second game on the same day', () => {
    const storage = memory()
    recordVisit(day('2026-12-01', 1), () => storage)
    expect(recordVisit(day('2026-12-01', 23), () => storage)).toEqual({
      visit_number: 1,
      days_since_last_visit: 0,
    })
  })

  it('keeps the first-seen day', () => {
    const storage = memory()
    recordVisit(day('2026-12-01'), () => storage)
    recordVisit(day('2026-12-09'), () => storage)
    expect(JSON.parse(storage.map.get(VISITS_KEY) ?? '')).toEqual({
      first: '2026-12-01',
      last: '2026-12-09',
      count: 2,
    })
  })

  it('treats a corrupt value as no history and overwrites it', () => {
    const storage = memory()
    storage.setItem(VISITS_KEY, '{not json')
    expect(recordVisit(day('2026-12-01'), () => storage)).toEqual({visit_number: 1})
    expect(recordVisit(day('2026-12-02'), () => storage)).toEqual({
      visit_number: 2,
      days_since_last_visit: 1,
    })
  })

  it('reports visit 1 when the storage getter throws, as with blocked site data', () => {
    expect(recordVisit(day('2026-12-01'), blocked)).toEqual({visit_number: 1})
  })

  it('reports visit 1 when storage reads throw', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {},
    }
    expect(recordVisit(day('2026-12-01'), () => throwing)).toEqual({visit_number: 1})
  })
})
