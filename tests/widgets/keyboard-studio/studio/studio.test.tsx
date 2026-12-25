import { afterEach, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { parseKle } from '@entities/keyboard-studio/kle/parse'
import { encodeShareFragment, SHARE_FRAGMENT_PREFIX } from '@entities/keyboard-studio/kle/share-link'
import { setUpFakeToast } from '@tests/support/fake-toast'

const { showError } = setUpFakeToast()
const { Studio } = await import('@widgets/keyboard-studio/studio/studio')

const HALF_LIMIT_EXCEEDED = 501

const openLayout = (rows: unknown[]) => {
    window.history.replaceState(null, '', `/${SHARE_FRAGMENT_PREFIX}${encodeShareFragment(parseKle(rows))}`)
    render(
        <TooltipProvider>
            <Studio />
        </TooltipProvider>,
    )
}

const getStats = () => document.querySelector('[data-slot=tab-stats]')?.textContent

const isLocked = (name: string) => screen.getByRole('button', { name }).hasAttribute('disabled')

afterEach(() => window.history.replaceState(null, '', '/'))

test('상한을 넘는 복제는 배열과 기록을 그대로 두고 한 번 알린다', () => {
    openLayout([new Array(HALF_LIMIT_EXCEEDED).fill('')])
    fireEvent.keyDown(screen.getByRole('application'), { key: 'a', ctrlKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }))

    expect(showError.mock.calls).toEqual([['Layouts are limited to 1,000 keys']])
    expect(getStats()).toStartWith(`${HALF_LIMIT_EXCEEDED} keys`)
    expect(isLocked('Undo')).toBe(true)
})

test('단축키로 되돌리고 다시 실행하며 Ctrl+Shift+Y 는 쓰지 않는다', () => {
    openLayout([['A', 'B']])
    fireEvent.click(screen.getByRole('button', { name: 'Add key' }))
    expect(getStats()).toStartWith('3 keys')

    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true })
    expect(getStats()).toStartWith('2 keys')
    fireEvent.keyDown(document.body, { key: 'Y', ctrlKey: true, shiftKey: true })
    expect(getStats()).toStartWith('2 keys')
    fireEvent.keyDown(document.body, { key: 'Z', ctrlKey: true, shiftKey: true })
    expect(getStats()).toStartWith('3 keys')
})

test('키가 하나면 단수로 적는다', () => {
    openLayout([['A']])
    expect(getStats()).toStartWith('1 key1.00')
    expect(document.querySelector('[data-slot=json-editor-panel] [data-slot=count-text]')?.textContent).toBe('1 key')
    expect(document.querySelector('[data-slot=layout-panel] [data-slot=count-text]')?.textContent).toBe('1 key')

    act(() => screen.getByRole('tab', { name: 'Plate' }).focus())
    expect(getStats()).toStartWith('1 cutout1')
})

test('PCB 탭의 키 수에서 장식을 뺀다', () => {
    openLayout([['A', 'B', { d: true }, 'C']])
    expect(getStats()).toStartWith('3 keys')

    act(() => screen.getByRole('tab', { name: 'PCB' }).focus())
    expect(getStats()).toEndWith('matrix2 keys')
})
