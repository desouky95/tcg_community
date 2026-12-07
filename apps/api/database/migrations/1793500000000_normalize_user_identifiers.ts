import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Emails are stored lowercase and emails/usernames are unique regardless of case, so sign-in
 * and password reset always resolve the same account. Usernames keep their display casing.
 */
export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
      for (const column of ['email', 'username']) {
        const duplicates = await db
          .from('users')
          .whereNotNull(column)
          .select(db.raw(`lower(${column}) as value`))
          .groupByRaw(`lower(${column})`)
          .havingRaw('count(*) > 1')
        // Merging accounts is a product decision, so stop instead of picking a winner.
        if (duplicates.length)
          throw new Error(
            `users.${column} has ${duplicates.length} value(s) shared by several accounts when case is ignored; resolve them before migrating`
          )
      }
      await db.rawQuery('update users set email = lower(email) where email <> lower(email)')
      await db.rawQuery('create unique index users_email_lower_unique on users (lower(email))')
      await db.rawQuery('create unique index users_username_lower_unique on users (lower(username))')
    })
  }

  async down() {
    this.defer(async (db) => {
      await db.rawQuery('drop index if exists users_email_lower_unique')
      await db.rawQuery('drop index if exists users_username_lower_unique')
    })
  }
}
