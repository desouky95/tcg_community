import { BaseSchema } from '@adonisjs/lucid/schema'

// Per-collection settings: auto-wanted is opt-in, and the owner (not the link) decides what a share shows.
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('user_checklists', (table) => {
      table.boolean('auto_wanted').notNullable().defaultTo(false)
      table.string('share_lists').notNullable().defaultTo('missing,duplicates')
      table.string('share_missing_mode').notNullable().defaultTo('wanted')
    })
  }

  async down() {
    this.schema.alterTable('user_checklists', (table) => {
      table.dropColumn('auto_wanted')
      table.dropColumn('share_lists')
      table.dropColumn('share_missing_mode')
    })
  }
}
