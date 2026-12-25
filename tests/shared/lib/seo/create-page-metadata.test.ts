import { afterEach, describe, expect, test } from 'bun:test'
import { createPageMetadata, NO_INDEX_FOLLOW_ROBOTS, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

const IMAGE = { url: '/og/site', width: 1200, height: 630, alt: '설명' }

afterEach(() => {
    delete process.env.BLOG_SITE_URL
    delete process.env.RESUME_SITE_URL
})

describe('여러 언어를 쓰는 사이트', () => {
    const metadata = createPageMetadata('iidx-rank', { locale: 'ja', path: '/board?page=2', title: '掲示板', description: '説明' })

    test('canonical 과 og:url 은 쪽 번호가 있는 현재 언어의 절대 주소다', () => {
        expect(metadata.alternates.canonical).toBe('https://iidx.hyns.dev/ja/board?page=2')
        expect(metadata.openGraph.url).toBe('https://iidx.hyns.dev/ja/board?page=2')
        expect(metadata.alternates.languages?.['x-default']).toBe('https://iidx.hyns.dev/board?page=2')
    })

    test('제목과 설명이 검색 결과와 공유 카드에 모두 들어간다', () => {
        const summaries = [metadata, metadata.openGraph, metadata.twitter].map(({ title, description }) => ({ title, description }))

        expect(summaries).toEqual(Array(3).fill({ title: '掲示板', description: '説明' }))
    })

    test('Open Graph 의 언어를 현재 언어와 나머지로 나눈다', () => {
        expect(metadata.openGraph).toMatchObject({
            type: 'website',
            siteName: 'IIDX Rank',
            locale: 'ja_JP',
            alternateLocale: ['ko_KR', 'en_US'],
        })
    })

    test('언어를 주지 않으면 기본 언어를 쓴다', () => {
        const resume = createPageMetadata('resume', { path: '/', title: { absolute: '이력서' } })

        expect(resume.alternates.canonical).toBe('https://resume.gumyo.net/ko')
        expect(resume.openGraph).toMatchObject({ locale: 'ko_KR', alternateLocale: ['ja_JP', 'en_US'] })
    })

    test('trip 의 canonical 은 끝 슬래시가 없는 절대 주소다', () => {
        expect(createPageMetadata('trip', { path: '/', title: 'Trip', locale: 'en' }).alternates.canonical).toBe('https://trip.gumyo.net/en')
        expect(createPageMetadata('trip', { path: '/explore', title: 'Explore', locale: 'ja' }).alternates).toMatchObject({
            canonical: 'https://trip.gumyo.net/ja/explore',
            languages: { ko: 'https://trip.gumyo.net/explore', en: 'https://trip.gumyo.net/en/explore' },
        })
    })
})

describe('값이 없는 키', () => {
    test('넘기지 않은 설명, 이미지, robots 는 키를 만들지 않는다', () => {
        const metadata = createPageMetadata('trip', { path: '/u/tester', title: '프로필', description: '' })

        expect(metadata).not.toHaveProperty('description')
        expect(metadata).not.toHaveProperty('robots')
        expect(metadata.openGraph).not.toHaveProperty('description')
        expect(metadata.openGraph).not.toHaveProperty('images')
        expect(metadata.twitter).not.toHaveProperty('description')
        expect(metadata.twitter).not.toHaveProperty('images')
    })

    test('언어가 하나인 사이트는 언어별 주소를 만들지 않는다', () => {
        const metadata = createPageMetadata('blog', { path: '/article', title: '글' })

        expect(metadata.alternates).toEqual({ canonical: 'https://blog.gumyo.net/article' })
        expect(metadata.openGraph).not.toHaveProperty('alternateLocale')
        expect(metadata.openGraph.locale).toBe('ko_KR')
    })
})

describe('제목', () => {
    test('absolute 여도 공유 제목은 문자열이다', () => {
        const metadata = createPageMetadata('scan-cropper', { path: '/pwa', title: { absolute: 'Install' } })

        expect(metadata.title).toEqual({ absolute: 'Install' })
        expect(metadata.openGraph.title).toBe('Install')
        expect(metadata.twitter.title).toBe('Install')
    })

    test('문자열 제목은 layout 의 틀을 따르도록 그대로 둔다', () => {
        expect(createPageMetadata('blog', { path: '/log', title: '로그' }).title).toBe('로그')
    })
})

describe('이미지와 카드', () => {
    test('이미지가 있으면 큰 카드, 없으면 작은 카드다', () => {
        const withImage = createPageMetadata('trip', { path: '/s/osaka', title: '오사카', image: IMAGE })

        expect(withImage.twitter).toMatchObject({ card: 'summary_large_image', images: [IMAGE] })
        expect(withImage.openGraph).toMatchObject({ images: [IMAGE] })
        expect(createPageMetadata('trip', { path: '/', title: 'Trip' }).twitter.card).toBe('summary')
    })

    test('카드를 넘기면 이미지가 있어도 그 값을 쓴다', () => {
        const metadata = createPageMetadata('iidx-rank', { path: '/u/tester', title: '테스터', image: IMAGE, twitterCard: 'summary' })

        expect(metadata.twitter.card).toBe('summary')
        expect(metadata.twitter).toHaveProperty('images', [IMAGE])
    })
})

test('article 과 profile 의 칸을 Open Graph 에 넣는다', () => {
    const article = { type: 'article', publishedTime: '2026-12-01T00:00:00.000Z', authors: ['https://blog.gumyo.net'], tags: ['next'] } as const
    const profile = { type: 'profile', firstName: 'First', lastName: 'Last', username: 'tester' } as const

    expect(
        createPageMetadata('blog', {
            path: '/article/1',
            title: '글',
            openGraph: { ...article, authors: [...article.authors], tags: [...article.tags] },
        }).openGraph,
    ).toMatchObject(article)
    expect(createPageMetadata('resume', { path: '/', title: '이력서', openGraph: profile }).openGraph).toMatchObject(profile)
})

test('피드와 원문 주소, 색인 제외 값을 그대로 넘긴다', () => {
    const types = { 'application/rss+xml': '/feed.xml', 'text/markdown': '/article/1.md' }
    const metadata = createPageMetadata('blog', { path: '/article/1', title: '글', types, robots: NO_INDEX_FOLLOW_ROBOTS })

    expect(metadata.alternates).toHaveProperty('types', types)
    expect(metadata).toHaveProperty('robots', { index: false, follow: true })
    expect(NO_INDEX_ROBOTS).toEqual({ index: false, follow: false })
})

test('덮어쓴 사이트 주소로 canonical 과 og:url 을 만든다', () => {
    process.env.BLOG_SITE_URL = 'https://preview.example.test/'
    const metadata = createPageMetadata('blog', { path: '/', title: '홈' })

    expect(metadata.alternates.canonical).toBe('https://preview.example.test')
    expect(metadata.openGraph.url).toBe('https://preview.example.test')
})

test('언어가 여럿이면 언어별 주소도 모두 덮어쓴 사이트 주소로 만든다', () => {
    process.env.RESUME_SITE_URL = 'https://preview.example.test'
    const metadata = createPageMetadata('resume', { path: '/', title: '履歴書', locale: 'ja' })

    expect(metadata.alternates).toEqual({
        canonical: 'https://preview.example.test/jp',
        languages: {
            'ko': 'https://preview.example.test/ko',
            'ja': 'https://preview.example.test/jp',
            'en': 'https://preview.example.test/en',
            'x-default': 'https://preview.example.test/ko',
        },
    })
    expect(metadata.openGraph.url).toBe('https://preview.example.test/jp')
})
