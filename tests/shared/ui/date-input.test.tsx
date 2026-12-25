import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { DateInput } from '@shared/ui/date-input'

const DAY_NAME = /12월 31일/

test('고른 날을 이름에 넣고 새로 고른 날은 YYYY-MM-DD 로 넘긴다', () => {
    const onChange = mock()
    render(<DateInput id='start' ariaLabel='시작일' value='2026-12-25' onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: '시작일, 2026.12.25' }))
    fireEvent.click(screen.getByRole('gridcell', { name: DAY_NAME }))

    expect(onChange.mock.calls).toEqual([['2026-12-31']])
})

test('비우기 버튼은 비울 수 있는 칸에만 있고 값이 없으면 막힌다', () => {
    const onClear = mock()
    const props = { ariaLabel: '시작일', clearLabel: '시작일 비우기', onChange: () => {}, onClear }
    const { rerender } = render(<DateInput {...props} value='2026-12-25' />)
    const clearButton = screen.getByRole('button', { name: '시작일 비우기' })

    fireEvent.click(clearButton)
    expect(onClear).toHaveBeenCalledTimes(1)

    rerender(<DateInput {...props} value={null} />)
    expect(clearButton.hasAttribute('disabled')).toBe(true)

    rerender(<DateInput ariaLabel='시작일' value={null} onChange={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
})

test('입력칸의 글자를 지우고 떠나면 값을 비운다', () => {
    const onClear = mock()
    render(<DateInput ariaLabel='시작일' clearLabel='비우기' value='2026-12-25' onChange={() => {}} onClear={onClear} />)
    fireEvent.click(screen.getByRole('button', { name: '시작일, 2026.12.25' }))
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.blur(input)

    expect(onClear).toHaveBeenCalledTimes(1)
})

test('처리 중에는 날짜 버튼과 비우기 버튼이 함께 막힌다', () => {
    render(<DateInput ariaLabel='시작일' clearLabel='비우기' value='2026-12-25' disabled onChange={() => {}} onClear={() => {}} />)

    expect(screen.getAllByRole('button').map((button) => button.hasAttribute('disabled'))).toEqual([true, true])
})
