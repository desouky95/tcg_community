import { BaseSeeder } from '@adonisjs/lucid/seeders'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import env from '#start/env'
import { applyEntries, lockCollection, startCollection } from '#services/collection_progress_service'

// Local test data: demo checklists when none exist, generated cards for any checklist without cards,
// and tracked collections with owned, spare and wanted cards for the first collectors.
// Idempotent: re-running skips checklists that have cards and collections that already hold cards.
const SECTIONS = ['Intro', 'Stadiums', 'Team Alpha', 'Team Bravo', 'Team Charlie', 'Legends', 'Specials']
const TYPES = ['Base', 'Base', 'Base', 'Foil', 'Rookie']
const PER_SECTION = 18
const SEEDED_USERS = 5
const SEEDED_CHECKLISTS = 3
// host.docker.internal is the developer's own machine as seen from the .env.dev containers.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', 'postgres', 'db', 'host.docker.internal']

const demoChecklists = [
  { name: 'Demo Sticker Album 2026', slug: 'demo-sticker-album-2026', type: 'sticker' },
  { name: 'Demo Trading Cards 2026', slug: 'demo-trading-cards-2026', type: 'card' },
]

export default class extends BaseSeeder {
  // Dev only: `db:seed` skips this seeder in production and test.
  static environment = ['development']

  async run() {
    // Belt and braces for `--files` runs: refuse unless NODE_ENV is development and the database is local.
    const host = env.get('API_DB_HOST')
    if (app.nodeEnvironment !== 'development' || !LOCAL_HOSTS.includes(host)) {
      throw new Error(
        `collection_seeder is dev-only; NODE_ENV is ${app.nodeEnvironment} and API_DB_HOST is ${host}`
      )
    }
    const now = DateTime.utc().toSQL()

    const [{ count }] = await db.from('checklists').count('* as count')
    if (Number(count) === 0) {
      const [category] = await db
        .table('categories')
        .insert({ name: 'Demo Football', slug: 'demo-football', parent_id: -1, created_at: now, updated_at: now })
        .returning('id')
      for (const checklist of demoChecklists) {
        await db.table('checklists').insert({
          ...checklist,
          year: 2026,
          category_id: category.id ?? category,
          total_cards: 0,
          created_at: now,
          updated_at: now,
        })
      }
    }

    const empty = await db
      .from('checklists as c')
      .whereNot('c.status', 'archived')
      .whereNotExists((query) => query.from('cards').whereColumn('cards.checklist_id', 'c.id'))
      .select('c.id')

    for (const { id } of empty) {
      const cards = SECTIONS.flatMap((section, sectionIndex) =>
        Array.from({ length: PER_SECTION }, (_, index) => {
          const order = sectionIndex * PER_SECTION + index + 1
          return {
            checklist_id: id,
            number: String(order),
            name: `${section} ${index + 1}`,
            section,
            type: TYPES[order % TYPES.length],
            order,
            need_count: 0,
            hold_count: 0,
            offer_count: 0,
            created_at: now,
            updated_at: now,
          }
        })
      )
      await db.table('cards').multiInsert(cards)
      await db.from('checklists').where('id', id).update({ total_cards: cards.length, updated_at: now })
    }

    await this.seedCollections()
  }

  private async seedCollections() {
    const users = await db
      .from('users')
      .where('status', 'active')
      .where('blocked', false)
      .orderBy('id')
      .limit(SEEDED_USERS)
      .select('id')
    const checklists = await db
      .from('checklists as c')
      .whereNot('c.status', 'archived')
      .whereExists((query) => query.from('cards').whereColumn('cards.checklist_id', 'c.id'))
      .orderBy('c.id')
      .limit(SEEDED_CHECKLISTS)
      .select('c.id')

    for (const { id: userId } of users) {
      for (const { id: checklistId } of checklists) {
        await db.transaction(async (trx) => {
          const started = await startCollection(trx, userId, checklistId)
          const collection = await lockCollection(trx, userId, checklistId, started.version)
          const holdsCards =
            Boolean(collection.collectedList) ||
            (await trx
              .from('user_checklist_cards')
              .where('user_checklist_id', collection.id)
              .where('quantity', '>', 0)
              .first())
          if (holdsCards) return

          const cards = await trx
            .from('cards')
            .where('checklist_id', checklistId)
            .whereNull('variant')
            .whereNot('status', 'archived')
            .orderBy('order')
            .select('id')
          // Deterministic spread per collector: ~15% spares (2-4 copies), ~45% single copies, the rest wanted.
          const entries = cards.map(({ id: cardId }, index) => {
            const roll = (userId * 37 + index * 17 + checklistId * 11) % 100
            const quantity = roll < 15 ? 2 + (roll % 3) : roll < 60 ? 1 : 0
            return { cardId, quantity, offeredQuantity: Math.max(quantity - 1, 0), wanted: quantity === 0 }
          })
          if (entries.length) await applyEntries(trx, collection, entries)
        })
      }
    }
  }
}
