import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('oauth_consents', (table) => {
      table.increments('id')
      table.integer('user_id').unsigned().notNullable().references('users.id').onDelete('CASCADE')
      table.string('client_id').notNullable()
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.unique(['user_id', 'client_id'])
    })
    // One row holds a code and the access token it was exchanged for, so reusing the code can cancel the token.
    this.schema.createTable('oauth_grants', (table) => {
      table.increments('id')
      table.integer('user_id').unsigned().notNullable().references('users.id').onDelete('CASCADE')
      table.string('client_id').notNullable()
      table.text('redirect_uri').notNullable()
      table.string('code_challenge', 43).notNullable()
      table.string('code_hash', 64).notNullable().unique()
      table.timestamp('code_expires_at').notNullable()
      table.timestamp('code_used_at').nullable()
      table.string('token_hash', 64).nullable().unique()
      table.timestamp('token_expires_at').nullable()
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.index('user_id')
      table.index('created_at')
    })
  }

  async down() {
    this.schema.dropTable('oauth_grants')
    this.schema.dropTable('oauth_consents')
  }
}
