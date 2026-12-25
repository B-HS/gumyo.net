import { afterAll, describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const originalTmpDir = process.env.TMPDIR
const root = await mkdtemp(path.join(tmpdir(), 'keyboard-artifact-test-'))
process.env.TMPDIR = root

const { GET } = await import('@app/sites/keyboard-studio/api/kicad/artifact/[id]/[name]/route')

const JOB_ID = '3f0c2a54-6c1e-4a7b-9d55-0a1b2c3d4e5f'
const NOT_V4_ID = '3f0c2a54-6c1e-1a7b-9d55-0a1b2c3d4e5f'
const WORK_BASE = path.join(root, 'keyboard-studio-kicad')

await Promise.all(
    [JOB_ID, NOT_V4_ID].map(async (id) => {
        await mkdir(path.join(WORK_BASE, id), { recursive: true })
        await Promise.all(
            ['pcb-front.svg', 'board.glb', 'keyboard.kicad_pcb'].map((name) => writeFile(path.join(WORK_BASE, id, name), `file ${name}`)),
        )
    }),
)

afterAll(async () => {
    if (originalTmpDir === undefined) delete process.env.TMPDIR
    else process.env.TMPDIR = originalTmpDir
    await rm(root, { recursive: true, force: true })
})

const get = (id: string, name: string) => GET(new Request('https://keyboard.test/'), { params: Promise.resolve({ id, name }) })

describe('KiCad 산출물 주소', () => {
    test('SVG 는 스크립트를 막는 CSP 와 함께 저장하지 않게 보낸다', async () => {
        const response = await get(JOB_ID, 'pcb-front.svg')

        expect(await response.text()).toBe('file pcb-front.svg')
        expect(response.headers.get('content-type')).toBe('image/svg+xml')
        expect(response.headers.get('cache-control')).toBe('no-store')
        expect(response.headers.get('content-security-policy')).toBe("default-src 'none'; style-src 'unsafe-inline'; sandbox")
    })

    test('GLB 는 CSP 없이 보낸다', async () => {
        const response = await get(JOB_ID, 'board.glb')

        expect(response.headers.get('content-type')).toBe('model/gltf-binary')
        expect(response.headers.get('content-security-policy')).toBeNull()
    })

    test.each([
        ['목록에 없는 파일', JOB_ID, 'keyboard.kicad_pcb'],
        ['객체의 기본 속성 이름', JOB_ID, 'toString'],
        ['UUID v4 가 아닌 id', NOT_V4_ID, 'pcb-front.svg'],
        ['상위 폴더', '..', 'pcb-front.svg'],
        ['만들지 않은 산출물', JOB_ID, 'pcb-back.svg'],
    ])('%s 은 404 다', async (_name, id, name) => {
        const response = await get(id, name)

        expect(response.status).toBe(404)
        expect(await response.text()).toBe('Artifact not found')
    })
})
