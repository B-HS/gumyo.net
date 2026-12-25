import { createHash } from 'node:crypto'

const CHART_ID_HASH_LENGTH = 32
const TITLE_TILDE_VARIANTS = /[〜～∼]/g
const TITLE_LATIN_MARKS = /(\p{Script=Latin})\p{M}+/gu
const TITLE_DECORATIONS = /\p{So}+/gu

const SOURCE_TITLE_ALIASES = new Map([['Life Is A Game ft.DD"ナカタ"Metal"', 'Life Is A Game ft.DD"ナカタ"Metal']])

/**
 * Titles that e-amusement and the difficulty table write with different letters.
 * The SINOBUZ official site and result screen have misprinted 焱影 as 火影.
 * The left side comes from an import and the right side is the difficulty table.
 */
const TITLE_MATCH_ALIASES: ReadonlyArray<readonly [source: string, catalog: string]> = [['火影', '焱影']]

/**
 * Key that turns a title of the difficulty table into a `chartId`.
 * The browser extension and the saved records share this rule, so changing it disconnects existing records.
 */
export const normalizeTitleKey = (title: string) => {
    const normalized = title.normalize('NFKC').replace(TITLE_TILDE_VARIANTS, '~').replace(/\s+/g, ' ').trim()

    return SOURCE_TITLE_ALIASES.get(normalized) ?? normalized
}

/**
 * Key that compares titles from different sources.
 * Decorations, Latin diacritics and spaces are ignored. Voiced marks of kana are kept.
 */
export const normalizeTitleMatchKey = (title: string) =>
    title
        .normalize('NFKD')
        .replace(TITLE_LATIN_MARKS, '$1')
        .normalize('NFC')
        .replace(TITLE_TILDE_VARIANTS, '~')
        .replace(TITLE_DECORATIONS, '')
        .replace(/\s+/g, '')
        .trim()
        .toUpperCase()

const MATCH_TITLE_ALIAS_MAP = new Map(
    TITLE_MATCH_ALIASES.map(([source, catalog]) => [normalizeTitleMatchKey(source), normalizeTitleMatchKey(catalog)]),
)

export const chartMatchKey = (title: string, difficulty: string) => {
    const key = normalizeTitleMatchKey(title)

    return (MATCH_TITLE_ALIAS_MAP.get(key) ?? key) + '\0' + difficulty
}

export const canonicalChartId = (title: string, difficulty: string) =>
    'chart-' +
    createHash('sha256')
        .update(normalizeTitleKey(title) + '\0' + difficulty)
        .digest('hex')
        .slice(0, CHART_ID_HASH_LENGTH)
