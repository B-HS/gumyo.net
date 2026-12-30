import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Drawing } from '@features/memo/drawing/drawing'
import memoKo from '@shared/memo/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(memoKo)
mock.module('@features/memo/database/use-me', () => ({ useMe: () => 'user-1' }))

const { DrawingDialog } = await import('@features/memo/drawing/drawing-dialog')

const FRAME = { type: 'shape', shape: 'rectangle', color: 'blue', size: 6, x: 200, y: 200, width: 100, height: 50 } as const
const originalRect = HTMLCanvasElement.prototype.getBoundingClientRect

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const paper = () => screen.getByRole('img', { name: '그리는 종이' })
/** Drags over the paper, which is a thousand wide on this screen too. */
const drag = async (...places: readonly (readonly [number, number])[]) => {
    const [first, ...others] = places
    const last = places.at(-1)
    const point = ([clientX, clientY]: readonly [number, number]) => ({ clientX, clientY, pointerId: 1, pointerType: 'mouse', button: 0 })
    await act(async () => fireEvent.pointerDown(paper(), point(first!)))
    for (const place of others) await act(async () => fireEvent.pointerMove(paper(), point(place)))
    await act(async () => fireEvent.pointerUp(paper(), point(last!)))
}
const choose = (group: string, name: string) => press(within(screen.getByRole('radiogroup', { name: group })).getByRole('radio', { name }))

const start = async (drawing: Drawing | null = null) => {
    const saved: Drawing[] = []
    render(
        <TooltipProvider>
            <DrawingDialog drawing={drawing} onSave={async (next) => void saved.push(next)} onOpenChange={() => undefined} />
        </TooltipProvider>,
    )
    const save = async () => {
        await press(screen.getByRole('button', { name: '넣기' }))
        return saved.at(-1)?.items ?? []
    }
    return { save }
}

beforeEach(() => {
    window.localStorage.clear()
    HTMLCanvasElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 700)
    HTMLCanvasElement.prototype.setPointerCapture = () => undefined
})
afterEach(() => {
    cleanup()
    HTMLCanvasElement.prototype.getBoundingClientRect = originalRect
})

describe('그리기 창', () => {
    test('고른 펜과 도형으로 그린다', async () => {
        const { save } = await start()
        await choose('펜의 종류', '연필')
        await drag([10, 10], [60, 10])
        await choose('도구', '도형')
        await choose('도형의 종류', '화살표')
        await choose('색', '빨강')
        await drag([100, 100], [180, 140])

        expect(await save()).toMatchObject([
            { type: 'stroke', tool: 'pencil', points: [10, 10, 0.5, 60, 10, 0.5] },
            { type: 'shape', shape: 'arrow', color: 'red', x: 100, y: 100, width: 80, height: 40 },
        ])
    })

    test('고른 것을 끌어 옮기고, 색을 바꾸고, 복제하고, 되돌린다', async () => {
        const { save } = await start({ width: 1000, height: 700, items: [FRAME] })
        await choose('도구', '고르기')
        await drag([200, 220], [230, 260])
        expect(screen.getByText('1개 고름')).toBeTruthy()
        await choose('색', '초록')
        await press(screen.getByRole('button', { name: '복제' }))
        expect(await save()).toMatchObject([
            { x: 230, y: 240, color: 'green' },
            { x: 254, y: 264, color: 'green' },
        ])

        await press(screen.getByRole('button', { name: '한 번 되돌리기' }))
        await press(screen.getByRole('button', { name: '한 번 되돌리기' }))
        expect(await save()).toMatchObject([{ x: 230, y: 240, color: 'blue' }])
    })

    test('둘러싸서 고른 것을 묶으면 하나를 눌러도 함께 골라진다', async () => {
        await start({ width: 1000, height: 700, items: [FRAME, { ...FRAME, x: 400 }] })
        await choose('도구', '고르기')
        await drag([150, 150], [600, 150], [600, 300], [150, 300])
        expect(screen.getByText('2개 고름')).toBeTruthy()
        await press(screen.getByRole('button', { name: '묶기' }))
        await drag([800, 600], [810, 610], [805, 615])
        expect(screen.queryByText('2개 고름') === null).toBe(true)
        await drag([400, 220], [400, 220])
        expect(screen.getByText('2개 고름')).toBeTruthy()
    })

    test('종이를 눌러 글 상자를 쓴다', async () => {
        const { save } = await start()
        await choose('도구', '글 상자')
        await act(async () => fireEvent.pointerDown(paper(), { clientX: 300, clientY: 200, pointerId: 1, button: 0 }))
        const field = screen.getByRole('textbox', { name: '글 상자의 글' })
        await act(async () => fireEvent.change(field, { target: { value: '여기까지' } }))
        await act(async () => fireEvent.blur(field))
        expect(await save()).toMatchObject([{ type: 'text', text: '여기까지', x: 300 }])
    })

    test('쓴 서명은 이 기기에 남아 다시 넣을 수 있다', async () => {
        const { save } = await start()
        await press(screen.getByRole('button', { name: '서명' }))
        const field = screen.getByRole('img', { name: '서명을 쓰는 자리' })
        await act(async () => fireEvent.pointerDown(field, { clientX: 100, clientY: 50, pointerId: 1, button: 0 }))
        await act(async () => fireEvent.pointerMove(field, { clientX: 300, clientY: 90, pointerId: 1 }))
        await act(async () => fireEvent.pointerUp(field, { clientX: 300, clientY: 90, pointerId: 1 }))
        await press(screen.getByRole('button', { name: '저장하고 넣기' }))
        await press(screen.getByRole('button', { name: '서명' }))
        await press(screen.getByRole('button', { name: '서명 1 넣기' }))

        const items = await save()
        expect(items).toHaveLength(2)
        expect(items.every((item) => item.type === 'stroke' && item.tool === 'fountain')).toBe(true)
    })
})
