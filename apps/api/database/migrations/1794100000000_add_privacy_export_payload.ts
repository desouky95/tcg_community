import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('privacy_exports', (table) => table.text('payload').nullable())
  }

  async down() {
    this.schema.alterTable('privacy_exports', (table) => table.dropColumn('payload'))
  }
}
