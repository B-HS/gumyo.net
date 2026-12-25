import { expect, test } from 'bun:test'
import { moveLabelToPointer } from '@widgets/storage/workspace/move-label-to-pointer'

const RECT = { left: 100, top: 200, right: 300, bottom: 260, width: 200, height: 60 }
const TRANSFORM = { x: 5, y: 7, scaleX: 1, scaleY: 1 }
const ARGS = {
    active: null,
    activeNodeRect: RECT,
    containerNodeRect: null,
    draggingNodeRect: RECT,
    over: null,
    overlayNodeRect: null,
    scrollableAncestors: [],
    scrollableAncestorRects: [],
    transform: TRANSFORM,
    windowRect: null,
}

test('카드의 어디를 잡아도 이름표가 포인터 옆에 온다', () => {
    const activatorEvent = new MouseEvent('mousedown', { clientX: 280, clientY: 250 })

    expect(moveLabelToPointer({ ...ARGS, activatorEvent })).toEqual({ ...TRANSFORM, x: 197, y: 69 })
})

test('포인터의 위치를 모르면 그대로 둔다', () => {
    expect(moveLabelToPointer({ ...ARGS, activatorEvent: null })).toBe(TRANSFORM)
})
