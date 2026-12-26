import { expect, test } from 'bun:test'
import { AUTH_ERROR_KEYS } from '@entities/auth/auth-error'
import en from '@shared/iidx-rank/messages/en.json'
import ja from '@shared/iidx-rank/messages/ja.json'
import ko from '@shared/iidx-rank/messages/ko.json'

const PRIVACY_MESSAGE_COUNT = 122
const ENVIRONMENT_NAME = /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/

const RAW_VARIABLES = [
    ['navigation.themeAction', ['{current}', '{next}']],
    ['navigation.languageCurrent', ['{current}']],
    ['navigation.accountMenu', ['{name}']],
    ['board.paginationPage', ['{page}']],
    ['board.commentTooLong', ['{max}']],
    ['board.titleTooLong', ['{max}']],
    ['board.editorImageAltHint', ['{max}']],
    ['board.unblockName', ['{name}']],
    ['checker.conditionRemove', ['{name}']],
] as const

const listMessages = (messages: object, prefix = ''): [key: string, text: string][] =>
    Object.entries(messages).flatMap(([key, value]) =>
        typeof value === 'object' ? listMessages(value, `${prefix}${key}.`) : [[`${prefix}${key}`, String(value)]],
    )

const CATALOGS = [
    ['ko', new Map(listMessages(ko))],
    ['ja', new Map(listMessages(ja))],
    ['en', new Map(listMessages(en))],
] as const

test.each(CATALOGS)('%s 에 인증 오류의 문구가 모두 있다', (_locale, messages) => {
    expect(AUTH_ERROR_KEYS.filter((key) => !messages.has(key))).toEqual([])
})

test.each(CATALOGS)('%s 문구에 환경변수 이름이 없다', (_locale, messages) => {
    expect([...messages].filter(([, text]) => ENVIRONMENT_NAME.test(text))).toEqual([])
})

test.each(CATALOGS)('%s 의 개인정보처리방침 문구 수가 그대로다', (_locale, messages) => {
    expect([...messages.keys()].filter((key) => key.startsWith('privacy.'))).toHaveLength(PRIVACY_MESSAGE_COUNT)
})

test.each(CATALOGS)('%s 에서 공통 조각이 바꾸는 변수가 문구에 남아 있다', (_locale, messages) => {
    const isBroken = ([key, variables]: (typeof RAW_VARIABLES)[number]) => variables.some((variable) => !messages.get(key)?.includes(variable))

    expect(RAW_VARIABLES.filter(isBroken)).toEqual([])
})

test('로그인과 계정의 문구가 세 언어에 같은 열쇠로 있다', () => {
    const [expected, ...others] = CATALOGS.map(([, messages]) => [...messages.keys()].filter((key) => /^(?:auth|account)\./.test(key)).toSorted())

    expect(expected).toContain('account.linkSection')
    others.forEach((keys) => expect(keys).toEqual(expected ?? []))
})
