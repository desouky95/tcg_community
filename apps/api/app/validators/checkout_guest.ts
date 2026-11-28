import vine from '@vinejs/vine'

const contact = {
  email: vine.string().trim().toLowerCase().maxLength(254).email(),
  cart_id: vine.string().trim().maxLength(255).regex(/^cart_[a-zA-Z0-9]+$/),
}

export const requestCheckoutCodeValidator = vine.create(contact)
export const verifyCheckoutCodeValidator = vine.create({
  ...contact,
  code: vine.string().trim().regex(/^\d{6}$/),
})
