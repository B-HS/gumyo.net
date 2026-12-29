import type { MemoProperty } from '@entities/memo/database/database.schema'
import { createOptionValue } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { isDateOnly } from '@shared/lib/date-only'

const CHECKED_WORDS: readonly string[] = ['true', '1', 'yes', 'v', 'x', 'o', '예', 'はい']
const NOISE_IN_NUMBERS = /[\s,₩$€¥£%]/g
const DATE_PARTS = /^(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})[일.]?$/
const DATE_PART_LENGTH = 2
const PERCENT = 100

/** Reads a number however it is written, as in `₩12,000` or `45%`. */
export const parseNumber = (text: string) => {
    const digits = text.replaceAll(NOISE_IN_NUMBERS, '')
    const number = digits === '' ? Number.NaN : Number(digits)
    if (!Number.isFinite(number)) return null
    return text.includes('%') ? number / PERCENT : number
}

/** Reads a day as `2027-02-03`, `2027.2.3` or `2027년 2월 3일`. */
export const parseDay = (text: string) => {
    const [, year, month = '', day = ''] = DATE_PARTS.exec(text.trim()) ?? []
    if (year === undefined) return null
    const date = [year, month.padStart(DATE_PART_LENGTH, '0'), day.padStart(DATE_PART_LENGTH, '0')].join('-')
    return isDateOnly(date) ? date : null
}

const parseMoment = (text: string) => {
    const time = Date.parse(text)
    return Number.isNaN(time) ? null : new Date(time).toISOString()
}

const parseOptions = ({ type, options }: MemoProperty, text: string) => {
    const names = type === 'multi_select' ? text.split(',') : [text]
    const ids = names.flatMap((name) => options.find((option) => option.name.toLowerCase() === name.trim().toLowerCase())?.id ?? [])
    return createOptionValue(type, ids)
}

/** Reads pasted text as the type of a property. `undefined` means that the text says nothing for it, and that the cell stays as it is. */
export const parseValue = (property: MemoProperty, written: string): MemoValue | null | undefined => {
    const text = written.trim()
    const nothing = text === '' ? null : undefined
    switch (property.type) {
        case 'text':
            return text === '' ? null : { text }
        case 'url':
            return text === '' ? null : { url: text }
        case 'email':
            return text === '' ? null : { email: text }
        case 'phone':
            return text === '' ? null : { phone: text }
        case 'checkbox':
            return CHECKED_WORDS.includes(text.toLowerCase()) ? { checkbox: true } : null
        case 'number': {
            const number = parseNumber(text)
            return number === null ? nothing : { number }
        }
        case 'date': {
            const from = parseDay(text) ?? parseMoment(text)
            return from === null ? nothing : { date: { from, to: null, timeZone: null } }
        }
        case 'select':
        case 'multi_select':
        case 'status':
            return parseOptions(property, text) ?? nothing
        default:
            return undefined
    }
}
