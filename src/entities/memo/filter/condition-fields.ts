import type { MemoCondition } from '@entities/memo/filter/filter.schema'

export type ConditionField = MemoCondition['field']

/** What the user can choose for the fields that have a fixed set of values. The first one is where a new condition begins. */
const PRESETS = {
    editedAt: [
        { field: 'editedAt', operator: 'within', value: { last: 7, unit: 'day' } },
        { field: 'editedAt', operator: 'within', value: { this: 'day' } },
        { field: 'editedAt', operator: 'within', value: { this: 'week' } },
        { field: 'editedAt', operator: 'within', value: { this: 'month' } },
        { field: 'editedAt', operator: 'within', value: { last: 30, unit: 'day' } },
        { field: 'editedAt', operator: 'within', value: { last: 365, unit: 'day' } },
    ],
    createdAt: [
        { field: 'createdAt', operator: 'within', value: { last: 7, unit: 'day' } },
        { field: 'createdAt', operator: 'within', value: { this: 'day' } },
        { field: 'createdAt', operator: 'within', value: { this: 'week' } },
        { field: 'createdAt', operator: 'within', value: { this: 'month' } },
        { field: 'createdAt', operator: 'within', value: { last: 30, unit: 'day' } },
        { field: 'createdAt', operator: 'within', value: { last: 365, unit: 'day' } },
    ],
    checklist: [
        { field: 'checklist', operator: 'is', value: 'unchecked' },
        { field: 'checklist', operator: 'is', value: 'checked' },
        { field: 'checklist', operator: 'is', value: 'any' },
    ],
    attachment: [
        { field: 'attachment', operator: 'not_empty' },
        { field: 'attachment', operator: 'any_of', value: ['image'] },
        { field: 'attachment', operator: 'any_of', value: ['pdf'] },
        { field: 'attachment', operator: 'any_of', value: ['video'] },
        { field: 'attachment', operator: 'any_of', value: ['audio'] },
        { field: 'attachment', operator: 'any_of', value: ['drawing'] },
    ],
    pinned: [
        { field: 'pinned', operator: 'is', value: true },
        { field: 'pinned', operator: 'is', value: false },
    ],
    favorite: [
        { field: 'favorite', operator: 'is', value: true },
        { field: 'favorite', operator: 'is', value: false },
    ],
} as const satisfies Partial<Record<ConditionField, readonly MemoCondition[]>>

export const CONDITION_FIELDS = [
    'tag',
    'editedAt',
    'createdAt',
    'checklist',
    'attachment',
    'pinned',
    'favorite',
    'text',
] as const satisfies readonly ConditionField[]

export const TAG_OPERATORS = ['all_of', 'any_of', 'none_of'] as const

/** The choices for a condition. One that is not among the usual ones is there as well. */
export const listPresets = (condition: MemoCondition): readonly MemoCondition[] => {
    if (condition.field === 'tag' || condition.field === 'text') return []
    const presets: readonly MemoCondition[] = PRESETS[condition.field]
    const isUsual = presets.some((preset) => JSON.stringify(preset) === JSON.stringify(condition))
    return isUsual ? presets : [...presets, condition]
}

export const createCondition = (field: ConditionField): MemoCondition => {
    if (field === 'tag') return { field, operator: 'all_of', value: [] }
    if (field === 'text') return { field, operator: 'contains', value: '' }
    return PRESETS[field][0]
}

/** Whether a condition says anything. Without tags or words it does not. */
export const isConditionComplete = (condition: MemoCondition) =>
    condition.field === 'tag' || condition.field === 'text' ? condition.value.length > 0 : true
