import { describe, expect, mock, test } from 'bun:test'

const headers = mock(async () => new Headers())

mock.module('next/headers', () => ({ headers }))
mock.module('next-intl/server', () => ({ getRequestConfig: (createConfig: unknown) => createConfig }))

const { default: getConfig } = await import('@app/i18n/request')

const read = (requestHeaders: Record<string, string>, locale?: 'ko' | 'ja' | 'en') => {
    headers.mockResolvedValue(new Headers(requestHeaders))
    return getConfig({ locale, requestLocale: Promise.resolve(undefined) })
}

describe('번역 요청 설정', () => {
    test('사이트마다 자기 문구와 시간대만 받는다', async () => {
        const iidxRank = await read({ 'x-site': 'iidx-rank', 'x-locale': 'ja' })
        const trip = await read({ 'x-site': 'trip', 'x-locale': 'ja' })

        expect([iidxRank.locale, iidxRank.timeZone]).toEqual(['ja', 'Asia/Tokyo'])
        expect([trip.locale, trip.timeZone]).toEqual(['ja', 'UTC'])
        expect(iidxRank.messages).toHaveProperty('errors.notFoundTitle', 'ページが見つかりません')
        expect(iidxRank.messages).not.toHaveProperty('metadata')
        expect(trip.messages).toHaveProperty('metadata.notFound.title', 'お探しのページが見つかりません')
        expect(trip.messages).not.toHaveProperty('errors')
        expect(trip.messages).toHaveProperty('ui.goHome', 'ホームへ')
    })

    test('직접 넘긴 언어가 먼저고 모르는 언어는 기본 언어다', async () => {
        expect((await read({ 'x-site': 'trip', 'x-locale': 'ja' }, 'en')).locale).toBe('en')
        expect((await read({ 'x-site': 'trip', 'x-locale': 'fr' })).locale).toBe('ko')
        expect((await read({ 'x-site': 'trip' })).locale).toBe('ko')
    })

    test('mail 은 한국어와 영어만 있어 일본어를 청하면 한국어다', async () => {
        const english = await read({ 'x-site': 'mail', 'x-locale': 'en' })

        expect([english.locale, english.timeZone]).toEqual(['en', 'Asia/Seoul'])
        expect(english.messages).toHaveProperty('auth.logout', 'Logout')
        expect((await read({ 'x-site': 'mail', 'x-locale': 'ja' })).locale).toBe('ko')
    })

    test('portfolio 는 한국어와 일본어만 있어 영어를 청하면 한국어다', async () => {
        const japanese = await read({ 'x-site': 'portfolio', 'x-locale': 'ja' })

        expect([japanese.locale, japanese.timeZone]).toEqual(['ja', 'Asia/Seoul'])
        expect(japanese.messages).toHaveProperty('projectStatus.active', '稼働中')
        expect((await read({ 'x-site': 'portfolio', 'x-locale': 'en' })).locale).toBe('ko')
    })

    test('rbms 는 세 언어가 있고 서울 시간을 쓴다', async () => {
        const [korean, japanese, english] = await Promise.all(
            (['ko', 'ja', 'en'] as const).map((locale) => read({ 'x-site': 'rbms', 'x-locale': locale })),
        )

        expect([korean?.locale, japanese?.locale, english?.locale]).toEqual(['ko', 'ja', 'en'])
        expect(english?.timeZone).toBe('Asia/Seoul')
        expect(japanese?.messages).toHaveProperty('common.nav.search', '譜面検索')
        expect(english?.messages).toHaveProperty('server.error.IR_TABLE_NOT_FOUND', 'The difficulty table could not be found.')
    })

    test.each([undefined, 'blog', 'toString'])('문구가 없는 사이트 %p 는 다른 문구로 대신하지 않는다', (site) => {
        expect(async () => read(site === undefined ? {} : { 'x-site': site })).toThrow('번역 문구가 없는 사이트다')
    })
})
