import Card from '#models/card'
import Checklist from '#models/checklist'
import { CARD_THUMB_WIDTH, cardImageExtnames, cardImageStorage } from '#services/card_image_storage'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'

const isId = (value: unknown) => /^[1-9]\d*$/.test(String(value))

export default class CardImagesController {
  /** Admin: every live card of a checklist (variants included) with its image. */
  async index({ params, response }: HttpContext) {
    if (!isId(params.id)) return response.badRequest({ error: 'Invalid checklist ID' })
    const checklist = await Checklist.find(params.id)
    if (!checklist) return response.notFound({ error: 'Checklist not found' })
    const cards = await Card.query()
      .where('checklistId', checklist.id)
      .whereNot('status', 'archived')
      .orderBy('order')
      .orderBy('id')
    return {
      data: cards.map((card) => ({
        id: card.id,
        number: card.number,
        name: card.name,
        section: card.section,
        variant: card.variant,
        imageUrl: card.imageUrl,
      })),
    }
  }

  /** Admin: upload or replace one card's image. */
  async update({ params, request, response }: HttpContext) {
    const card = await this.card(params)
    if (!card) return response.notFound({ error: 'Card not found' })
    const file = request.file('image', { size: '5mb', extnames: cardImageExtnames })
    if (!file) return response.unprocessableEntity({ error: 'Choose an image to upload' })
    if (!file.isValid) return response.unprocessableEntity({ errors: file.errors })

    const previous = card.imagePath
    card.imagePath = await cardImageStorage.store(card.checklistId!, card.id, file)
    try {
      await card.save()
    } catch (error) {
      await cardImageStorage.remove(card.imagePath)
      throw error
    }
    // The new image is saved; a failed cleanup only leaves an orphan object.
    await cardImageStorage.remove(previous).catch(() => {})
    return { data: { id: card.id, imageUrl: card.imageUrl } }
  }

  /** Admin: remove one card's image. */
  async destroy({ params, response }: HttpContext) {
    const card = await this.card(params)
    if (!card) return response.notFound({ error: 'Card not found' })
    const previous = card.imagePath
    card.imagePath = null
    await card.save()
    await cardImageStorage.remove(previous).catch(() => {})
    return { data: { id: card.id, imageUrl: null } }
  }

  /** Public: the image bytes, so storefronts never need disk credentials. `w=320` serves the WebP thumbnail. */
  async show({ params, request, response }: HttpContext) {
    if (!isId(params.id)) return response.notFound({ error: 'Card image not found' })
    const card = await Card.find(params.id)
    if (!card?.imagePath || !(await cardImageStorage.exists(card.imagePath))) {
      return response.notFound({ error: 'Card image not found' })
    }
    // Any other width serves the original, so a bad query never forces a resize.
    let key = card.imagePath
    let cache = 'public, max-age=31536000, immutable'
    if (request.qs().w === String(CARD_THUMB_WIDTH)) {
      // A failed resize still shows the card: serve the original, uncached, so the thumbnail URL is retried.
      key = await cardImageStorage.thumbnail(card.imagePath).catch((error) => {
        logger.error({ err: error, cardId: card.id }, 'card thumbnail failed')
        cache = 'no-store'
        return card.imagePath!
      })
    }
    response.header('Content-Type', cardImageStorage.contentType(key))
    response.header('Cache-Control', cache)
    return response.stream(await cardImageStorage.stream(key))
  }

  private async card(params: Record<string, unknown>) {
    if (!isId(params.id) || !isId(params.cardId)) return null
    return Card.query()
      .where('id', Number(params.cardId))
      .where('checklistId', Number(params.id))
      .whereHas('checklist', (q) => q.whereNot('status', 'archived'))
      .first()
  }
}
