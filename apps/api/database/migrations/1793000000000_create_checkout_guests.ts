import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('checkout_guests', (table) => {
      table.increments('id')
      table.string('email', 254).notNullable().unique()
      table.string('medusa_customer_id').nullable().unique()
    })
    this.schema.alterTable('otp_challenges', (table) => {
      table.string('checkout_cart_id', 255).nullable()
      table.index(['checkout_cart_id', 'created_at'])
    })
  }

  async down() {
    this.schema.alterTable('otp_challenges', (table) => {
      table.dropIndex(['checkout_cart_id', 'created_at'])
      table.dropColumn('checkout_cart_id')
    })
    this.schema.dropTable('checkout_guests')
  }
}
