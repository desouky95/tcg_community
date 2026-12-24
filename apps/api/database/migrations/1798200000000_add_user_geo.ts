import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.string('last_ip', 45).nullable()
      table.string('country_code', 2).nullable()
      table.timestamp('geo_checked_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable('users', (table) => {
      table.dropColumns('last_ip', 'country_code', 'geo_checked_at')
    })
  }
}
