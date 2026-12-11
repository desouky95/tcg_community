import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('scrape_artifacts', (table) => {
      table.string('id').primary()
      table.jsonb('artifact').notNullable()
    })
  }

  async down() {
    this.schema.dropTable('scrape_artifacts')
  }
}
