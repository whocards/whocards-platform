import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

import {PGlite} from '@electric-sql/pglite'
import {applyPatch} from 'diff'
import {generateDrizzleJson, generateMigration} from 'drizzle-kit/api'
import {drizzle} from 'drizzle-orm/pglite'
import {beforeAll, describe, expect, it, vi} from 'vitest'

import * as schema from '~/server/db/schema'
import type {TRPCContext} from '../context'
import {createCallerFactory} from '../trpc'

const client = new PGlite()
const db = drizzle(client, {schema})
vi.mock('../../db', () => ({db}))

const {questionReviewRouter} = await import('./question-review')

const reviewer: TRPCContext = {
  user: {id: 'u-rev', email: 'rev@example.com', name: 'Rev'},
  membership: {organizationId: 'org', role: 'reviewer'},
}
const caller = createCallerFactory(questionReviewRouter)(reviewer)
const facilitator = createCallerFactory(questionReviewRouter)({
  ...reviewer,
  membership: {organizationId: 'org', role: 'facilitator'},
})
const repoRoot = new URL('../../../../../../', import.meta.url)
const deckSlug = 'ai-at-work'
const questionId = 'ai-1'
const shippedJson = readFileSync(
  new URL('packages/decks/src/decks/ai-at-work.questions.json', repoRoot),
  'utf8'
)
const shippedText = (id: string): string => JSON.parse(shippedJson)[id].en

beforeAll(async () => {
  const statements = await generateMigration(generateDrizzleJson({}), generateDrizzleJson(schema))
  for (const statement of statements) await client.exec(statement)
  await db.insert(schema.appUser).values({id: 'u-rev', name: 'Rev', email: 'rev@example.com'})
  await db.insert(schema.deck).values({slug: deckSlug, title: 'AI Check-In'})
  await db.insert(schema.deckQuestion).values({deckSlug, questionId, actLabel: 'Act 1'})
}, 60_000)

describe('question review comments', () => {
  it('serves one wording per Question, the shipped text, and keeps comments apart', async () => {
    const [question] = await caller.variants({deckSlug})
    expect(question?.variants).toEqual({current: shippedText(questionId)})

    await caller.comments.add({deckSlug, questionId, variant: 'current', body: 'on the wording'})
    await caller.comments.add({deckSlug, questionId, body: 'on the Question'})

    const comments = await caller.comments.list({deckSlug, questionId})
    expect(comments.map(({variant, body}) => ({variant, body}))).toEqual([
      {variant: 'current', body: 'on the wording'},
      {variant: null, body: 'on the Question'},
    ])
  })

  it('refuses a variant slug longer than 64 characters', async () => {
    await expect(
      caller.comments.add({deckSlug, questionId, variant: 'v'.repeat(65), body: 'too long'})
    ).rejects.toThrow('Too big')
  })
})

describe('approving a wording', () => {
  it('yields a diff that applies cleanly to packages/decks', async () => {
    const newText = 'What would you never let AI say in your name?'
    await db.insert(schema.questionReview).values({deckSlug, questionId, currentText: newText})
    await facilitator.approve({deckSlug, questionId, variant: 'current'})

    const [question] = await caller.variants({deckSlug})
    expect(question?.review).toMatchObject({status: 'approved', currentText: newText})

    const {patch} = await facilitator.emitDiff()
    execFileSync('git', ['apply', '--check', '-'], {cwd: repoRoot, input: patch})

    const applied = applyPatch(shippedJson, patch)
    if (applied === false) throw new Error('patch did not apply')
    expect(JSON.parse(applied)[questionId]).toEqual({en: newText})
  })

  it('refuses a variant the Question does not have', async () => {
    await expect(
      facilitator.approve({deckSlug, questionId, variant: 'ai-at-work-human'})
    ).rejects.toThrow('No variant')
  })
})
