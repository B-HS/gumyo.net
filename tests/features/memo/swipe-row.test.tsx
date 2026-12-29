import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { clampSwipeOffset, isHorizontalSwipe, shouldOpenSwipe } from '@features/memo/swipe-row/swipe-offset'
import { SwipeRow } from '@features/memo/swipe-row/swipe-row'

describe('the offset of a swipe', () => {
    test('locks to a direction only after a clear move', () => {
        expect(isHorizontalSwipe(-6, 0)).toBe(false)
        expect(isHorizontalSwipe(-20, 5)).toBe(true)
        expect(isHorizontalSwipe(-20, 30)).toBe(false)
    })

    test('stays between closed and the width of the actions', () => {
        expect(clampSwipeOffset(40, 168)).toBe(0)
        expect(clampSwipeOffset(-400, 168)).toBe(-168)
    })

    test('needs a small part of the way to change the state', () => {
        expect(shouldOpenSwipe(-60, 168, false)).toBe(false)
        expect(shouldOpenSwipe(-80, 168, false)).toBe(true)
        expect(shouldOpenSwipe(-120, 168, true)).toBe(true)
        expect(shouldOpenSwipe(-90, 168, true)).toBe(false)
    })
})

const onRemove = mock()
const onOpen = mock()

const Row = () => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <SwipeRow isOpen={isOpen} actions={[{ key: 'remove', label: 'Delete', icon: null, onSelect: onRemove }]} onOpenChange={setIsOpen}>
            <button type='button' onClick={onOpen}>
                Memo
            </button>
        </SwipeRow>
    )
}

const swipe = (element: HTMLElement, distance: number) => {
    Element.prototype.setPointerCapture = () => undefined
    fireEvent.pointerDown(element, { pointerType: 'touch', pointerId: 1, clientX: 200, clientY: 10 })
    fireEvent.pointerMove(element, { pointerType: 'touch', pointerId: 1, clientX: 200 + distance, clientY: 12 })
    fireEvent.pointerUp(element, { pointerType: 'touch', pointerId: 1, clientX: 200 + distance, clientY: 12 })
    fireEvent.click(element)
}

test('a swipe shows the actions without opening the memo, and the next tap closes them', () => {
    render(<Row />)
    const memo = screen.getByText('Memo')
    const isOpen = () => document.querySelector('[data-slot=swipe-row]')?.getAttribute('data-open')

    swipe(memo, -50)
    expect(isOpen()).toBe('true')
    expect(onOpen).not.toHaveBeenCalled()

    fireEvent.pointerDown(memo, { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.pointerUp(memo, { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.click(memo)
    expect(isOpen()).toBe('false')
    expect(onOpen).not.toHaveBeenCalled()

    swipe(memo, -50)
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(isOpen()).toBe('false')
})
