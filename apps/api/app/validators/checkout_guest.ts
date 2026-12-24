import vine from '@vinejs/vine'

export const guestContactValidator = vine.create({
  email: vine.string().trim().toLowerCase().maxLength(254).email(),
  cart_id: vine.string().trim().maxLength(255).regex(/^cart_[a-zA-Z0-9]+$/),
  create_account: vine.boolean().optional(),
  phone: vine.string().trim().maxLength(40).optional(),
})

export const guestAvailabilityValidator = vine.create({
  email: vine.string().trim().toLowerCase().maxLength(254).email().optional(),
  phone: vine.string().trim().maxLength(40).optional(),
})

export const orderTrackLookupValidator = vine.create({
  order_number: vine.string().trim().minLength(1).maxLength(64),
  contact: vine.string().trim().minLength(3).maxLength(254),
})
