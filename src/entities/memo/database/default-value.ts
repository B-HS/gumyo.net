import type { MemoOption, MemoPropertyConfig, PropertyType } from '@entities/memo/database/database.schema'
import { createOptionValue, hasOptions, readOptionIds, readText } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'

const DEFAULT_TYPES: readonly PropertyType[] = [
    'text',
    'number',
    'select',
    'multi_select',
    'status',
    'date',
    'person',
    'checkbox',
    'url',
    'email',
    'phone',
]
const TEXT_KEYS = ['text', 'url', 'email', 'phone'] as const

/** Whether new rows can begin with something in a property of this type. */
export const canHaveDefault = (type: PropertyType) => DEFAULT_TYPES.includes(type)

const isEmpty = (value: MemoValue) => {
    if ('checkbox' in value) return !value.checkbox
    if ('person' in value) return value.person.length === 0
    return TEXT_KEYS.some((key) => key in value) && readText(value).trim() === ''
}

/** Takes away a default that says nothing, and options that are not there any more, because the hub refuses both. */
export const cleanDefault = (config: MemoPropertyConfig, type: PropertyType, options: readonly Pick<MemoOption, 'id'>[]): MemoPropertyConfig => {
    const { default: said, ...others } = config
    if (said === undefined) return config
    const known = readOptionIds(said).filter((id) => options.some((option) => option.id === id))
    const value = hasOptions({ type }) ? createOptionValue(type, known) : said
    return value === null || !canHaveDefault(type) || isEmpty(value) ? others : { ...config, default: value }
}
