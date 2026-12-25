import { describe, expect, mock, test } from 'bun:test'
import { act, createEvent, fireEvent, render } from '@testing-library/react'
import type { FC } from 'react'
import { useFileDrop } from '@shared/hooks/use-file-drop'

type DropAreaProps = { onDrop: (files: File[]) => void; isDisabled?: boolean; hasItem?: boolean }

const AREA_ID = 'area'
const ITEM_ID = 'item'
const FILES = [new File(['1'], 'a.txt'), new File(['2'], 'b.txt')]
const FILE_DRAG = { types: ['Files'], files: FILES }
const TEXT_DRAG = { types: ['text/plain'], files: [] }

const DropArea: FC<DropAreaProps> = ({ hasItem = true, ...options }) => {
    const { isDragging, dropTargetProps } = useFileDrop(options)

    return (
        <div data-testid={AREA_ID} data-dragging={isDragging} {...dropTargetProps}>
            {hasItem ? <span data-testid={ITEM_ID}>항목</span> : null}
        </div>
    )
}

const renderArea = (props: Partial<DropAreaProps> = {}) => {
    const onDrop = mock()
    const { getByTestId, rerender } = render(<DropArea onDrop={onDrop} {...props} />)

    return {
        onDrop,
        area: getByTestId(AREA_ID),
        getItem: () => getByTestId(ITEM_ID),
        isDragging: () => getByTestId(AREA_ID).dataset.dragging === 'true',
        update: (next: Partial<DropAreaProps>) => rerender(<DropArea onDrop={onDrop} {...props} {...next} />),
    }
}

const moveDrag = (from: Node, to: Node) =>
    act(() => {
        fireEvent.dragEnter(to, { dataTransfer: FILE_DRAG })
        fireEvent.dragLeave(from, { dataTransfer: FILE_DRAG })
    })

describe('useFileDrop', () => {
    test('놓은 파일을 모두 넘기고 끌기 상태를 끝낸다', () => {
        const { area, onDrop, isDragging } = renderArea()

        fireEvent.dragEnter(area, { dataTransfer: FILE_DRAG })
        expect(isDragging()).toBe(true)

        fireEvent.drop(area, { dataTransfer: FILE_DRAG })
        expect(isDragging()).toBe(false)
        expect(onDrop.mock.calls).toEqual([[FILES]])
    })

    test('자식 요소와 글자 사이를 지나도 끌기 상태가 끊기지 않고 영역을 나가면 끝난다', () => {
        const { area, getItem, isDragging } = renderArea()
        const item = getItem()
        const [itemText] = item.childNodes

        fireEvent.dragEnter(area, { dataTransfer: FILE_DRAG })
        const moves = [
            [area, item],
            [item, itemText],
            [itemText, item],
            [item, area],
        ] as const
        moves.forEach(([from, to]) => {
            moveDrag(from, to)
            expect(isDragging()).toBe(true)
        })

        fireEvent.dragLeave(area, { dataTransfer: FILE_DRAG })
        expect(isDragging()).toBe(false)
    })

    test('가리키던 자식이 끄는 도중에 사라져도 영역을 나가면 끝난다', () => {
        const { area, getItem, isDragging, update } = renderArea()

        fireEvent.dragEnter(area, { dataTransfer: FILE_DRAG })
        moveDrag(area, getItem())
        update({ hasItem: false })
        fireEvent.dragEnter(area, { dataTransfer: FILE_DRAG })
        expect(isDragging()).toBe(true)

        fireEvent.dragLeave(area, { dataTransfer: FILE_DRAG })
        expect(isDragging()).toBe(false)
    })

    test('가리키던 자식이 사라진 뒤 영역을 거치지 않고 밖으로 나가도 끝난다', () => {
        const { getItem, isDragging, update } = renderArea()

        fireEvent.dragEnter(getItem(), { dataTransfer: FILE_DRAG })
        update({ hasItem: false })
        expect(isDragging()).toBe(true)

        fireEvent.dragEnter(document.body, { dataTransfer: FILE_DRAG })
        expect(isDragging()).toBe(false)
    })

    test('파일이 아닌 것에는 반응하지 않는다', () => {
        const { area, onDrop, isDragging } = renderArea()

        fireEvent.dragEnter(area, { dataTransfer: TEXT_DRAG })
        expect(isDragging()).toBe(false)

        fireEvent.drop(area, { dataTransfer: TEXT_DRAG })
        expect(onDrop).not.toHaveBeenCalled()
    })

    test('놓은 파일이 없으면 부르지 않는다', () => {
        const { area, onDrop } = renderArea()

        fireEvent.drop(area, { dataTransfer: { ...FILE_DRAG, files: [] } })

        expect(onDrop).not.toHaveBeenCalled()
    })

    test('막힌 동안에는 파일을 받지 않는다', () => {
        const { area, onDrop, isDragging } = renderArea({ isDisabled: true })

        fireEvent.dragEnter(area, { dataTransfer: FILE_DRAG })
        fireEvent.drop(area, { dataTransfer: FILE_DRAG })

        expect(isDragging()).toBe(false)
        expect(onDrop).not.toHaveBeenCalled()
    })

    test('끄는 도중에 막히면 끌기 상태가 처음으로 돌아간다', () => {
        const { area, isDragging, update } = renderArea()

        fireEvent.dragEnter(area, { dataTransfer: FILE_DRAG })
        update({ isDisabled: true })
        expect(isDragging()).toBe(false)

        update({ isDisabled: false })
        expect(isDragging()).toBe(false)
    })

    test.each([
        { isDisabled: false, drag: FILE_DRAG, dropEffect: 'copy' },
        { isDisabled: false, drag: TEXT_DRAG, dropEffect: 'copy' },
        { isDisabled: true, drag: FILE_DRAG, dropEffect: 'none' },
    ])('브라우저의 동작을 항상 막고 놓을 수 있는지 알린다: $drag.types $dropEffect', ({ isDisabled, drag, dropEffect }) => {
        const { area } = renderArea({ isDisabled })
        const dataTransfer = { ...drag, dropEffect: 'move' }
        const events = [createEvent.dragEnter, createEvent.dragOver, createEvent.drop].map((create) => create(area, { dataTransfer }))

        events.forEach((event) => fireEvent(area, event))

        expect(events.map(({ defaultPrevented }) => defaultPrevented)).toEqual([true, true, true])
        expect(events[1]).toHaveProperty('dataTransfer.dropEffect', dropEffect)
    })
})
