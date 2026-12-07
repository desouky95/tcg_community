import vine from '@vinejs/vine'
export const updateOrCreateUserChecklistValidator = vine.create({
  expectedVersion: vine.number().withoutDecimals().min(1).nullable(),
  expectedChecklistVersion: vine.number().withoutDecimals().min(1),
  missingList: vine.string().optional(),
  duplicatesList: vine.string().optional(),
  collectedList: vine.string().optional(),
})

export const importUpdateChecklist = vine.create({
  file: vine.file({
    extnames: ['xlsx', 'xls'],
    size: '5mb',
  }),
  treatEmptyAsMissing: vine.boolean().optional(),
})
