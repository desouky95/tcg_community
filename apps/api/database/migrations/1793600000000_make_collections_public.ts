import { BaseSchema } from '@adonisjs/lucid/schema'

// Tracked collections are public by default; the per-collection visibility picker was removed.
export default class extends BaseSchema {
  async up() {
    this.schema.raw("ALTER TABLE user_checklists ALTER COLUMN visibility SET DEFAULT 'public'")
    this.defer(async (db) => {
      await db.from('user_checklists').whereNot('visibility', 'public').update({ visibility: 'public', share_token: null })
    })
  }

  // Previous visibility choices are not restorable; only the default goes back.
  async down() {
    this.schema.raw("ALTER TABLE user_checklists ALTER COLUMN visibility SET DEFAULT 'private'")
  }
}
