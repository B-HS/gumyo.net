import type { z } from 'zod'

export type JsonIssue = { message: string; path?: string; line?: number; column?: number }
export type JsonResult = { isValid: true; value: unknown } | { isValid: false; issue: { message: string; line: number; column: number } }

type JsonContainer = { isArray: boolean; path: readonly (string | number)[]; key: string | number }

const JSON_TOKEN_PATTERN =
    /"[^"\\\p{Cc}]*(?:(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})|[\x7f-\x9f])[^"\\\p{Cc}]*)*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[^ \t\r\n]/gu
const JSON_LITERAL_PATTERN = /^(?:".*"|-?\d.*|true|false|null)$/su
const PLAIN_KEY_PATTERN = /^[\p{L}_$][\p{L}\p{N}_$]*$/u
const DOTTED_INDEX_PATTERN = /\.(\d+)(?=[.[]|$)/g
const LAST_SEGMENT_PATTERN = /(?:\["(?:[^"\\]|\\.)*"\]|\[\d+\]|\.?[^.[\]]+)$/u

const EXPECTATION_MESSAGE = {
    value: '값이 필요합니다.',
    key: '큰따옴표로 묶은 이름이 필요합니다.',
    colon: '이름 뒤에 콜론이 필요합니다.',
    separator: '쉼표나 닫는 괄호가 필요합니다.',
    end: '닫는 괄호 뒤에 다른 글자가 있습니다.',
} as const

const TRAILING_COMMA_MESSAGE = '닫는 괄호 앞의 쉼표를 지우세요.'
const UNCLOSED_TEXT_MESSAGE = '큰따옴표가 닫히지 않았거나 쓸 수 없는 글자가 있습니다.'
const UNREADABLE_MESSAGE = 'JSON 을 읽을 수 없습니다.'
const INVALID_VALUE_MESSAGE = '값이 올바르지 않습니다.'
const DEFAULT_CUSTOM_MESSAGE = 'Invalid input'

const VALUE_TYPE_LABEL = new Map([
    ['string', '글자'],
    ['number', '숫자'],
    ['int', '정수'],
    ['boolean', 'true 또는 false'],
    ['array', '대괄호 목록'],
    ['tuple', '대괄호 목록'],
    ['object', '중괄호 객체'],
    ['record', '중괄호 객체'],
])
const FORMAT_LABEL = new Map([
    ['email', '이메일'],
    ['url', '주소'],
    ['date', '날짜(2026-12-25)'],
    ['datetime', '날짜와 시각'],
    ['uuid', 'UUID'],
])
const SIZE_UNIT = new Map([
    ['string', '자'],
    ['array', '개'],
    ['set', '개'],
])

const formatPath = (path: readonly PropertyKey[]) =>
    path.reduce<string>((text, key) => {
        if (typeof key === 'number') return `${text}[${key}]`
        const name = String(key)
        if (!PLAIN_KEY_PATTERN.test(name)) return `${text}[${JSON.stringify(name)}]`
        return text === '' ? name : `${text}.${name}`
    }, '')

const toPosition = (text: string, offset: number) => {
    const before = text.slice(0, offset)
    return { line: before.split('\n').length, column: offset - before.lastIndexOf('\n') }
}

const inspectJson = (text: string) => {
    const offsetByPath = new Map<string, number>()
    const stack: JsonContainer[] = []
    let expected: keyof typeof EXPECTATION_MESSAGE = 'value'
    let canClose = false
    let lastOffset = 0

    const getExpectedAfterValue = () => (stack.length > 0 ? 'separator' : 'end')

    for (const match of text.matchAll(JSON_TOKEN_PATTERN)) {
        const token = match[0]
        const container = stack.at(-1)
        const isOpening = token === '{' || token === '['
        const isClosing = container !== undefined && token === (container.isArray ? ']' : '}')

        if (token === '"') return { offsetByPath, issue: { offset: match.index, message: UNCLOSED_TEXT_MESSAGE } }
        if (isClosing && !canClose && (expected === 'key' || (container.isArray && expected === 'value')))
            return { offsetByPath, issue: { offset: lastOffset, message: TRAILING_COMMA_MESSAGE } }

        if (isClosing && canClose) {
            stack.pop()
            expected = getExpectedAfterValue()
            canClose = stack.length > 0
        } else if (container && expected === 'separator' && token === ',') {
            container.key = typeof container.key === 'number' ? container.key + 1 : container.key
            expected = container.isArray ? 'value' : 'key'
            canClose = false
        } else if (expected === 'colon' && token === ':') {
            expected = 'value'
        } else if (container && expected === 'key' && token.startsWith('"')) {
            container.key = String(JSON.parse(token))
            offsetByPath.set(formatPath([...container.path, container.key]), match.index)
            expected = 'colon'
            canClose = false
        } else if (expected === 'value' && (isOpening || JSON_LITERAL_PATTERN.test(token))) {
            const path = container ? [...container.path, container.key] : []
            if (container?.isArray) offsetByPath.set(formatPath(path), match.index)

            if (isOpening) {
                const isArray = token === '['
                stack.push({ isArray, path, key: isArray ? 0 : '' })
                expected = isArray ? 'value' : 'key'
                canClose = true
            } else {
                expected = getExpectedAfterValue()
                canClose = stack.length > 0
            }
        } else {
            const isMarkMissing = expected === 'separator' || expected === 'colon'
            return { offsetByPath, issue: { offset: isMarkMissing ? lastOffset : match.index, message: EXPECTATION_MESSAGE[expected] } }
        }

        lastOffset = match.index + token.length - 1
    }

    return { offsetByPath, issue: expected === 'end' ? null : { offset: lastOffset, message: EXPECTATION_MESSAGE[expected] } }
}

/**
 * Parses the text, or tells where it stops being JSON. The position is counted here, because browsers word their parse errors differently.
 * @param text - the text of the editor
 */
export const readJson = (text: string): JsonResult => {
    try {
        const value: unknown = JSON.parse(text)
        return { isValid: true, value }
    } catch {
        const { offset, message } = inspectJson(text).issue ?? { offset: 0, message: UNREADABLE_MESSAGE }
        return { isValid: false, issue: { ...toPosition(text, offset), message } }
    }
}

/**
 * Creates a function that finds the line of a path such as `items[0].name` or `items.0.name`. A key that is not in the text gets the line of its nearest parent.
 * @param text - the text of the editor
 */
export const createLineFinder = (text: string) => {
    const { offsetByPath } = inspectJson(text)

    const findLine = (path: string): number => {
        const offset = offsetByPath.get(path)
        if (offset !== undefined) return toPosition(text, offset).line

        const parent = path.replace(LAST_SEGMENT_PATTERN, '')
        return parent === '' || parent === path ? 1 : findLine(parent)
    }

    return (path: string) => findLine(path.replace(DOTTED_INDEX_PATTERN, '[$1]'))
}

const toSizeMessage = (origin: string, size: number | bigint, word: '이상' | '이하') => {
    const unit = SIZE_UNIT.get(origin)
    return unit ? `${size}${unit} ${word}이어야 합니다.` : `${size} ${word}이어야 합니다.`
}

const toMessage = (issue: z.core.$ZodIssue) => {
    if (issue.code === 'invalid_type') return `${VALUE_TYPE_LABEL.get(issue.expected) ?? issue.expected} 형식이어야 합니다.`
    if (issue.code === 'invalid_value') return `${issue.values.map(String).join(', ')} 중 하나여야 합니다.`
    if (issue.code === 'unrecognized_keys') return '쓸 수 없는 이름입니다.'
    if (issue.code === 'invalid_format') return `${FORMAT_LABEL.get(issue.format) ?? '정해진'} 형식이어야 합니다.`
    if (issue.code === 'too_small' && issue.inclusive !== false) return toSizeMessage(issue.origin, issue.minimum, '이상')
    if (issue.code === 'too_big' && issue.inclusive !== false) return toSizeMessage(issue.origin, issue.maximum, '이하')
    if (issue.code === 'custom' && issue.message !== DEFAULT_CUSTOM_MESSAGE) return issue.message
    return INVALID_VALUE_MESSAGE
}

/**
 * Turns a schema failure into issues with a path such as `workExperiences[0].name.ko` and a Korean sentence.
 * Messages written in the schema are used only for `refine` and other custom checks, because the default messages are in English.
 */
export const toFieldIssues = ({ issues }: z.ZodError): JsonIssue[] =>
    issues.flatMap((issue) => {
        const paths = issue.code === 'unrecognized_keys' ? issue.keys.map((key) => [...issue.path, key]) : [issue.path]
        return paths.map((path) => ({ path: formatPath(path), message: toMessage(issue) }))
    })
