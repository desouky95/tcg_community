import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class CheckoutGuest extends BaseModel {
  static table = 'checkout_guests'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare email: string

  @column()
  declare medusaCustomerId: string | null
}
