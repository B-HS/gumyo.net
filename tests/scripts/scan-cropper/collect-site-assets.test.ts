import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { collectSiteAssets } from '@scripts/scan-cropper/collect-site-assets'

const ROUTE_DIR = 'server/app/sites/scan-cropper'
const FILES = {
    [`${ROUTE_DIR}/en.html`]:
        '<link rel="stylesheet" href="/_next/static/chunks/page.css?dpl=abc"><script src="/_next/static/chunks/page.js?dpl=abc"></script>',
    [`${ROUTE_DIR}/ko/pwa.html`]: '<script src="/_next/static/chunks/guide.js"></script>',
    'server/app/sites/trip/index.html': '<script src="/_next/static/chunks/trip.js"></script>',
    'static/chunks/page.js': 'load(["static/chunks/heic.js"])',
    'static/chunks/heic.js': 'load("static/chunks/codec.js")',
    'static/chunks/codec.js': 'load("static/chunks/page.js")',
    'static/chunks/guide.js': '',
    'static/chunks/trip.js': '',
    'static/chunks/page.css': [
        '@font-face{font-family:A;src:url(../media/latin.woff2) format("woff2");unicode-range:U+0-FF}',
        '@font-face{font-family:A;src:url("../media/hangul.woff2");unicode-range:U+1100-11FF, U+AC??}',
        '@font-face{font-family:A;src:url(../media/greek.woff2);unicode-range:U+370-3FF}',
        '@font-face{font-family:B;src:url(../media/mono.woff2)}',
        '.a{background:url(data:image/png;base64,AAAA)}',
    ].join(''),
    'static/media/latin.woff2': '',
    'static/media/hangul.woff2': '',
    'static/media/greek.woff2': '',
    'static/media/mono.woff2': '',
}

let nextDir = ''

const collect = (routeDir = ROUTE_DIR) => collectSiteAssets({ nextDir, routeDir, text: 'Scan 가' })

beforeEach(async () => {
    nextDir = await mkdtemp(join(tmpdir(), 'scan-cropper-assets-'))
    await Promise.all(Object.entries(FILES).map(([path, content]) => Bun.write(join(nextDir, path), content)))
})

afterEach(() => rm(nextDir, { recursive: true }))

test('화면에서 시작해 코드와 CSS 안의 경로를 끝까지 따라가고 쓰는 글꼴만 남긴다', async () => {
    expect(await collect()).toEqual({
        pageCount: 2,
        files: [
            'static/chunks/codec.js',
            'static/chunks/guide.js',
            'static/chunks/heic.js',
            'static/chunks/page.css',
            'static/chunks/page.js',
            'static/media/hangul.woff2',
            'static/media/latin.woff2',
            'static/media/mono.woff2',
        ],
    })
})

test('가리키는 파일이 빌드 결과에 없으면 실패한다', async () => {
    await rm(join(nextDir, 'static/chunks/codec.js'))

    await expect(collect()).rejects.toThrow('static/chunks/codec.js')
})

test('미리 만든 화면이 없으면 실패한다', async () => {
    await Bun.write(join(nextDir, 'server/app/sites/empty/robots.txt.body'), '')

    await expect(collect('server/app/sites/empty')).rejects.toThrow('미리 만든 화면이 없다')
})
