import vine from '@vinejs/vine'

export const createChecklistValidator = vine.create({
  type: vine.enum(['sticker', 'card']),
  name: vine.string().trim().unique({
    table: 'checklists',
    column: 'name',
  }),
  year: vine.string().minLength(4).maxLength(4),
  totalCards: vine.number().optional(),
  categoryId: vine.string().exists({
    table: 'categories',
    column: 'slug',
  }),
})

export const updateChecklistValidator = vine.withMetaData<{ id: number }>().create({
  expectedChecklistVersion: vine.number().withoutDecimals().min(1),
  replaceBases: vine.boolean().optional(),
  replaceVariants: vine.boolean().optional(),
  confirmedTitles: vine.array(vine.string()).optional(),
  type: vine.enum(['sticker', 'card']),
  name: vine
    .string()
    .trim()
    .unique({
      table: 'checklists',
      column: 'name',
      filter(db, _value, field) {
        db.where('id', '!=', field.meta.id)
      },
    }),
  year: vine.string().minLength(4).maxLength(4),
  totalCards: vine.number().optional(),
  categoryId: vine.string().exists({
    table: 'categories',
    column: 'slug',
  }),
})
