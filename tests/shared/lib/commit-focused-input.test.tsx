import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { commitFocusedInput } from '@shared/lib/commit-focused-input'
import { DateInput } from '@shared/ui/date-input'

const CASES: { text: string; isAccepted: boolean; calls: string[][] }[] = [
    { text: '2026.1.5', isAccepted: true, calls: [['2026-01-05']] },
    { text: '2026.13.40', isAccepted: false, calls: [] },
]

test.each(CASES)('치던 날짜 $text 를 확정하고 초점을 돌려준다', ({ text, isAccepted, calls }) => {
    const onChange = mock()
    render(<DateInput ariaLabel='시작일' value='2026-12-25' onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: '시작일, 2026.12.25' }))
    const input = screen.getByRole('textbox')
    act(() => input.focus())
    fireEvent.change(input, { target: { value: text } })

    const commit = mock(commitFocusedInput)
    act(() => void commit())

    expect(commit.mock.results).toEqual([{ type: 'return', value: isAccepted }])
    expect(onChange.mock.calls).toEqual(calls)
    expect(document.activeElement === input).toBe(true)
})
