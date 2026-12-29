import type { MemoSourceMap } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'

/** The name or the id of a property, where a formula reads one. */
const PROPERTY_CALL = /(\bprop\(\s*)"((?:[^"\\]|\\.)*)"/g
const QUOTED = /["\\]/g
const ESCAPED = /\\(.)/g
/** What the user is writing right before the caret. */
const WORD_BEFORE_CARET = /[\p{L}\p{N}_]*$/u

export const writePropertyCall = (name: string) => `prop("${name.replaceAll(QUOTED, '\\$&')}")`

/** The hub keeps the ids of the properties, so that new names do no harm. People read the names. */
export const nameProperties = (expression: string, sources: MemoSourceMap) => {
    const names = new Map([...sources.values()].flatMap(({ properties }) => properties.map(({ id, name }) => [id, name] as const)))
    return expression.replaceAll(PROPERTY_CALL, (call, start: string, id: string) => {
        const name = names.get(id)
        return name === undefined ? call : `${start}"${name.replaceAll(QUOTED, '\\$&')}"`
    })
}

/** Keeps a formula from breaking once a property gets another name. For what the hub stores just as it comes. */
export const identifyProperties = (expression: string, { properties }: MemoSource) => {
    const ids = new Map(properties.filter(({ deletedAt }) => deletedAt === null).map(({ id, name }) => [name.toLowerCase(), id] as const))
    return expression.replaceAll(PROPERTY_CALL, (call, start: string, name: string) => {
        const id = ids.get(name.replaceAll(ESCAPED, '$1').toLowerCase())
        return id === undefined ? call : `${start}"${id}"`
    })
}

/** Puts something in the place of the word before the caret, and tells where the caret goes. Inside of a call it goes between the brackets. */
export const insertIntoFormula = (expression: string, caret: number, inserted: string, replacesWord: boolean) => {
    const before = expression.slice(0, caret)
    const kept = replacesWord ? before.replace(WORD_BEFORE_CARET, '') : before
    const place = inserted.endsWith('()') ? inserted.length - 1 : inserted.length
    return { expression: `${kept}${inserted}${expression.slice(caret)}`, caret: kept.length + place }
}

export const readWordBefore = (expression: string, caret: number) => WORD_BEFORE_CARET.exec(expression.slice(0, caret))?.[0] ?? ''

/** What a formula can call, by what it is for. The names and meanings are those of Notion. */
export const FORMULA_FUNCTIONS = {
    logic: ['if', 'ifs', 'and', 'or', 'not', 'empty', 'let', 'lets'],
    text: [
        'length',
        'substring',
        'contains',
        'test',
        'match',
        'replace',
        'replaceAll',
        'lower',
        'upper',
        'trim',
        'repeat',
        'padStart',
        'padEnd',
        'format',
        'formatNumber',
        'link',
        'style',
        'unstyle',
        'split',
        'join',
    ],
    number: [
        'add',
        'subtract',
        'multiply',
        'divide',
        'mod',
        'pow',
        'min',
        'max',
        'sum',
        'median',
        'mean',
        'abs',
        'round',
        'ceil',
        'floor',
        'sqrt',
        'cbrt',
        'exp',
        'ln',
        'log10',
        'log2',
        'sign',
        'pi',
        'e',
        'toNumber',
    ],
    date: [
        'now',
        'today',
        'minute',
        'hour',
        'day',
        'date',
        'week',
        'month',
        'year',
        'dateAdd',
        'dateSubtract',
        'dateBetween',
        'dateRange',
        'dateStart',
        'dateEnd',
        'timestamp',
        'fromTimestamp',
        'formatDate',
        'parseDate',
    ],
    list: [
        'at',
        'first',
        'last',
        'slice',
        'concat',
        'sort',
        'reverse',
        'unique',
        'includes',
        'find',
        'findIndex',
        'filter',
        'some',
        'every',
        'map',
        'flat',
        'count',
    ],
    row: ['name', 'email', 'id'],
} as const satisfies Record<string, readonly string[]>

export type FormulaFunctionGroup = keyof typeof FORMULA_FUNCTIONS
