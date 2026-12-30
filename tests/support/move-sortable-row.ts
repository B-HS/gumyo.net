import { spyOn } from 'bun:test'
import { fireEvent, waitFor } from '@testing-library/react'

const ROW_WIDTH = 300
const ROW_HEIGHT = 40

/** Picks a row of `SortableRows` up with the keyboard, moves it one place and drops it. `rows` are all rows in their order. Restore the mocks after the test. */
export const moveSortableRow = async (handle: HTMLElement, rows: Element[], key: 'ArrowUp' | 'ArrowDown') => {
    const readRect = Element.prototype.getBoundingClientRect
    spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const index = rows.indexOf(this)
        return index < 0 ? readRect.call(this) : new DOMRect(0, index * ROW_HEIGHT, ROW_WIDTH, ROW_HEIGHT)
    })

    handle.focus()
    fireEvent.keyDown(handle, { code: 'Space' })
    await waitFor(() => {
        if (handle.getAttribute('aria-pressed') !== 'true') throw new Error('줄을 집지 못했다')
    })
    await Bun.sleep(20)
    fireEvent.keyDown(document, { code: key })
    await Bun.sleep(20)
    fireEvent.keyDown(document, { code: 'Space' })
}
