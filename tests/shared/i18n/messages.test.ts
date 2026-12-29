import { expect, test } from 'bun:test'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import iidxRankEn from '@shared/iidx-rank/messages/en.json'
import iidxRankJa from '@shared/iidx-rank/messages/ja.json'
import iidxRankKo from '@shared/iidx-rank/messages/ko.json'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'
import { MEMO_CATALOGS } from '@shared/memo/i18n/catalogs'
import mailEn from '@shared/mail/messages/en.json'
import mailKo from '@shared/mail/messages/ko.json'
import memoKo from '@shared/memo/messages/ko.json'
import portfolioJa from '@shared/portfolio/messages/ja.json'
import portfolioKo from '@shared/portfolio/messages/ko.json'
import rbmsEn from '@shared/rbms/messages/en.json'
import rbmsJa from '@shared/rbms/messages/ja.json'
import rbmsKo from '@shared/rbms/messages/ko.json'
import scanCropperKo from '@shared/scan-cropper/messages/ko.json'
import storageKo from '@shared/storage/messages/ko.json'
import tripEn from '@shared/trip/messages/en.json'
import tripJa from '@shared/trip/messages/ja.json'
import tripKo from '@shared/trip/messages/ko.json'

const HANGUL = /[가-힣]/

const CATALOGS = [
    ['common', COMMON_MESSAGES],
    ['iidx-rank', { ko: iidxRankKo, ja: iidxRankJa, en: iidxRankEn }],
    ['mail', { ko: mailKo, en: mailEn }],
    ['memo', MEMO_CATALOGS],
    ['portfolio', { ko: portfolioKo, ja: portfolioJa }],
    ['rbms', { ko: rbmsKo, ja: rbmsJa, en: rbmsEn }],
    ['scan-cropper', SCAN_CROPPER_CATALOGS],
    ['storage', STORAGE_CATALOGS],
    ['trip', { ko: tripKo, ja: tripJa, en: tripEn }],
] as const

const listMessages = (messages: object, prefix = ''): [key: string, text: unknown][] =>
    Object.entries(messages).flatMap(([key, value]) =>
        typeof value === 'object' ? listMessages(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]],
    )

const listKeys = (messages: object) =>
    listMessages(messages)
        .map(([key]) => key)
        .toSorted()

test.each(CATALOGS)('%s 의 모든 언어에 같은 키가 있다', (_name, { ko, ...translations }) => {
    Object.values(translations).forEach((messages) => expect(listKeys(messages)).toEqual(listKeys(ko)))
})

test.each(CATALOGS)('%s 에 빈 문구가 없고 영어와 일본어에 한글이 섞이지 않는다', (_name, { ko, ...translations }) => {
    const isBroken = ([, text]: [string, unknown]) => typeof text !== 'string' || text.trim() === ''
    const isMixed = ([, text]: [string, unknown]) => HANGUL.test(String(text))

    expect([ko, ...Object.values(translations)].flatMap((messages) => listMessages(messages).filter(isBroken))).toEqual([])
    expect(Object.values(translations).flatMap((messages) => listMessages(messages).filter(isMixed))).toEqual([])
})

const SITE_MESSAGES = [iidxRankKo, mailKo, memoKo, portfolioKo, rbmsKo, scanCropperKo, storageKo, tripKo]

const listGroups = (messages: object) =>
    listMessages(messages).flatMap(([key]) => {
        const names = key.split('.')
        return names.slice(1).map((_name, index) => names.slice(0, index + 1).join('.'))
    })

test('공통 문구가 들어갈 ui 이름을 사이트 문구가 쓰지 않는다', () => {
    expect(SITE_MESSAGES.filter((messages) => 'ui' in messages)).toEqual([])
})

test('한 사이트의 문구 이름을 다른 사이트가 묶음 이름으로 쓰지 않는다', () => {
    const groups = new Set(SITE_MESSAGES.flatMap(listGroups))

    expect(SITE_MESSAGES.flatMap(listKeys).filter((key) => groups.has(key))).toEqual([])
})
