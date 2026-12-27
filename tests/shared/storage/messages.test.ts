import { describe, expect, test } from 'bun:test'
import { createTranslator } from 'next-intl'
import { type Locale, LOCALES } from '@shared/i18n/locale'
import en from '@shared/storage/messages/en.json'
import ja from '@shared/storage/messages/ja.json'
import ko from '@shared/storage/messages/ko.json'

const MESSAGES: Record<Locale, typeof ko> = { ko, ja, en }
const MISSING_FEATURE_WORDS = /암호화|검색|暗号|検索|encrypt|search/i
const PLACEHOLDER = /(?<!(?:one|other|=\d) )\{(\w+)[,}]/g
const TAG = /<(\w+)>/g
const TEXT_VALUES = {
    name: `a'{b}"c`,
    size: '1.0 MB',
    ext: 'PDF',
    current: 'A',
    next: 'B',
    field: 'A',
    order: 'B',
    unit: 'second',
    kind: 'A',
    folder: 'A',
    page: 2,
}
const COUNTS = [0, 1, 1234]

const isMessageKey = (key: string): key is keyof typeof ko => Object.hasOwn(ko, key)
const MESSAGE_KEYS = Object.keys(ko).filter(isMessageKey)

const listNames = (message: string) =>
    [...new Set([PLACEHOLDER, TAG].flatMap((pattern) => [...message.matchAll(pattern)].map(([, name]) => name)))].toSorted()

const createText = (locale: Locale) =>
    createTranslator({
        locale,
        messages: MESSAGES[locale],
        onError: (error) => {
            throw error
        },
    })

describe('storage 의 문구', () => {
    test('자리표시자와 태그가 세 언어에서 같다', () => {
        const listAll = (locale: Locale) => Object.fromEntries(Object.entries(MESSAGES[locale]).map(([key, text]) => [key, listNames(text)]))

        expect(listAll('ja')).toEqual(listAll('ko'))
        expect(listAll('en')).toEqual(listAll('ko'))
    })

    test.each(LOCALES)('%s 의 모든 문구가 오류 없이 그려진다', (locale) => {
        const t = createText(locale)
        const texts = COUNTS.flatMap((count) => {
            const values = { ...TEXT_VALUES, count, folders: count, files: count, failed: count, total: count }
            return MESSAGE_KEYS.map((key) => t.markup(key, { ...values, num: (chunks) => chunks }))
        })

        expect(texts.filter((text) => text.trim() === '')).toEqual([])
    })

    test('폴더를 지울 때 함께 지워지는 파일의 수를 언어에 맞게 알린다', () => {
        const readText = (locale: Locale, count: number) => createText(locale)('deleteFolderDescription', { name: '사진', count })

        expect(readText('ko', 0)).toBe('“사진” 폴더를 삭제합니다. 안에 든 파일은 없습니다. 삭제한 뒤에는 되돌릴 수 없습니다.')
        expect(readText('en', 1)).toBe('This deletes the folder “사진” and the file in it. This cannot be undone.')
        expect(readText('ja', 1234)).toBe('「사진」フォルダを削除します。中のファイル1,234件も一緒に削除されます。削除すると元に戻せません。')
    })

    test.each(LOCALES)('%s 에 없는 기능인 암호화와 검색을 소개하지 않는다', (locale) => {
        expect(Object.values(MESSAGES[locale]).filter((text) => MISSING_FEATURE_WORDS.test(text))).toEqual([])
    })
})
