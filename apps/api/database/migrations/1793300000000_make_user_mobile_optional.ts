import { BaseSchema } from '@adonisjs/lucid/schema'

/** Guest-order accounts may have no mobile when the order phone is invalid or already used. */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => table.string('mobile', 20).nullable().alter())
  }

  async down() {
    this.defer(async (db) => {
      await db.from('users').whereNull('mobile').update({ mobile: db.raw(`'missing-' || id`) })
    })
    this.schema.alterTable('users', (table) => table.string('mobile', 20).notNullable().alter())
  }
}
