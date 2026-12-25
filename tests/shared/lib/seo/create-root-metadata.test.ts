import { describe, expect, test } from 'bun:test'
import { createRootMetadata } from '@shared/lib/seo/create-root-metadata'

describe('createRootMetadata', () => {
    test('사이트 표의 이름과 주소로 채운다', () => {
        expect(createRootMetadata('trip', { locale: 'ja', description: '설명' })).toMatchObject({
            metadataBase: new URL('https://trip.gumyo.net'),
            title: { default: 'Trip', template: '%s | Trip' },
            description: '설명',
            robots: { index: true, follow: true },
            icons: { icon: '/favicon.ico' },
            openGraph: { title: 'Trip', description: '설명', siteName: 'Trip', locale: 'ja_JP' },
        })
    })

    test('첫 화면의 제목을 넘기면 사이트 이름 대신 쓰고 다른 화면의 틀은 그대로다', () => {
        expect(createRootMetadata('trip', { title: '여행 일정' })).toMatchObject({
            title: { default: '여행 일정', template: '%s | Trip' },
            applicationName: 'Trip',
            openGraph: { title: '여행 일정', siteName: 'Trip' },
            twitter: { title: '여행 일정' },
        })
    })

    test('설명이 없으면 키를 만들지 않고 언어가 없으면 기본 언어를 쓴다', () => {
        const metadata = createRootMetadata('badge')

        expect(metadata).not.toHaveProperty('description')
        expect(metadata.openGraph).not.toHaveProperty('description')
        expect(metadata.openGraph).toHaveProperty('locale', 'en_US')
        expect(metadata).not.toHaveProperty('alternates')
    })

    test('이미지가 있으면 공유 이미지와 큰 카드를 쓰고 없으면 키를 만들지 않는다', () => {
        const image = { url: '/og', width: 1200, height: 630, alt: '설명' }
        const metadata = createRootMetadata('calendar', { image })

        expect(metadata.openGraph).toMatchObject({ images: [image] })
        expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', images: [image] })
        expect(createRootMetadata('calendar').openGraph).not.toHaveProperty('images')
        expect(createRootMetadata('calendar').twitter).toEqual({ title: 'BCalendar', card: 'summary' })
    })

    test('검색 결과에 큰 이미지와 길이 제한 없는 미리보기를 허용한다', () => {
        expect(createRootMetadata('blog').robots).toEqual({
            index: true,
            follow: true,
            googleBot: { 'index': true, 'follow': true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
        })
    })

    test('덮어쓸 값은 최상위 키 단위로 바꾼다', () => {
        expect(createRootMetadata('trender', { overrides: { robots: { index: false } } }).robots).toEqual({ index: false })
    })
})
