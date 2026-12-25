import { afterEach, expect, test } from 'bun:test'
import { createSitemapEntries } from '@shared/lib/seo/create-sitemap-entries'

afterEach(() => {
    delete process.env.RESUME_SITE_URL
    delete process.env.STORAGE_SITE_URL
})

test('언어마다 항목을 만들고 모두 같은 언어별 주소를 단다', () => {
    const languages = {
        'ko': 'https://trip.gumyo.net/explore',
        'ja': 'https://trip.gumyo.net/ja/explore',
        'en': 'https://trip.gumyo.net/en/explore',
        'x-default': 'https://trip.gumyo.net/explore',
    }
    const options = { lastModified: '2026-12-01T00:00:00.000Z', changeFrequency: 'daily', priority: 0.8 } as const

    expect(createSitemapEntries('trip', '/explore', options)).toEqual([
        { url: 'https://trip.gumyo.net/explore', ...options, alternates: { languages } },
        { url: 'https://trip.gumyo.net/ja/explore', ...options, alternates: { languages } },
        { url: 'https://trip.gumyo.net/en/explore', ...options, alternates: { languages } },
    ])
})

test('resume 의 주소는 /ko, /jp, /en 이다', () => {
    expect(createSitemapEntries('resume', '/').map(({ url }) => url)).toEqual([
        'https://resume.gumyo.net/ko',
        'https://resume.gumyo.net/jp',
        'https://resume.gumyo.net/en',
    ])
})

test('언어가 하나면 항목도 하나고 언어별 주소가 없다', () => {
    expect(createSitemapEntries('blog', '/article?categoryId=3')).toEqual([{ url: 'https://blog.gumyo.net/article?categoryId=3' }])
})

test('덮어쓴 사이트 주소를 쓴다', () => {
    process.env.STORAGE_SITE_URL = 'https://preview.example.test'

    expect(createSitemapEntries('storage', '/', { priority: 1 })).toEqual([{ url: 'https://preview.example.test', priority: 1 }])
})

test('언어가 여럿이면 언어별 주소도 모두 덮어쓴 사이트 주소를 쓴다', () => {
    process.env.RESUME_SITE_URL = 'https://preview.example.test'
    const languages = {
        'ko': 'https://preview.example.test/ko',
        'ja': 'https://preview.example.test/jp',
        'en': 'https://preview.example.test/en',
        'x-default': 'https://preview.example.test/ko',
    }

    expect(createSitemapEntries('resume', '/')).toEqual([
        { url: 'https://preview.example.test/ko', alternates: { languages } },
        { url: 'https://preview.example.test/jp', alternates: { languages } },
        { url: 'https://preview.example.test/en', alternates: { languages } },
    ])
})
