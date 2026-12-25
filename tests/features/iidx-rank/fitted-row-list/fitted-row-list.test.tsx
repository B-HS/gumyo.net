import { afterEach, beforeEach, expect, test } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import { FittedRowList } from '@features/iidx-rank/fitted-row-list/fitted-row-list'
import { ListRow } from '@shared/ui/list-row'

const ROW_HEIGHT_PX = 56
const ITEMS = ['a', 'b', 'c', 'd'] as const
const OriginalResizeObserver = globalThis.ResizeObserver

let listHeight = 0
let resizeCallbacks: (() => void)[] = []

class FakeResizeObserver implements ResizeObserver {
    constructor(callback: ResizeObserverCallback) {
        resizeCallbacks = [...resizeCallbacks, () => callback([], this)]
    }
    observe() {}
    unobserve() {}
    disconnect() {}
}

const resizeTo = (height: number) => {
    listHeight = height
    act(() => resizeCallbacks.forEach((notify) => notify()))
}

const renderList = () => {
    const { container } = render(
        <FittedRowList items={ITEMS} label='목록'>
            {(item, isInert) => <ListRow key={item} title={item} description='설명' href={`/${item}`} isInert={isInert} />}
        </FittedRowList>,
    )

    const rows = [...container.querySelectorAll('li')]
    Object.defineProperty(screen.getByRole('list'), 'clientHeight', { get: () => listHeight })
    Object.defineProperty(rows[0], 'getBoundingClientRect', { value: () => new DOMRect(0, 0, 0, ROW_HEIGHT_PX) })

    return () => rows.map((row) => row.hasAttribute('inert'))
}

beforeEach(() => {
    resizeCallbacks = []
    globalThis.ResizeObserver = FakeResizeObserver
})
afterEach(() => {
    globalThis.ResizeObserver = OriginalResizeObserver
})

test('통째로 들어가지 않는 행은 누를 수 없고, 높이가 늘면 돌아온다', () => {
    const getInertRows = renderList()

    resizeTo(ROW_HEIGHT_PX * 3 - 2)
    expect(getInertRows()).toEqual([false, false, true, true])

    resizeTo(ROW_HEIGHT_PX * 3 - 1)
    expect(getInertRows()).toEqual([false, false, false, true])
})

test('한 행보다 낮아도 보이는 첫 행은 누를 수 있다', () => {
    const getInertRows = renderList()
    resizeTo(ROW_HEIGHT_PX / 2)

    expect(getInertRows()).toEqual([false, true, true, true])
})
