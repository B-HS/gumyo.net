import { describe, expect, test } from 'bun:test'
import { getSiteConfig, getSiteRoot, isSiteId, SITE_IDS, SITES, toPublicPathname } from '@shared/constants/site'
import { createLocaleRouting, routing } from '@shared/i18n/routing'

const SITE_COUNT = 12

describe('사이트 표', () => {
    test('사이트가 모두 있다', () => {
        expect(SITE_IDS).toHaveLength(SITE_COUNT)
    })

    test.each(['name', 'origin', 'envPrefix'] as const)('%s 가 겹치지 않는다', (key) => {
        expect(new Set(SITE_IDS.map((site) => SITES[site][key])).size).toBe(SITE_COUNT)
    })

    test('운영 주소는 끝 슬래시가 없는 https 주소다', () => {
        SITE_IDS.forEach((site) => {
            expect(new URL(SITES[site].origin).origin).toBe(SITES[site].origin)
            expect(SITES[site].origin).toStartWith('https://')
        })
    })

    test('표에 있는 이름만 사이트로 본다', () => {
        expect(isSiteId('trip')).toBe(true)
        expect(isSiteId('trips')).toBe(false)
        expect(isSiteId('toString')).toBe(false)
        expect(isSiteId(undefined)).toBe(false)
    })

    test('내부 경로를 붙이고 떼면 공개 주소로 돌아온다', () => {
        SITE_IDS.forEach((site) => {
            expect(toPublicPathname(`${getSiteRoot(site)}/a/b`)).toBe('/a/b')
            expect(toPublicPathname(getSiteRoot(site))).toBe('/')
        })
    })

    test('언어 구간은 그 언어의 공개 접두사로 바뀐다', () => {
        SITE_IDS.forEach((site) => {
            Object.entries(getSiteConfig(site).localePathPrefix).forEach(([locale, prefix]) => {
                const root = `${getSiteRoot(site)}${prefix || `/${locale}`}`

                expect(toPublicPathname(root)).toBe(prefix || '/')
                expect(toPublicPathname(`${root}/a`)).toBe(`${prefix}/a`)
            })
        })
    })

    test('언어 접두사는 겹치지 않고 기본 언어가 들어 있다', () => {
        SITE_IDS.forEach((site) => {
            const { defaultLocale, localePathPrefix } = getSiteConfig(site)
            const prefixes = Object.values(localePathPrefix)

            expect(new Set(prefixes).size).toBe(prefixes.length)
            expect(prefixes.length === 0 || localePathPrefix[defaultLocale] !== undefined).toBe(true)
        })
    })

    test('함께 쓰는 언어 경로 설정이 두 사이트의 기본 언어와 같다', () => {
        expect(routing.defaultLocale).toBe(SITES['iidx-rank'].defaultLocale)
        expect(routing.defaultLocale).toBe(SITES.trip.defaultLocale)
        expect(createLocaleRouting({ defaultLocale: 'en' }).defaultLocale).toBe('en')
    })
})
