import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { collectAssets } from '@scripts/pwa/collect-assets'

const FILES = {
    'static/chunks/page.js': 'load("static/chunks/editor.js")',
    'static/chunks/editor.js': 'load("static/chunks/diagram.js"), load("static/chunks/math.css")',
    'static/chunks/diagram.js': '/* a very large file */ load("static/chunks/of-diagram.js")',
    'static/chunks/math.css':
        '@font-face{font-family:M;src:url(../media/m.woff2)format("woff2"),url(../media/m.woff)format("woff"),url(../media/m.ttf)format("truetype")}',
    'static/media/m.woff2': '',
} as const

const place = { nextDir: '' }

beforeEach(async () => {
    place.nextDir = await mkdtemp(join(tmpdir(), 'collect-assets-'))
    await Promise.all(Object.entries(FILES).map(([path, content]) => Bun.write(join(place.nextDir, path), content)))
})

afterEach(() => rm(place.nextDir, { recursive: true }))

test('너무 큰 파일과 그 파일만 쓰는 것을 빼고, 글꼴은 새 형식만 남긴다', async () => {
    const files = await collectAssets({ ...place, sources: ['"static/chunks/page.js"'], text: 'a', leftOutMarks: ['a very large file'] })
    expect(files).toEqual(['static/chunks/editor.js', 'static/chunks/math.css', 'static/chunks/page.js', 'static/media/m.woff2'])
})

test('목록에 있는 파일이 빌드 결과에 없으면 멈춘다', async () => {
    expect(collectAssets({ ...place, sources: ['"static/chunks/page.js"'], text: 'a' })).rejects.toThrow('of-diagram.js')
})
