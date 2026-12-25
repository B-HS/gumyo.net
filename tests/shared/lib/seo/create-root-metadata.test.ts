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

    test('설명이 없으면 키를 만들지 않고 언어가 없으면 기본 언어를 쓴다', () => {
        const metadata = createRootMetadata('badge')

        expect(metadata).not.toHaveProperty('description')
        expect(metadata.openGraph).not.toHaveProperty('description')
        expect(metadata.openGraph).toHaveProperty('locale', 'en_US')
        expect(metadata).not.toHaveProperty('alternates')
    })

    test('덮어쓸 값은 최상위 키 단위로 바꾼다', () => {
        expect(createRootMetadata('trender', { overrides: { robots: { index: false } } }).robots).toEqual({ index: false })
    })
})
