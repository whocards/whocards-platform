import {PGlite} from '@electric-sql/pglite'
import {eq} from 'drizzle-orm'
import {generateDrizzleJson, generateMigration} from 'drizzle-kit/api'
import {drizzle} from 'drizzle-orm/pglite'
import {beforeAll, describe, expect, it, vi} from 'vitest'

import * as schema from '~/server/db/schema'

const client = new PGlite()
const db = drizzle(client, {schema})
vi.mock('../db', () => ({db}))
vi.mock('@whocards/env/app', () => ({env: {OWNER_EMAIL: 'owner@example.com'}}))

const {ensureMembership} = await import('./bootstrap')

const addUser = (id: string) =>
  db.insert(schema.appUser).values({id, name: id, email: `${id}@example.com`})

beforeAll(async () => {
  const statements = await generateMigration(generateDrizzleJson({}), generateDrizzleJson(schema))
  for (const statement of statements) await client.exec(statement)
}, 60_000)

describe('ensureMembership', () => {
  it('seeds the owner on first sign-in, then finds them', async () => {
    await addUser('owner')
    const seeded = await ensureMembership({id: 'owner', email: 'Owner@example.com'})
    expect(seeded).toMatchObject({role: 'owner'})
    expect(await ensureMembership({id: 'owner', email: 'owner@example.com'})).toEqual(seeded)
  })

  it('returns null for someone not yet invited', async () => {
    await addUser('stranger')
    expect(await ensureMembership({id: 'stranger', email: 'stranger@example.com'})).toBeNull()
  })

  it("finds a member's role in the default organization only", async () => {
    await addUser('staff')
    await db.insert(schema.appOrganization).values({
      id: 'other-org',
      name: 'Other',
      slug: 'other',
      createdAt: new Date(),
    })
    await db.insert(schema.appMember).values({
      id: 'm-other',
      organizationId: 'other-org',
      userId: 'staff',
      role: 'admin',
      createdAt: new Date(),
    })
    expect(await ensureMembership({id: 'staff', email: 'staff@example.com'})).toBeNull()

    const [org] = await db
      .select()
      .from(schema.appOrganization)
      .where(eq(schema.appOrganization.slug, 'whocards'))
    await db.insert(schema.appMember).values({
      id: 'm-default',
      organizationId: org!.id,
      userId: 'staff',
      role: 'facilitator',
      createdAt: new Date(),
    })
    expect(await ensureMembership({id: 'staff', email: 'staff@example.com'})).toEqual({
      organizationId: org!.id,
      role: 'facilitator',
    })
  })
})
