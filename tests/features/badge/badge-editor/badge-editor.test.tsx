import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type ComponentProps, type FC, useState } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { BadgeEditor } from '@features/badge/badge-editor/badge-editor'

type EditorProps = ComponentProps<typeof BadgeEditor>

const BADGE = createBadgeWithId('one', 'ts', 250)
const RESET_LABEL = 'Reset from outside'

const Sample: FC<Partial<EditorProps>> = ({ badge: initialBadge = BADGE, onChange, ...props }) => {
    const [badge, setBadge] = useState<Badge | null>(initialBadge)

    const handleChange: EditorProps['onChange'] = (id, changes) => {
        onChange?.(id, changes)
        setBadge((current) => current && { ...current, ...changes })
    }

    return (
        <TooltipProvider>
            <button type='button' onClick={() => setBadge(initialBadge)}>
                {RESET_LABEL}
            </button>
            <BadgeEditor
                imageFormat='svg'
                canMoveBackward
                canMoveForward
                onMove={() => undefined}
                onDuplicate={() => undefined}
                onDelete={() => undefined}
                onApplyToAll={() => undefined}
                onDownload={async () => undefined}
                {...props}
                badge={badge}
                onChange={handleChange}
            />
        </TooltipProvider>
    )
}

const getInput = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const write = (label: string, value: string) => act(async () => fireEvent.change(getInput(label), { target: { value } }))
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

test('틀린 폭은 저장하지 않고 이유를 보이며 폭 맞추기로 되돌린다', async () => {
    const onChange = mock()
    render(<Sample onChange={onChange} />)

    await write('Width', '')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe('Enter a whole number from 1 to 4096')
    expect(getInput('Width').getAttribute('aria-invalid')).toBe('true')

    await press('Fit width to text')
    expect(onChange.mock.calls).toEqual([['one', { width: 240 }]])
    expect(screen.queryByRole('alert')).toBeNull()
    expect(getInput('Width').value).toBe('240')
})

test('칸마다 바뀐 값만 넘긴다', async () => {
    const onChange = mock()
    render(<Sample onChange={onChange} />)

    await write('Text', '')
    await write('Height', '40')
    await write('Weight', '700')
    await write('Corner', 'pill')
    fireEvent.click(screen.getAllByRole('radio', { name: 'Red' })[1]!)

    expect(onChange.mock.calls.map(([, changes]) => changes)).toEqual([
        { text: '' },
        { height: 40 },
        { fontWeight: 700 },
        { corner: 'pill' },
        { color: '#cc5555' },
    ])
    expect(screen.queryByRole('alert')).toBeNull()
})

test('같은 배지가 밖에서 되돌아가면 칸도 따라간다', async () => {
    render(<Sample />)

    await write('Text', 'Changed')
    await write('Width', '')
    await press(RESET_LABEL)

    expect(getInput('Text').value).toBe('TypeScript')
    expect(getInput('Width').value).toBe('250')
    expect(screen.queryByRole('alert')).toBeNull()
})

test('맨 앞에서는 앞으로 옮기지 않고 초점을 남긴다', async () => {
    const onMove = mock()
    render(<Sample canMoveBackward={false} onMove={onMove} />)

    const moveLeft = screen.getByRole('button', { name: 'Move left' })
    act(() => moveLeft.focus())
    await press('Move left')
    await press('Move right')

    expect(moveLeft.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(moveLeft)
    expect(onMove.mock.calls).toEqual([['one', 1]])
})

test('내려받는 동안에는 다시 받지 않는다', async () => {
    const { promise, resolve } = Promise.withResolvers<void>()
    const onDownload = mock(() => promise)
    render(<Sample onDownload={onDownload} />)

    await press('Download PNG')
    const button = screen.getByRole('button', { name: /Download PNG/ })
    fireEvent.click(button)
    expect(onDownload).toHaveBeenCalledTimes(1)
    expect(button.getAttribute('aria-busy')).toBe('true')

    await act(async () => resolve())
    expect(button.hasAttribute('aria-busy')).toBe(false)
})

test('고른 것이 없으면 안내만 보이고 그릴 것이 없으면 폭을 맞추지 않는다', () => {
    const { unmount } = render(<Sample badge={null} />)
    screen.getByText('Nothing selected')
    expect(screen.queryByRole('textbox')).toBeNull()
    unmount()

    render(<Sample badge={{ ...BADGE, text: ' ', icon: '' }} />)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Fit width to text' }).disabled).toBe(true)
})
