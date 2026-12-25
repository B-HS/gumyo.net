import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { BadgeEditorForm } from '@features/badge/badge-editor/badge-editor-form'
import type { BadgeChanges } from '@features/badge/badge-editor/use-badge-form'

const BADGE = createBadgeWithId('one', 'ts', 250)

const Sample: FC<{ initialBadge: Badge; onChange: (changes: BadgeChanges) => void }> = ({ initialBadge, onChange }) => {
    const [badge, setBadge] = useState(initialBadge)

    const handleChange = (changes: BadgeChanges) => {
        onChange(changes)
        setBadge((current) => ({ ...current, ...changes }))
    }

    return (
        <TooltipProvider>
            <BadgeEditorForm badge={badge} onChange={handleChange} />
        </TooltipProvider>
    )
}

const toggle = () => act(async () => fireEvent.click(screen.getByRole('button', { name: /^Advanced/ })))

const renderOpened = async (changes: BadgeChanges = {}) => {
    const onChange = mock()
    render(<Sample initialBadge={{ ...BADGE, ...changes }} onChange={onChange} />)
    await toggle()

    return onChange
}

const getInput = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const write = (label: string, value: string) => act(async () => fireEvent.change(getInput(label), { target: { value } }))

test('시안에 없던 옛 설정을 모두 고칠 수 있다', async () => {
    const onChange = await renderOpened({ fontWeight: 600 })

    await write('Font size', '20')
    await write('Font size', '')
    await write('Icon', '')
    await write('Icon size', '30')
    await write('Icon URL', 'https://example.com/icon.svg')
    await write('Background hex', '#ABC')
    fireEvent.blur(getInput('Background hex'))
    await write('Text hex', '#123456')
    fireEvent.blur(getInput('Text hex'))
    await write('Tailwind classes', 'shadow-md')
    await write('Custom CSS (JSON)', '{"opacity": 0.9}')

    expect(onChange.mock.calls).toEqual([
        [{ fontSize: 20 }],
        [{ fontSize: null }],
        [{ icon: '' }],
        [{ iconSize: 30 }],
        [{ iconUrl: 'https://example.com/icon.svg' }],
        [{ backgroundColor: '#aabbcc' }],
        [{ color: '#123456' }],
        [{ tailwind: 'shadow-md' }],
        [{ css: '{"opacity": 0.9}' }],
    ])
})

test('Google Fonts 가 있을 때 같은 Font 를 골라도 그 글꼴로 돌아간다', async () => {
    const onChange = await renderOpened({ font: 'Inter', googleFont: 'Roboto', fontWeight: 600 })
    expect(getInput('Font').value).toBe('')

    await write('Font', 'Inter')
    expect(onChange.mock.calls).toEqual([[{ font: 'Inter', googleFont: '', fontWeight: 600 }]])
    expect(getInput('Google Fonts').value).toBe('')
    expect(getInput('Font').value).toBe('Inter')
})

test('고른 글꼴에 없는 굵기는 가장 가까운 굵기로 바꾼다', async () => {
    const onChange = await renderOpened({ font: 'Inter', fontWeight: 900 })

    await write('Font', 'JetBrains Mono')
    await write('Google Fonts', 'Roboto')
    await write('Weight', '900')
    await write('Google Fonts', '')

    expect(onChange.mock.calls).toEqual([
        [{ font: 'JetBrains Mono', googleFont: '', fontWeight: 800 }],
        [{ googleFont: 'Roboto', fontWeight: 800 }],
        [{ fontWeight: 900 }],
        [{ googleFont: '', fontWeight: 800 }],
    ])
    expect(getInput('Weight').value).toBe('800')
})

test('틀린 값은 저장하지 않고 접어도 알리며 다시 펴면 그대로 있다', async () => {
    const onChange = await renderOpened()

    await write('Google Fonts', '나눔고딕')
    await write('Font size', '7')
    await write('Icon size', '501')
    await write('Icon URL', 'icon.svg')
    await write('Custom CSS (JSON)', '{')
    expect(screen.getAllByRole('alert')).toHaveLength(5)
    expect(onChange).not.toHaveBeenCalled()

    await toggle()
    screen.getByRole('button', { name: 'Advanced 5 fields need fixing', expanded: false })
    expect(screen.queryByLabelText('Font size')).toBeNull()

    await toggle()
    expect(getInput('Font size').value).toBe('7')
    expect(getInput('Custom CSS (JSON)').value).toBe('{')
    expect(getInput('Custom CSS (JSON)').getAttribute('aria-invalid')).toBe('true')
})
