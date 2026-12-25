import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { TimeSelect } from '@shared/ui/time-select'

const LABELS = { hour: '시작 시', minute: '시작 분' }

const getPart = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })

test('시와 분을 따로 바꿔 HH:mm 으로 넘긴다', () => {
    const onChange = mock()
    render(<TimeSelect value='09:30' labels={LABELS} onChange={onChange} />)

    fireEvent.change(getPart(LABELS.hour), { target: { value: '18' } })
    fireEvent.change(getPart(LABELS.minute), { target: { value: '05' } })

    expect(onChange.mock.calls).toEqual([['18:30'], ['09:05']])
    expect([getPart(LABELS.hour).options.length, getPart(LABELS.minute).options.length]).toEqual([24, 60])
})

test('간격에 없는 분도 고른 값으로 남는다', () => {
    render(<TimeSelect value='09:07' minuteStep={15} labels={LABELS} onChange={() => {}} />)

    expect(getPart(LABELS.minute).value).toBe('07')
    expect(Array.from(getPart(LABELS.minute).options, ({ value }) => value)).toEqual(['00', '07', '15', '30', '45'])
})

test('비어 있으면 고르지 않은 쪽을 00 으로 채운다', () => {
    const onChange = mock()
    render(<TimeSelect value='' labels={LABELS} onChange={onChange} />)

    expect(getPart(LABELS.hour).value).toBe('')
    fireEvent.change(getPart(LABELS.hour), { target: { value: '07' } })

    expect(onChange.mock.calls).toEqual([['07:00']])
})

test('오류와 막힘이 두 상자에 함께 닿는다', () => {
    render(<TimeSelect value='09:30' labels={LABELS} isDisabled aria-invalid aria-describedby='time-error' onChange={() => {}} />)
    const parts = screen.getAllByRole('combobox')

    expect(parts.map((part) => part.getAttribute('aria-invalid'))).toEqual(['true', 'true'])
    expect(parts.map((part) => part.getAttribute('aria-describedby'))).toEqual(['time-error', 'time-error'])
    expect(parts.map((part) => part.hasAttribute('disabled'))).toEqual([true, true])
})
