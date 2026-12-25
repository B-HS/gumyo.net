import { describe, expect, mock, test } from 'bun:test'
import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { DropZone } from '@features/storage/drop-zone/drop-zone'

const TITLE = '여기에 파일을 놓으세요'
const file = new File(['a'], 'a.txt')

const renderZone = () => {
    const onDrop = mock()
    const view = render(
        <>
            <aside>트리</aside>
            <DropZone title={TITLE} onDrop={onDrop}>
                <p>파일 목록</p>
            </DropZone>
        </>,
    )
    return { onDrop, unmount: view.unmount, content: screen.getByText('파일 목록'), outside: screen.getByText('트리') }
}

const dispatch = (target: Element, name: 'dragOver' | 'drop', types: string[]) => {
    const event = createEvent[name](target, { dataTransfer: { types, files: [file], dropEffect: 'copy' } })
    fireEvent(target, event)
    return event
}

describe('DropZone', () => {
    test('안에 놓은 파일을 넘기고 덮개를 치운다', () => {
        const { content, onDrop } = renderZone()

        fireEvent.dragEnter(content, { dataTransfer: { types: ['Files'] } })
        expect(screen.getByText(TITLE)).toBeTruthy()

        expect(dispatch(content, 'dragOver', ['Files'])).toHaveProperty('dataTransfer.dropEffect', 'copy')
        dispatch(content, 'drop', ['Files'])
        expect(onDrop.mock.calls).toEqual([[[file]]])
        expect(screen.queryByText(TITLE)).toBeNull()
    })

    test('밖에 놓은 파일은 올리지도 열지도 않는다', () => {
        const { outside, onDrop } = renderZone()
        const events = [dispatch(outside, 'dragOver', ['Files']), dispatch(outside, 'drop', ['Files'])]

        expect(events.map(({ defaultPrevented }) => defaultPrevented)).toEqual([true, true])
        expect(events[0]).toHaveProperty('dataTransfer.dropEffect', 'none')
        expect(onDrop).not.toHaveBeenCalled()
    })

    test('밖에서 파일이 아닌 것을 끌거나 화면을 떠나면 막지 않는다', () => {
        const { outside, unmount } = renderZone()
        expect(dispatch(outside, 'dragOver', ['text/plain']).defaultPrevented).toBe(false)

        unmount()
        expect(dispatch(document.body, 'drop', ['Files']).defaultPrevented).toBe(false)
    })
})
