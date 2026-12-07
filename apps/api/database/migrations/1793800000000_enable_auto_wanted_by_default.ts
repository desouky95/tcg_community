import { BaseSchema } from '@adonisjs/lucid/schema'

// Auto-wanted is on by default; a separate migration because 1793700000000 already ran with `false`.
export default class extends BaseSchema {
  async up() {
    this.schema.raw('ALTER TABLE user_checklists ALTER COLUMN auto_wanted SET DEFAULT true')
    this.defer(async (db) => {
      await db.from('user_checklists').update({ auto_wanted: true })
    })
  }

  // Per-collection choices made after `up` are not restorable; only the default goes back.
  async down() {
    this.schema.raw('ALTER TABLE user_checklists ALTER COLUMN auto_wanted SET DEFAULT false')
  }
}
