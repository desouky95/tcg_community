import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('cards', (table) => {
      table.string('status_before_archive').nullable()
    })
    this.schema.alterTable('checklists', (table) => {
      table.string('scraper_source_url', 2048).nullable().unique()
    })
    this.schema.createTable('checklist_scrape_approvals', (table) => {
      table.string('id').primary()
      table.integer('checklist_id').notNullable().references('checklists.id').onDelete('CASCADE')
      table.integer('requested_checklist_id').nullable()
    })
  }

  async down() {
    this.schema.dropTable('checklist_scrape_approvals')
    this.schema.alterTable('checklists', (table) => table.dropColumn('scraper_source_url'))
    this.schema.alterTable('cards', (table) => table.dropColumn('status_before_archive'))
  }
}
