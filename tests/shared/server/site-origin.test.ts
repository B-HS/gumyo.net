import { describe, expect, test } from 'bun:test'

Object.assign(process.env, {
    NODE_ENV: 'development',
    BLOG_SITE_URL: 'https://blog-test.example.test:8443/path/',
    GUMYO_SITE_URL: 'javascript:alert(1)',
    LUCK_SITE_URL: 'https://luck-test.example.test',
    RESUME_SITE_URL: 'resume-test.example.test',
    TRIP_SITE_URL: 'http://trip-test.example.test:3000',
})

const { findSiteByHost, getSiteOrigin, getTrustedOrigins, isProductionHost } = await import('@shared/server/site-origin')

describe('환경변수로 덮어쓴 주소', () => {
    test('경로와 끝 슬래시를 뗀 출처를 쓴다', () => {
        expect(getSiteOrigin('blog')).toBe('https://blog-test.example.test:8443')
    })

    test('덮어쓰지 않는 사이트는 운영 주소를 쓴다', () => {
        expect(getSiteOrigin('luck')).toBe('https://luck.gumyo.net')
    })

    test('값이 없거나 웹 주소가 아니면 운영 주소를 쓴다', () => {
        expect(getSiteOrigin('calendar')).toBe('https://calendar.gumyo.net')
        expect(getSiteOrigin('gumyo')).toBe('https://gumyo.net')
        expect(getSiteOrigin('resume')).toBe('https://resume.gumyo.net')
    })

    test('trip 은 개발에서만 덮어쓴다', () => {
        expect(getSiteOrigin('trip')).toBe('http://trip-test.example.test:3000')
    })
})

describe('쓰기 요청을 받을 출처', () => {
    test('개발에서는 덮어쓴 주소와 개발 주소를 받는다', () => {
        expect(getTrustedOrigins('trip')).toEqual(['http://trip-test.example.test:3000', 'http://trip.localhost:3000'])
        expect(getTrustedOrigins('iidx-rank')).toEqual(['https://iidx.hyns.dev', 'http://iidx-rank.localhost:3000'])
    })
})

describe('Host', () => {
    test('시험 호스트와 운영 호스트를 모두 찾는다', () => {
        expect(findSiteByHost('blog-test.example.test')).toBe('blog')
        expect(findSiteByHost('blog.gumyo.net')).toBe('blog')
        expect(findSiteByHost('trip-test.example.test:3000')).toBe('trip')
        expect(findSiteByHost('gumyo.localhost:3500')).toBe('gumyo')
        expect(findSiteByHost('constructor')).toBeNull()
    })

    test('시험 호스트와 개발 호스트는 운영 호스트가 아니다', () => {
        expect(isProductionHost('blog', 'BLOG.gumyo.net')).toBe(true)
        expect(isProductionHost('blog', 'blog-test.example.test')).toBe(false)
        expect(isProductionHost('blog', 'blog.localhost')).toBe(false)
    })
})
