import { expect, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { CopyField } from '@features/gumyo/copy-field/copy-field.client'

const LABEL = 'ICS 주소'
const VALUE = 'https://example.com/sample.ics'

const writeText = spyOn(navigator.clipboard, 'writeText')
const getValue = () => screen.getByRole<HTMLInputElement>('textbox', { name: LABEL }).value

test('가린 채로 복사한다', async () => {
    writeText.mockResolvedValueOnce(undefined)
    const { container } = render(<CopyField label={LABEL} value={VALUE} />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: `${LABEL} 복사` })))

    expect(writeText).toHaveBeenLastCalledWith(VALUE)
    expect([getValue().includes(VALUE), container.innerHTML.includes(VALUE)]).toEqual([false, false])
})

test('보기를 누르면 보이고 값이 바뀌면 다시 가린다', () => {
    const { rerender } = render(<CopyField label={LABEL} value={VALUE} />)
    fireEvent.click(screen.getByRole('button', { name: `${LABEL} 보기` }))
    expect(getValue()).toBe(VALUE)

    rerender(<CopyField label={LABEL} value='https://example.com/new.ics' />)
    expect(getValue()).not.toContain('example.com')
    expect(screen.getByRole('button', { name: `${LABEL} 보기` })).toBeDefined()
})
