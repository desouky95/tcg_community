import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('scrape_jobs', (table) => table.jsonb('snapshot').nullable())
  }

  async down() {
    this.schema.alterTable('scrape_jobs', (table) => table.dropColumn('snapshot'))
  }
}
