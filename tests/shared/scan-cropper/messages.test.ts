import { expect, test } from 'bun:test'
import en from '@shared/scan-cropper/messages/en.json'
import ja from '@shared/scan-cropper/messages/ja.json'
import ko from '@shared/scan-cropper/messages/ko.json'

const PLACEHOLDER = /\{\w+|<\/?\w+>/g

const listPlaceholders = (messages: object, prefix = ''): [key: string, names: string[]][] =>
    Object.entries(messages).flatMap(([key, value]) =>
        typeof value === 'object'
            ? listPlaceholders(value, `${prefix}${key}.`)
            : [[`${prefix}${key}`, (String(value).match(PLACEHOLDER) ?? []).toSorted()]],
    )

const toRecord = (messages: object) => Object.fromEntries(listPlaceholders(messages))

test('세 언어의 자리표시자와 태그가 같다', () => {
    expect(toRecord(ja)).toEqual(toRecord(ko))
    expect(toRecord(en)).toEqual(toRecord(ko))
})
