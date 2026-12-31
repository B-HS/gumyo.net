import { describe, expect, test } from 'bun:test'
import type { SiteId } from '@shared/constants/site'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

Object.assign(process.env, {
    NODE_ENV: 'production',
    NEXT_PUBLIC_HUB_API_URL: 'https://hub.example.test',
    NEXT_PUBLIC_HUB_UPLOAD_URL: 'https://upload.example.test/files',
})

const { NextRequest } = await import('next/server')
const { SITE_PROXY_CONFIG } = await import('@shared/proxy/site-proxy-config')

const FIXED_POLICY = "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'"

const readPolicy = (site: SiteId) =>
    SITE_PROXY_CONFIG[site].getResponseHeaders?.({ pathname: '/', isProductionHost: true, nonce: 'abc' })['Content-Security-Policy']

describe('운영의 CSP', () => {
    test('luck 은 인라인만 더 허용한다', () => {
        expect(readPolicy('luck')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'`,
        )
    })

    test('mail 은 메일 본문의 그림과 hub 를 허용하고 http 그림을 https 로 바꾸지 않는다', () => {
        expect(readPolicy('mail')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https:; font-src 'self' data: https:; img-src 'self' data: blob: https: http:; media-src 'self' data: blob: https: http:; connect-src 'self' https://hub.example.test; worker-src 'self' blob:; frame-src 'self'`,
        )
    })

    test('memo 는 nonce 가 있는 스크립트만 실행하고 hub 와 첨부와 아바타와 지도와 장소 찾기와 이 컴퓨터의 AI 와 환율과 넣은 화면의 주소를 허용한다', () => {
        expect(readPolicy('memo')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'nonce-abc' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://hub.example.test https://*.r2.cloudflarestorage.com https://avatars.githubusercontent.com https://lh3.googleusercontent.com https://tile.openstreetmap.org; media-src 'self' blob: https://hub.example.test https://*.r2.cloudflarestorage.com; connect-src 'self' https://hub.example.test https://upload.example.test https://*.r2.cloudflarestorage.com https://api.frankfurter.dev http://localhost:* http://127.0.0.1:* https://nominatim.openstreetmap.org; font-src 'self'; frame-src 'self' blob: https://hub.example.test https://*.r2.cloudflarestorage.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com https://www.figma.com https://open.spotify.com https://codepen.io; worker-src 'self'; manifest-src 'self'`,
        )
    })

    test('memo 는 이름으로 장소를 찾는 곳을 바꾸거나 끄면 그대로 따른다', () => {
        process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL = 'https://places.example.test/search'
        expect(readPolicy('memo')).toContain("http://127.0.0.1:* https://places.example.test; font-src 'self'")
        process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL = 'off'
        expect(readPolicy('memo')).toContain("http://127.0.0.1:*; font-src 'self'")
        delete process.env.NEXT_PUBLIC_MEMO_PLACE_SEARCH_URL
    })

    test('scan-cropper 는 사진 해석에 필요한 eval 과 blob 을 허용한다', () => {
        expect(readPolicy('scan-cropper')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self' data:; media-src 'self' blob:; worker-src 'self' blob:; child-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests`,
        )
    })

    test('storage 는 hub 와 파일과 아바타의 주소를 허용한다', () => {
        expect(readPolicy('storage')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://hub.example.test https://files.gumyo.net https://blogimg.gumyo.net https://*.r2.cloudflarestorage.com https://avatars.githubusercontent.com https://lh3.googleusercontent.com; connect-src 'self' https://hub.example.test https://upload.example.test https://files.gumyo.net https://blogimg.gumyo.net https://*.r2.cloudflarestorage.com; font-src 'self'; frame-src 'self' https://hub.example.test https://*.r2.cloudflarestorage.com`,
        )
    })

    test('trender 는 nonce 가 있는 스크립트만 실행하고 외부 그림과 hub 연결을 허용한다', () => {
        expect(readPolicy('trender')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'nonce-abc'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self' https://hub.example.test; font-src 'self'; upgrade-insecure-requests`,
        )
    })

    test('gumyo 는 nonce 가 있는 스크립트만 실행하고 hub 와 파일의 주소를 허용한다', () => {
        expect(readPolicy('gumyo')).toBe(
            `${FIXED_POLICY}; script-src 'self' 'nonce-abc' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://hub.example.test https://files.gumyo.net https://blogimg.gumyo.net https://*.r2.cloudflarestorage.com https://avatars.githubusercontent.com https://lh3.googleusercontent.com; connect-src 'self' https://hub.example.test; font-src 'self'; frame-src 'self' https://hub.example.test https://*.r2.cloudflarestorage.com`,
        )
    })
})

test('운영에서 storage 의 언어 쿠키는 HTTPS 로만 보낸다', () => {
    const step = SITE_PROXY_CONFIG.storage.resolveLocale?.(new NextRequest('https://storage.gumyo.net/'))

    expect(step).toMatchObject({ responseHeaders: [['set-cookie', expect.stringContaining('; Secure')]] })
})
