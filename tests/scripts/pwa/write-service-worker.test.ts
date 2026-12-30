import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { writeServiceWorker } from '@scripts/pwa/write-service-worker'

let publicDir = ''

const readWorker = () => Bun.file(join(publicDir, 'sw.js')).text()

beforeEach(async () => {
    publicDir = await mkdtemp(join(tmpdir(), 'service-worker-'))
})

afterEach(() => rm(publicDir, { recursive: true }))

test('재료가 같으면 버전도 같고, 하나라도 바뀌면 달라진다', async () => {
    const write = (...ingredients: string[]) => writeServiceWorker({ publicDir, template: 'const a = "__VERSION__"', ingredients })
    const version = await write('a.js', 'b.js')

    expect(version).toMatch(/^[\da-f]{16}$/)
    expect(await readWorker()).toBe(`const a = "${version}"`)
    expect(await write('a.js', 'b.js')).toBe(version)
    expect(await write('a.js', 'c.js')).not.toBe(version)
    expect(await Bun.file(join(publicDir, 'sw-assets.json')).exists()).toBe(false)
})

test('미리 받을 파일을 주면 같은 버전으로 목록을 쓴다', async () => {
    const version = await writeServiceWorker({ publicDir, template: '__VERSION__', ingredients: ['a'], assets: ['/a.js'] })

    expect(await Bun.file(join(publicDir, 'sw-assets.json')).json()).toEqual({ version, assets: ['/a.js'] })
})
