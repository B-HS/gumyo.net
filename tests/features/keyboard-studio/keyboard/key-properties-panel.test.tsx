import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import { ROTARY_ENCODER_SM } from '@entities/keyboard-studio/kle/encoder'
import { getKeyboardBoundsU } from '@entities/keyboard-studio/kle/geometry'
import { serializeKle } from '@entities/keyboard-studio/kle/serialize'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { KeyPropertiesPanel } from '@features/keyboard-studio/keyboard/key-properties-panel'
import { makeKey, makeKeyboard } from '@tests/support/keyboard-studio/keyboard'

const setup = (initialKeys: KleKey[]) => {
    const store = { keys: initialKeys, commitCount: 0 }
    const onPreviewSelected = mock()

    const Harness: FC = () => {
        const [keys, setKeys] = useState(initialKeys)

        const handleUpdateSelected = (updater: (key: KleKey) => KleKey) => {
            store.keys = store.keys.map(updater)
            store.commitCount += 1
            setKeys(store.keys)
        }

        return <KeyPropertiesPanel selectedKeys={keys} onUpdateSelected={handleUpdateSelected} onPreviewSelected={onPreviewSelected} />
    }

    render(<Harness />)
    return { store, onPreviewSelected }
}

const getTitles = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)

const writeAndLeave = (label: string, value: string) => {
    const input = screen.getByLabelText(label)
    fireEvent.change(input, { target: { value } })
    fireEvent.blur(input)
}

describe('KeyPropertiesPanel', () => {
    test('shows six named sections for one key and commits each field', () => {
        const { store } = setup([makeKey({ labels: ['A'] })])
        expect(getTitles()).toEqual(['Legends', 'Position and size', 'Rotation', 'Appearance', 'Flags', 'Manufacturing'])

        fireEvent.click(screen.getByRole('button', { name: 'Advanced size' }))
        const numberFields = {
            'X': 'x',
            'Y': 'y',
            'X2': 'x2',
            'Y2': 'y2',
            'Width2': 'width2',
            'Height2': 'height2',
            'Width': 'width',
            'Height': 'height',
            'Angle': 'rotationAngle',
            'Origin X': 'rotationX',
            'Origin Y': 'rotationY',
        } as const
        for (const [label, property] of Object.entries(numberFields)) {
            writeAndLeave(label, '2.5')
            expect(store.keys[0][property]).toBe(2.5)
        }

        writeAndLeave('Key color', '#ABC')
        writeAndLeave('Default text color', '#112233')
        writeAndLeave('Profile', ' DSA ')
        fireEvent.change(screen.getByLabelText('Default text size'), { target: { value: '7' } })
        fireEvent.change(screen.getByLabelText('Switch orientation'), { target: { value: '90' } })
        fireEvent.change(screen.getByLabelText('Stabilizer orientation'), { target: { value: '180' } })
        for (const name of ['Ghost', 'Stepped', 'Homing nub', 'Decal', 'Rotary encoder']) fireEvent.click(screen.getByRole('switch', { name }))

        expect(store.keys[0]).toMatchObject({
            color: '#aabbcc',
            defaults: { textColor: '#112233', textSize: 7 },
            profile: 'DSA',
            switchRotation: 90,
            stabRotation: 180,
            ghost: true,
            stepped: true,
            nub: true,
            decal: true,
            sm: ROTARY_ENCODER_SM,
        })
        expect(screen.getByLabelText<HTMLInputElement>('Height').disabled).toBe(true)
    })

    test('shrinks the whole key when its second size matches', () => {
        const { store } = setup([makeKey({ labels: ['A'] })])
        writeAndLeave('Width', '0.5')
        writeAndLeave('Height', '0.75')

        expect(serializeKle(makeKeyboard(store.keys))).toEqual([[{ w: 0.5, h: 0.75 }, 'A']])
        expect(getKeyboardBoundsU(store.keys)).toMatchObject({ width: 0.5, height: 0.75 })
    })

    test('keeps a different second size when the first size changes', () => {
        const { store } = setup([makeKey({ width: 1.25, height: 2, x2: -0.25, width2: 1.5, height2: 1 })])
        writeAndLeave('Width', '1')
        writeAndLeave('Height', '1.5')

        expect(store.keys[0]).toMatchObject({ width: 1, height: 1.5, x2: -0.25, width2: 1.5, height2: 1 })
    })

    test('edits one legend and clears one face only', () => {
        const { store } = setup([
            makeKey({ labels: ['A', 'B', null, null, null, null, null, null, null, 'F'], textColor: ['#ff0000'], textSize: [5] }),
        ])
        fireEvent.blur(screen.getByLabelText('Legend 0'))
        expect(store.commitCount).toBe(0)

        writeAndLeave('Legend 1', 'Z')
        expect(store.keys[0].labels.slice(0, 2)).toEqual(['A', 'Z'])
        expect(screen.getByRole('button', { name: 'Legend 0 color' })).toBeDefined()
        expect(screen.getByRole('combobox', { name: 'Legend 0 size' }).textContent).toBe('5')

        fireEvent.click(screen.getByRole('button', { name: 'Clear all, Top face' }))
        expect(store.keys[0].labels.filter(Boolean)).toEqual(['F'])
        expect([...store.keys[0].textColor, ...store.keys[0].textSize].filter(Boolean)).toEqual([])
    })

    test('shows three sections and mixed values for many keys', () => {
        const { store } = setup([
            makeKey(),
            makeKey({ x: 1, color: '#ff0000', defaults: { textColor: '#ffffff', textSize: 5 }, profile: 'DSA', ghost: true, switchRotation: 90 }),
            makeKey({ x: 2 }),
        ])
        expect(getTitles()).toEqual(['Appearance', 'Flags', 'Manufacturing'])
        expect(screen.getByText((_, element) => element?.getAttribute('data-slot') === 'count-text').textContent).toBe('3 keys')
        for (const label of ['Key color', 'Default text color', 'Profile'])
            expect(screen.getByLabelText<HTMLInputElement>(label).placeholder).toBe('mixed')
        for (const label of ['Default text size', 'Switch orientation'])
            expect(screen.getByLabelText<HTMLSelectElement>(label).selectedOptions[0].textContent).toBe('mixed')
        expect(screen.getByLabelText<HTMLSelectElement>('Stabilizer orientation').value).toBe('0')

        fireEvent.click(screen.getByRole('switch', { name: 'Ghost mixed' }))
        expect(store.keys.map((key) => key.ghost)).toEqual([true, true, true])
        expect(store.keys.map((key) => key.x)).toEqual([0, 1, 2])
    })

    test('previews a dragged color and commits it once', () => {
        const key = makeKey()
        const { store, onPreviewSelected } = setup([key])
        const picker = screen.getByLabelText<HTMLInputElement>('Key color picker')

        for (const value of ['#110000', '#220000', '#330000']) fireEvent.input(picker, { target: { value } })
        expect(store.commitCount).toBe(0)
        expect(onPreviewSelected.mock.calls.map(([updater]) => updater(key).color)).toEqual(['#110000', '#220000', '#330000'])

        fireEvent(picker, new Event('change', { bubbles: true }))
        expect(store.commitCount).toBe(1)
        expect(store.keys[0].color).toBe('#330000')
        expect(onPreviewSelected.mock.lastCall).toEqual([null])
    })
})
