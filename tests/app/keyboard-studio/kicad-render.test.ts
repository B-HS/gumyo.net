import { afterAll, afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createFakeKicadCli } from '@tests/support/keyboard-studio/fake-kicad-cli'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const originalTmpDir = process.env.TMPDIR
const root = await mkdtemp(path.join(tmpdir(), 'keyboard-render-test-'))
process.env.TMPDIR = root

const { cli } = await createFakeKicadCli(path.join(root, 'cli'), { 'pcb-front.svg': 'fail' })
const actualKicad = { ...(await import('@shared/keyboard-studio/server/kicad')) }
let resolvedCli: string | null = cli
mock.module('@shared/keyboard-studio/server/kicad', () => ({ ...actualKicad, resolveKicadCli: async () => resolvedCli }))

const { POST } = await import('@app/sites/keyboard-studio/api/kicad/render/route')

const MEGABYTE = 1024 ** 2

const warnLog = spyOn(console, 'warn').mockImplementation(() => {})
const errorLog = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => {
    resolvedCli = cli
})

afterAll(async () => {
    warnLog.mockRestore()
    errorLog.mockRestore()
    if (originalTmpDir === undefined) delete process.env.TMPDIR
    else process.env.TMPDIR = originalTmpDir
    await rm(root, { recursive: true, force: true })
})

const post = (body: string) => POST(new Request('https://keyboard.test/api/kicad/render', { method: 'POST', body }), undefined)

const readError = async (response: Response) => ({ status: response.status, body: await response.json() })

const createFailure = (status: number, code: string, message: string) => ({ status, body: { success: false, error: { code, message } } })

describe('KiCad 렌더 주소', () => {
    test('KiCad 가 없으면 본문을 읽지 않고 503 이고 로그는 한 번만 남긴다', async () => {
        resolvedCli = null
        const request = new Request('https://keyboard.test/api/kicad/render', { method: 'POST', body: '{' })
        const expected = createFailure(503, 'KICAD_UNAVAILABLE', 'KiCad is not available on this server.')

        expect(await readError(await POST(request, undefined))).toEqual(expected)
        expect(request.bodyUsed).toBe(false)
        expect(await readError(await post('{'))).toEqual(expected)
        expect(warnLog).toHaveBeenCalledTimes(1)
    })

    test.each([
        ['JSON 이 아님', '{', 'MALFORMED_JSON', 'Request body must be valid JSON.'],
        ['객체가 아님', 'null', 'VALIDATION_ERROR', 'Field "pcb" is required and must be a non-empty string.'],
        ['pcb 없음', '{}', 'VALIDATION_ERROR', 'Field "pcb" is required and must be a non-empty string.'],
        ['공백뿐인 pcb', '{"pcb":" \\n"}', 'VALIDATION_ERROR', 'Field "pcb" is required and must be a non-empty string.'],
        ['sch', '{"pcb":"a","sch":1}', 'VALIDATION_ERROR', 'Field "sch" must be a string.'],
        ['pro', '{"pcb":"a","pro":null}', 'VALIDATION_ERROR', 'Field "pro" must be a string.'],
        ['includeSwitchModels', '{"pcb":"a","includeSwitchModels":"yes"}', 'VALIDATION_ERROR', 'Field "includeSwitchModels" must be a boolean.'],
    ])('잘못된 본문은 400 이다: %s', async (_name, body, code, message) => {
        expect(await readError(await post(body))).toEqual(createFailure(400, code, message))
    })

    test.each([
        ['세 파일의 합이 8MB 를 넘음', JSON.stringify({ pcb: 'a'.repeat(5 * MEGABYTE), sch: 'b'.repeat(3 * MEGABYTE), pro: 'c' })],
        ['본문이 20MB 를 넘음', ' '.repeat(20 * MEGABYTE + 1)],
    ])('%s 은 413 이다', async (_name, body) => {
        expect(await readError(await post(body))).toEqual(createFailure(413, 'PAYLOAD_TOO_LARGE', 'Payload exceeds the 8MB limit.'))
    })

    test('일부만 실패하면 200 이고 산출물마다 이유가 있다', async () => {
        const response = await post(JSON.stringify({ pcb: ' (kicad_pcb)\n', sch: '(kicad_sch)' }))
        const body = await response.json()

        expect(response.status).toBe(200)
        expect(body).toMatchObject({
            success: true,
            data: {
                artifacts: [
                    { name: 'pcb-front.svg', ok: false, error: 'KiCad could not export this file.' },
                    { name: 'pcb-back.svg', ok: true },
                    { name: 'schematic.svg', ok: true },
                    { name: 'board.glb', ok: true },
                ],
            },
        })
        expect(await Bun.file(path.join(root, 'keyboard-studio-kicad', body.data.id, 'keyboard.kicad_pcb')).text()).toBe(' (kicad_pcb)\n')
    })

    test('동시에 두 번 부르면 하나는 429 다', async () => {
        const body = JSON.stringify({ pcb: '(kicad_pcb)' })
        const responses = await Promise.all([post(body), post(body)])
        const rejected = responses.find(({ status }) => status !== 200)

        expect(responses.map(({ status }) => status).toSorted()).toEqual([200, 429])
        expect(await rejected?.json()).toMatchObject({ error: { message: 'Another render is running. Try again in a moment.' } })
    })
})
