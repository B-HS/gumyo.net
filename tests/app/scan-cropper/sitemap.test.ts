import { expect, test } from 'bun:test'
import sitemap from '@app/sites/scan-cropper/sitemap'

const ORIGIN = 'https://photo.hyns.dev'

test('두 화면의 세 언어 주소와 대체 주소가 있다', () => {
    const entries = sitemap()

    expect(entries.map(({ url }) => url)).toEqual([`${ORIGIN}/ko`, `${ORIGIN}/ja`, ORIGIN, `${ORIGIN}/ko/pwa`, `${ORIGIN}/ja/pwa`, `${ORIGIN}/pwa`])
    expect(entries.every(({ lastModified }) => lastModified === '2026-12-01')).toBe(true)
    expect(entries[3]?.alternates?.languages).toEqual({
        'ko': `${ORIGIN}/ko/pwa`,
        'ja': `${ORIGIN}/ja/pwa`,
        'en': `${ORIGIN}/pwa`,
        'x-default': `${ORIGIN}/pwa`,
    })
})
