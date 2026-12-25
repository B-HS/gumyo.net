import { afterAll, afterEach, describe, expect, spyOn, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, realpath, rm, symlink, utimes } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createFakeKicadCli } from '@tests/support/keyboard-studio/fake-kicad-cli'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const originalEnv = { TMPDIR: process.env.TMPDIR, KEYBOARD_KICAD_CLI: process.env.KEYBOARD_KICAD_CLI }
const root = await realpath(await mkdtemp(path.join(tmpdir(), 'keyboard-kicad-test-')))
const configured = await createFakeKicadCli(path.join(root, 'configured'))
process.env.TMPDIR = root
process.env.KEYBOARD_KICAD_CLI = configured.cli

const { createRenderJob, getArtifactPath, resolveKicadCli } = await import('@shared/keyboard-studio/server/kicad')

const WORK_BASE = path.join(root, 'keyboard-studio-kicad')
const HOUR_MS = 60 * 60 * 1000
const SOURCES = { pcb: '(kicad_pcb)', sch: '(kicad_sch)', pro: '{}' }

const errorLog = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => {
    errorLog.mockClear()
})

afterAll(async () => {
    errorLog.mockRestore()
    Object.entries(originalEnv).forEach(([name, value]) => {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
    })
    await rm(root, { recursive: true, force: true })
})

describe('resolveKicadCli', () => {
    test('KEYBOARD_KICAD_CLI 로 정한 파일을 먼저 쓴다', async () => {
        expect(await resolveKicadCli()).toBe(configured.cli)
    })
})

describe('createRenderJob', () => {
    test('네 산출물을 만들고 작업 폴더에 남긴다', async () => {
        const { id, artifacts } = await createRenderJob({ ...SOURCES, cli: configured.cli })

        expect(artifacts).toEqual([
            { name: 'pcb-front.svg', ok: true },
            { name: 'pcb-back.svg', ok: true },
            { name: 'schematic.svg', ok: true },
            { name: 'board.glb', ok: true },
        ])
        expect(getArtifactPath(id, 'schematic.svg')).toBe(path.join(WORK_BASE, id, 'schematic.svg'))
        expect(artifacts.every(({ name }) => existsSync(getArtifactPath(id, name)))).toBe(true)
    })

    test('실패한 산출물에는 정해 둔 문장만 싣고 원래 오류는 로그에 남긴다', async () => {
        const { cli } = await createFakeKicadCli(path.join(root, 'partial'), { 'pcb-front.svg': 'fail', 'sch': 'empty' })
        const { artifacts } = await createRenderJob({ ...SOURCES, cli })

        expect(artifacts).toEqual([
            { name: 'pcb-front.svg', ok: false, error: 'KiCad could not export this file.' },
            { name: 'pcb-back.svg', ok: true },
            { name: 'schematic.svg', ok: false, error: 'KiCad finished without creating a file.' },
            { name: 'board.glb', ok: true },
        ])
        expect(JSON.stringify(artifacts)).not.toContain(root)
        expect(errorLog.mock.calls.flat().join(' ')).toContain('cannot open')
    })

    test('제한 시간을 넘긴 내보내기를 멈추고 나머지를 계속한다', async () => {
        const { cli } = await createFakeKicadCli(path.join(root, 'hang'), { 'pcb-front.svg': 'hang' })
        const { artifacts } = await createRenderJob({ ...SOURCES, cli, timeoutMs: 1_500 })

        expect(artifacts[0]).toEqual({ name: 'pcb-front.svg', ok: false, error: 'KiCad took too long and was stopped.' })
        expect(artifacts[1]?.ok).toBe(true)
    })

    test('회로도를 보내지 않으면 회로도만 실패다', async () => {
        const { artifacts } = await createRenderJob({ pcb: SOURCES.pcb, cli: configured.cli })

        expect(artifacts.filter(({ ok }) => !ok)).toEqual([{ name: 'schematic.svg', ok: false, error: 'No schematic was sent.' }])
    })

    test('이미 돌고 있으면 429 로 거절하고 끝나면 다시 받는다', async () => {
        const first = createRenderJob({ ...SOURCES, cli: configured.cli })

        await expect(createRenderJob({ ...SOURCES, cli: configured.cli })).rejects.toMatchObject({
            code: 'RATE_LIMITED',
            status: 429,
            message: 'Another render is running. Try again in a moment.',
        })
        await first
        expect((await createRenderJob({ ...SOURCES, cli: configured.cli })).artifacts).toHaveLength(4)
    })

    test('한 시간이 지난 작업 폴더만 지운다', async () => {
        const [stale, recent] = ['stale', 'recent'].map((name) => path.join(WORK_BASE, name))
        await Promise.all([stale, recent].map((directory) => mkdir(directory, { recursive: true })))
        const setAge = (directory: string, ageMs: number) => utimes(directory, new Date(), new Date(Date.now() - ageMs))
        await setAge(stale, HOUR_MS + 60_000)
        await setAge(recent, HOUR_MS - 60_000)

        await createRenderJob({ ...SOURCES, cli: configured.cli })

        expect(existsSync(stale)).toBe(false)
        expect(existsSync(recent)).toBe(true)
    })

    test.each([
        ['macOS', 'MacOS', 'SharedSupport/3dmodels'],
        ['Linux', 'bin', 'share/kicad/3dmodels'],
    ])('%s 의 모델 폴더를 실제 설치 경로에서 찾아 세 버전의 변수로 넘긴다', async (platform, binDir, modelDir) => {
        const installDir = path.join(root, platform)
        const { cli, readCalls } = await createFakeKicadCli(path.join(installDir, binDir))
        const link = path.join(root, `${platform}-kicad-cli`)
        await mkdir(path.join(installDir, modelDir), { recursive: true })
        await symlink(cli, link)

        await createRenderJob({ ...SOURCES, cli: link, includeSwitchModels: true })

        const boardCall = (await readCalls()).find((call) => call.startsWith('pcb export glb'))
        expect(boardCall).toContain('--subst-models')
        ;[8, 9, 10].forEach((version) => expect(boardCall).toContain(`-D KICAD${version}_3DMODEL_DIR=${path.join(installDir, modelDir)} `))
    })

    test('모델을 넣지 않으면 모델 인자를 넘기지 않는다', async () => {
        const { cli, readCalls } = await createFakeKicadCli(path.join(root, 'plain'))
        await createRenderJob({ ...SOURCES, cli })

        expect((await readCalls()).join(' ')).not.toMatch(/--subst-models|3DMODEL_DIR/)
    })
})
