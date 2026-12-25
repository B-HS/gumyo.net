import { afterAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { RenderResult } from '@entities/keyboard-studio/pcb/render.schema'
import { RENDER_ARTIFACT_NAMES, type RenderArtifactName } from '@shared/keyboard-studio/constants/render-artifact'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { makeKey, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

const RENDER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const MODELS_LABEL = 'Include switch models in 3D'
const FAILURE_REASON = 'KiCad could not export this file.'
const FILES = [
    ['keyboard.kicad_pcb', 'application/x-kicad-pcb'],
    ['keyboard.kicad_sch', 'application/x-kicad-schematic'],
    ['keyboard.kicad_pro', 'application/json'],
]

const { showSuccess, showError } = setUpFakeToast()
const { PcbPanel } = await import('@widgets/keyboard-studio/pcb-panel/pcb-panel')

const KEYBOARD = makeKeyboard([makeKey(), makeKey({ x: 1 })])

const requests: { includeSwitchModels: boolean }[] = []
let respond: () => Response | Promise<Response>
const fetchSpy = spyOn(globalThis, 'fetch')
const scrollSpy = spyOn(Element.prototype, 'scrollIntoView')

const succeed = (failed: readonly RenderArtifactName[] = []) => {
    const data: RenderResult = {
        id: RENDER_ID,
        artifacts: RENDER_ARTIFACT_NAMES.map((name) => (failed.includes(name) ? { name, ok: false, error: FAILURE_REASON } : { name, ok: true })),
    }
    return Response.json({ success: true, data })
}

const fail = (code: string, message: string, status: number) => Response.json({ success: false, error: { code, message } }, { status })

const getRenderButton = () => screen.getByRole('button', { name: /Render with KiCad/ })
const getModelsSwitch = () => screen.getByRole('switch', { name: MODELS_LABEL })
const isLocked = (element: HTMLElement) => element.hasAttribute('disabled')

const pressRender = async () => {
    fireEvent.click(getRenderButton())
    await waitFor(() => expect(getRenderButton().getAttribute('aria-busy')).toBeNull())
}

beforeEach(() => {
    requests.length = 0
    respond = () => succeed()
    scrollSpy.mockReset()
    fetchSpy.mockImplementation(
        Object.assign(
            async (_input: Parameters<typeof fetch>[0], init?: RequestInit) => {
                requests.push(JSON.parse(String(init?.body)))
                return respond()
            },
            { preconnect: () => undefined },
        ),
    )
})

afterAll(() => {
    fetchSpy.mockRestore()
    scrollSpy.mockRestore()
})

test('앞면이 실패하고 뒷면이 성공하면 뒷면을 열고 실패와 성공을 하나씩 알린다', async () => {
    respond = () => succeed(['pcb-front.svg'])
    render(<PcbPanel keyboard={KEYBOARD} />)
    expect(screen.queryByText('Rendered locally with kicad-cli.')).toBeNull()

    await pressRender()

    expect(screen.getByRole('img', { name: 'PCB Back' })).toBeTruthy()
    expect(showError.mock.calls).toEqual([['Could not render pcb-front.svg', { description: FAILURE_REASON }]])
    expect(showSuccess.mock.calls).toEqual([['KiCad render ready']])
})

test('3D 스위치는 결과가 있을 때만 새 값으로 다시 렌더한다', async () => {
    render(<PcbPanel keyboard={KEYBOARD} />)
    fireEvent.click(getModelsSwitch())
    fireEvent.click(getModelsSwitch())
    expect(requests).toEqual([])

    await pressRender()
    fireEvent.click(getModelsSwitch())
    await waitFor(() => expect(isLocked(getModelsSwitch())).toBe(false))

    expect(requests.map(({ includeSwitchModels }) => includeSwitchModels)).toEqual([false, true])
})

test('렌더하는 동안 버튼과 3D 스위치를 눌러도 요청은 하나다', async () => {
    const pending = Promise.withResolvers<Response>()
    render(<PcbPanel keyboard={KEYBOARD} />)
    await pressRender()
    respond = () => pending.promise

    fireEvent.click(getRenderButton())
    fireEvent.click(getRenderButton())
    fireEvent.click(getModelsSwitch())

    expect(requests).toHaveLength(2)
    expect(isLocked(getModelsSwitch())).toBe(true)
    expect(screen.getByText('Rendering', { selector: '[role=status] p' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'PCB Front' })).toBeTruthy()

    await act(async () => pending.resolve(succeed()))
    await waitFor(() => expect(isLocked(getModelsSwitch())).toBe(false))
})

test('KiCad 가 없으면 이전 결과를 비우고 알림 없이 안내를 보인다', async () => {
    render(<PcbPanel keyboard={KEYBOARD} />)
    await pressRender()
    showSuccess.mockClear()
    respond = () => fail('KICAD_UNAVAILABLE', 'KiCad is not available on this server.', 503)

    await pressRender()

    expect(screen.getByText('KiCad is not available on this server.')).toBeTruthy()
    expect(screen.getByText('KiCad is not available on this server')).toBeTruthy()
    expect(screen.queryByRole('img', { name: 'PCB Front' })).toBeNull()
    expect(scrollSpy).toHaveBeenCalledTimes(1)
    expect([...showSuccess.mock.calls, ...showError.mock.calls]).toEqual([])
})

test('다른 실패는 이유를 알리고 이전 결과를 남기며 버튼이 풀린다', async () => {
    render(<PcbPanel keyboard={KEYBOARD} />)
    await pressRender()

    respond = () => fail('RATE_LIMITED', 'Another render is running.', 429)
    await pressRender()
    respond = () => Promise.reject(new TypeError('Failed to fetch'))
    await pressRender()

    expect(showError.mock.calls).toEqual([
        ['KiCad render failed', { description: 'Another render is running.' }],
        ['KiCad render failed', { description: 'Could not reach the server. Check your connection and try again.' }],
    ])
    expect(screen.getByRole('img', { name: 'PCB Front' })).toBeTruthy()
})

test('겹친 좌표 글자를 무시한 이유를 알리고 좌표가 바르면 글자를 쓴다', () => {
    const { rerender } = render(<PcbPanel keyboard={makeKeyboard([makeKey({ labels: ['0,0'] }), makeKey({ x: 1, labels: ['0,0'] })])} />)
    expect(screen.getByText(/^Duplicate coordinate legend 0,0/)).toBeTruthy()
    expect(screen.getByText('inferred')).toBeTruthy()

    rerender(<PcbPanel keyboard={makeKeyboard([makeKey({ labels: ['0,0'] }), makeKey({ x: 1, labels: ['0,1'] })])} />)
    expect(screen.queryByText(/^Duplicate coordinate legend/)).toBeNull()
    expect(screen.getByText('from labels')).toBeTruthy()
})

test('키가 없으면 기판 대신 안내를 보이고 렌더와 내려받기를 끈다', () => {
    render(<PcbPanel keyboard={makeKeyboard([])} />)

    expect(screen.getByText('No keys on the board')).toBeTruthy()
    expect(screen.queryByRole('img', { name: 'PCB preview' })).toBeNull()
    expect(isLocked(getRenderButton())).toBe(true)
    for (const [name] of FILES) expect(isLocked(screen.getByRole('button', { name }))).toBe(true)
})

test('다이오드 간격은 초점을 잃을 때 바뀌고 표시 층을 켜고 끈다', () => {
    const { container } = render(<PcbPanel keyboard={KEYBOARD} />)
    const getDiodeX = () => screen.getByText('D1').getAttribute('x')
    const initialX = Number(getDiodeX())
    const offset = screen.getByLabelText('Diode offset X')

    fireEvent.change(offset, { target: { value: '-0.5' } })
    expect(Number(getDiodeX())).toBe(initialX)
    fireEvent.blur(offset)
    expect(Number(getDiodeX())).toBeCloseTo(initialX - 0.5)

    fireEvent.click(screen.getByRole('switch', { name: 'Show matrix' }))
    expect(screen.getByText('0,1')).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Show references' }))
    expect(screen.queryByText('SW1')).toBeNull()
    expect(container.querySelectorAll('line').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('switch', { name: 'Show ratsnest' }))
    expect(container.querySelectorAll('line')).toHaveLength(0)
})

test('KiCad 파일 세 개를 옛 앱과 같은 이름과 형식으로 내려받는다', () => {
    const downloads: string[][] = []
    const types: string[] = []
    const createObjectUrl = spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
        if (blob instanceof Blob) types.push(blob.type)
        return 'blob:test'
    })
    const clickAnchor = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push([this.download, types.at(-1) ?? ''])
    })
    render(<PcbPanel keyboard={KEYBOARD} />)

    for (const [name] of FILES) fireEvent.click(screen.getByRole('button', { name }))

    expect(downloads).toEqual(FILES)
    expect(showSuccess.mock.calls).toEqual(FILES.map(([name]) => ['Downloaded', { description: name }]))
    createObjectUrl.mockRestore()
    clickAnchor.mockRestore()
})
