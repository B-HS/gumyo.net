import { expect, test } from 'bun:test'
import { createTranslator } from 'next-intl'
import { getRetryWait } from '@shared/api/retry-wait'
import mailEn from '@shared/mail/messages/en.json'
import mailKo from '@shared/mail/messages/ko.json'
import rbmsEn from '@shared/rbms/messages/en.json'
import rbmsJa from '@shared/rbms/messages/ja.json'
import rbmsKo from '@shared/rbms/messages/ko.json'
import storageEn from '@shared/storage/messages/en.json'
import storageJa from '@shared/storage/messages/ja.json'
import storageKo from '@shared/storage/messages/ko.json'

const WAITS = [undefined, 1, 30, 300, 10_800].map((retryAfterSeconds) => getRetryWait({ retryAfterSeconds }))
const PATTERN = {
    ko: [/잠시 (?:뒤|후) /, /1초 (?:뒤|후) /, /30초 (?:뒤|후) /, /5분 (?:뒤|후) /, /3시간 (?:뒤|후) /],
    ja: [/。しばらくしてから/, /。1秒後に/, /。30秒後に/, /。5分後に/, /。3時間後に/],
    en: [/again (?:in a moment|shortly|later)/, /in 1 second(?!s)/, /in 30 seconds/, /in 5 minutes/, /in 3 hours/],
} as const

const pickRefusals = ({ RATE_LIMITED, SERVICE_UNAVAILABLE }: { RATE_LIMITED: string; SERVICE_UNAVAILABLE: string }) => ({
    limited: RATE_LIMITED,
    unavailable: SERVICE_UNAVAILABLE,
})
const pickStorage = ({ errorRateLimited, errorServiceUnavailable }: typeof storageKo) => ({
    limited: errorRateLimited,
    unavailable: errorServiceUnavailable,
})

test.each([
    ['mail', 'ko', pickRefusals(mailKo.requestErrors)],
    ['mail', 'en', pickRefusals(mailEn.requestErrors)],
    ['rbms', 'ko', pickRefusals(rbmsKo.server.error)],
    ['rbms', 'ja', pickRefusals(rbmsJa.server.error)],
    ['rbms', 'en', pickRefusals(rbmsEn.server.error)],
    ['storage', 'ko', pickStorage(storageKo)],
    ['storage', 'ja', pickStorage(storageJa)],
    ['storage', 'en', pickStorage(storageEn)],
] as const)('%s 의 %s 문구가 기다릴 시간을 그 언어로 적는다', (_site, locale, messages) => {
    const t = createTranslator({
        locale,
        messages,
        onError: (error) => {
            throw error
        },
    })

    WAITS.forEach((wait, index) => {
        expect(t('limited', wait)).toMatch(PATTERN[locale][index] ?? '')
        expect(t('unavailable', wait)).toMatch(PATTERN[locale][index] ?? '')
    })
})
