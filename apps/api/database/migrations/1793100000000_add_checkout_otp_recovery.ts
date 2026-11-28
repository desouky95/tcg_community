import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('otp_challenges', (table) => {
      table.integer('checkout_guest_id').nullable().references('id').inTable('checkout_guests').onDelete('SET NULL')
      table.index(['purpose', 'created_at'])
    })
  }

  async down() {
    this.schema.alterTable('otp_challenges', (table) => {
      table.dropIndex(['purpose', 'created_at'])
      table.dropColumn('checkout_guest_id')
    })
  }
}
