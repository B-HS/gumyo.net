import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'
import { createArtifactUrl, renderKicad } from '@entities/keyboard-studio/pcb/render.api'
import { withoutDom } from '@tests/support/without-dom'

const JOB_ID = '3f0c2a54-6c1e-4a7b-9d55-0a1b2c3d4e5f'
const INPUT = { pcb: '(kicad_pcb)', sch: '(kicad_sch)', pro: '{}', includeSwitchModels: true }

let respond: (request: Request) => Response | Promise<Response> = () => new Response(null, { status: 500 })
let server: ReturnType<typeof Bun.serve>
let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>>

beforeAll(async () => {
    await withoutDom()
    server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (request) => respond(request) })
    const send = globalThis.fetch
    fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
        Object.assign((input: Parameters<typeof fetch>[0], init?: RequestInit) => send(new URL(String(input), server.url), init), {
            preconnect: send.preconnect,
        }),
    )
})

afterEach(() => {
    respond = () => new Response(null, { status: 500 })
})

afterAll(() => {
    fetchSpy.mockRestore()
    server.stop(true)
})

test('프로젝트를 보내고 산출물 목록을 돌려준다', async () => {
    const received: unknown[] = []
    const result = { id: JOB_ID, artifacts: [{ name: 'pcb-front.svg', ok: false, error: 'KiCad could not export this file.' }] }
    respond = async (request) => {
        received.push(request.method, new URL(request.url).pathname, await request.json())
        return Response.json({ success: true, data: result })
    }

    expect(await renderKicad(INPUT)).toEqual({
        id: JOB_ID,
        artifacts: [{ name: 'pcb-front.svg', ok: false, error: 'KiCad could not export this file.' }],
    })
    expect(received).toEqual(['POST', '/api/kicad/render', INPUT])
})

test('KiCad 가 없다는 답은 코드와 문구가 있는 오류다', async () => {
    respond = () =>
        Response.json({ success: false, error: { code: 'KICAD_UNAVAILABLE', message: 'KiCad is not available on this server.' } }, { status: 503 })

    await expect(renderKicad(INPUT)).rejects.toMatchObject({
        code: 'KICAD_UNAVAILABLE',
        message: 'KiCad is not available on this server.',
        status: 503,
    })
})

test('모르는 산출물 이름이 든 답은 받지 않는다', async () => {
    respond = () => Response.json({ success: true, data: { id: JOB_ID, artifacts: [{ name: '../secret', ok: true }] } })

    await expect(renderKicad(INPUT)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
})

test('산출물 주소를 만든다', () => {
    expect(createArtifactUrl(JOB_ID, 'board.glb')).toBe(`/api/kicad/artifact/${JOB_ID}/board.glb`)
})
