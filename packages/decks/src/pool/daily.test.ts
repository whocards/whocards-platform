import {describe, expect, it} from 'vitest'

import {questionOfTheDay, questionOfTheWeek} from './daily'
import {poolQuestionIds} from './index'

const dateKey = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10)

describe('questionOfTheDay', () => {
  it('gives the same date the same question, pinned so every device agrees', () => {
    expect(questionOfTheDay('2026-11-04')).toBe(questionOfTheDay('2026-11-04'))
    expect(questionOfTheDay('2026-11-04')).toBe('31')
  })

  it('picks a Pool question', () => {
    expect(poolQuestionIds).toContain(questionOfTheDay('2026-01-01'))
  })

  it('repeats no question within a cycle as long as the Pool', () => {
    const n = poolQuestionIds.length
    const firstDay = Math.ceil(Date.UTC(2026, 0, 1) / 86_400_000 / n) * n
    const picks = Array.from({length: n}, (_, i) => questionOfTheDay(dateKey(firstDay + i)))
    expect(new Set(picks).size).toBe(n)
  })

  it('rejects a key that is not YYYY-MM-DD', () => {
    expect(() => questionOfTheDay('2026-11-4')).toThrow('not a YYYY-MM-DD date')
  })
})

describe('questionOfTheWeek', () => {
  it('gives every moment of one Monday-to-Sunday UTC week the same question and Monday', () => {
    const monday = questionOfTheWeek(new Date('2026-12-07T00:00:00Z'))
    expect(monday).toEqual({id: '2', week: '2026-12-07'})
    expect(questionOfTheWeek(new Date('2026-12-13T23:59:59Z'))).toEqual(monday)
    expect(questionOfTheWeek(new Date('2026-12-06T23:59:59Z')).week).toBe('2026-11-30')
  })

  it('walks the Pool in order and repeats nothing until it runs out', () => {
    const n = poolQuestionIds.length
    const start = new Date('2026-01-05T12:00:00Z').getTime()
    const picks = Array.from(
      {length: n},
      (_, i) => questionOfTheWeek(new Date(start + i * 7 * 86_400_000)).id
    )
    expect(new Set(picks).size).toBe(n)
    expect(questionOfTheWeek(new Date(start + n * 7 * 86_400_000)).id).toBe(picks[0])
  })
})
