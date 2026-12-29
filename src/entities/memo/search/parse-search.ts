import type { DateField, DateSpan, MemoCondition } from '@entities/memo/filter/filter.schema'
import { isTagName } from '@entities/memo/tag/tag-name'
import { addDaysToDateOnly } from '@shared/lib/date-only'

/** Words that stand for a condition. The user can take one back, and then they are words again. */
export type SearchPhrase = { text: string; condition: MemoCondition }

export type ParsedSearch = { words: string; phrases: readonly SearchPhrase[] }

type Match = Record<string, string | undefined>
type Rule = { pattern: string; read: (match: Match, today: string) => MemoCondition | null }

const EDITED = '고친|수정한|바꾼|edited|changed|modified|編集した|変更した'
const CREATED = '만든|쓴|작성한|created|written|made|作った|書いた|作成した'
const VERB = `(?:(?<edited>${EDITED})|(?<created>${CREATED}))`
const DAYS_MAX = 3650

const getField = ({ created }: Match): DateField => (created === undefined ? 'editedAt' : 'createdAt')
const createSpanRule = (pattern: string, span: DateSpan): Rule => ({
    pattern,
    read: (match) => ({ field: getField(match), operator: 'within', value: span }),
})
const createDayRule = (pattern: string, days: number): Rule => ({
    pattern,
    read: (match, today) => ({ field: getField(match), operator: 'is', value: addDaysToDateOnly(today, days) }),
})
const createRule = (pattern: string, condition: MemoCondition): Rule => ({ pattern, read: () => condition })

/** The languages of the app together, whatever the screen is shown in. `today` and `yesterday` need a verb, because memos are often about them. */
const RULES: readonly Rule[] = [
    {
        pattern: `(?:(?:최근|지난)\\s?(?<ko>\\d{1,4})일(?:\\s?(?:동안|안에))?|(?<within>\\d{1,4})일\\s?(?:안에|이내에?)|(?:last|past)\\s(?<en>\\d{1,4})\\sdays|過去(?<ja>\\d{1,4})日(?:間に?)?)(?:\\s?${VERB})?`,
        read: (match) => {
            const last = Number(match.ko ?? match.within ?? match.en ?? match.ja)
            return last < 1 || last > DAYS_MAX ? null : { field: getField(match), operator: 'within', value: { last, unit: 'day' } }
        },
    },
    createDayRule(`(?:오늘\\s?${VERB}|${VERB.replaceAll('?<', '?<_')}\\stoday|今日${VERB.replaceAll('?<', '?<__')})`, 0),
    createDayRule(`(?:어제\\s?${VERB}|${VERB.replaceAll('?<', '?<_')}\\syesterday|昨日${VERB.replaceAll('?<', '?<__')})`, -1),
    createSpanRule(`(?:이번\\s?주에?|this\\sweek|今週)(?:\\s?${VERB})?`, { this: 'week' }),
    createSpanRule(`(?:지난\\s?주에?|last\\sweek|先週)(?:\\s?${VERB})?`, { last: 7, unit: 'day' }),
    createSpanRule(`(?:이번\\s?달에?|this\\smonth|今月)(?:\\s?${VERB})?`, { this: 'month' }),
    createSpanRule(`(?:지난\\s?달에?|last\\smonth|先月)(?:\\s?${VERB})?`, { last: 1, unit: 'month' }),
    createRule('(?:사진|그림|이미지)이?가?\\s?있는|with\\s(?:photos?|images?|pictures?)|(?:写真|画像)の?(?:ある|付き)', {
        field: 'attachment',
        operator: 'any_of',
        value: ['image'],
    }),
    createRule('pdf가?\\s?있는|with\\spdfs?|pdfの?(?:ある|付き)', { field: 'attachment', operator: 'any_of', value: ['pdf'] }),
    createRule('(?:파일|첨부)이?가?\\s?있는|with\\s(?:files?|attachments?)|(?:ファイル|添付)の?(?:ある|付き)', {
        field: 'attachment',
        operator: 'not_empty',
    }),
    createRule('체크\\s?안\\s?한|unchecked|未チェック', { field: 'checklist', operator: 'is', value: 'unchecked' }),
    createRule('(?:모두|다)\\s?체크한|all\\schecked|全てチェック済み', { field: 'checklist', operator: 'is', value: 'checked' }),
    createRule('체크리스트가?\\s?있는|with\\s(?:a\\s)?checklists?|チェックリストの?ある', { field: 'checklist', operator: 'is', value: 'any' }),
    createRule('고정한|pinned|固定した', { field: 'pinned', operator: 'is', value: true }),
    createRule('즐겨찾기한|즐겨찾기에\\s?넣은|favorited?|お気に入りの?', { field: 'favorite', operator: 'is', value: true }),
    {
        pattern: '#(?<tag>\\S+)',
        read: ({ tag = '' }) => (isTagName(tag) ? { field: 'tag', operator: 'all_of', value: [tag] } : null),
    },
]

const COMPILED_RULES = RULES.map(({ pattern, read }) => ({ read, expression: new RegExp(`(?<=^|\\s)(?:${pattern})(?=\\s|$)`, 'giu') }))

const readGroups = (groups: Match = {}): Match =>
    Object.entries(groups).reduce<Match>((all, [name, value]) => ({ ...all, [name.replace(/^_+/, '')]: value ?? all[name.replace(/^_+/, '')] }), {})

/** Splits what was typed into words and conditions. `keptTexts` are phrases that stay words. */
export const parseSearch = (text: string, today: string, keptTexts: readonly string[] = []): ParsedSearch => {
    const parsed = COMPILED_RULES.reduce<ParsedSearch>(
        ({ words, phrases }, { expression, read }) => {
            const found = [...words.matchAll(expression)].flatMap((match) => {
                const condition = keptTexts.includes(match[0]) ? null : read(readGroups(match.groups), today)
                return condition === null ? [] : [{ text: match[0], condition }]
            })
            return { words: found.reduce((rest, phrase) => rest.replace(phrase.text, ' '), words), phrases: [...phrases, ...found] }
        },
        { words: text, phrases: [] },
    )
    return { ...parsed, words: parsed.words.trim().replace(/\s+/g, ' ') }
}
