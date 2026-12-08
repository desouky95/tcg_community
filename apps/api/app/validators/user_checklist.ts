import vine from '@vinejs/vine'
export const updateOrCreateUserChecklistValidator = vine.create({
  expectedVersion: vine.number().withoutDecimals().min(1).nullable(),
  expectedChecklistVersion: vine.number().withoutDecimals().min(1),
  // The bodyparser turns a cleared list ("") into null; nullable keeps it as "clear this list".
  missingList: vine.string().nullable().optional(),
  duplicatesList: vine.string().nullable().optional(),
  collectedList: vine.string().nullable().optional(),
})

export const importUpdateChecklist = vine.create({
  file: vine.file({
    extnames: ['xlsx', 'xls'],
    size: '5mb',
  }),
  treatEmptyAsMissing: vine.boolean().optional(),
})
