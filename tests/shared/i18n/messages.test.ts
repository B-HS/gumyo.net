import { expect, test } from 'bun:test'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import iidxRankEn from '@shared/iidx-rank/messages/en.json'
import iidxRankJa from '@shared/iidx-rank/messages/ja.json'
import iidxRankKo from '@shared/iidx-rank/messages/ko.json'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'
import tripEn from '@shared/trip/messages/en.json'
import tripJa from '@shared/trip/messages/ja.json'
import tripKo from '@shared/trip/messages/ko.json'

const listKeys = (messages: object, prefix = ''): string[] =>
    Object.entries(messages).flatMap(([key, value]) => (typeof value === 'object' ? listKeys(value, `${prefix}${key}.`) : [`${prefix}${key}`]))

test.each([
    ['common', COMMON_MESSAGES],
    ['iidx-rank', { ko: iidxRankKo, ja: iidxRankJa, en: iidxRankEn }],
    ['scan-cropper', SCAN_CROPPER_CATALOGS],
    ['storage', STORAGE_CATALOGS],
    ['trip', { ko: tripKo, ja: tripJa, en: tripEn }],
])('%s 의 세 언어에 같은 키가 있다', (_name, { ko, ja, en }) => {
    expect(listKeys(ja).toSorted()).toEqual(listKeys(ko).toSorted())
    expect(listKeys(en).toSorted()).toEqual(listKeys(ko).toSorted())
})
