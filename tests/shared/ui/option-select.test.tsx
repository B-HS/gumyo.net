import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { OptionSelect } from '@shared/ui/option-select'

const OPTIONS = [
    { value: 'none', label: '연결하지 않음' },
    { value: 'spring', label: '봄 여행' },
    { value: 'winter', label: '겨울 여행', isDisabled: true },
] as const

const getSelect = () => screen.getByRole<HTMLSelectElement>('combobox', { name: '여행' })

test('고른 항목의 값을 넘기고 막힌 항목은 막힌 채로 보인다', () => {
    const onValueChange = mock()
    render(<OptionSelect aria-label='여행' options={OPTIONS} value='none' onValueChange={onValueChange} />)

    fireEvent.change(getSelect(), { target: { value: 'spring' } })

    expect(onValueChange.mock.calls).toEqual([['spring']])
    expect(Array.from(getSelect().options, ({ disabled }) => disabled)).toEqual([false, false, true])
})

test('고르기 전에는 첫 항목이 아니라 안내 문구가 보인다', () => {
    render(<OptionSelect aria-label='여행' options={OPTIONS} value='' placeholder='여행을 고르세요' onValueChange={() => {}} />)

    expect(getSelect().value).toBe('')
    expect(getSelect().selectedOptions[0]?.textContent).toBe('여행을 고르세요')
})

test('목록에 없는 값이면 첫 항목을 고른 것처럼 보이지 않는다', () => {
    const options: readonly { value: string; label: string }[] = OPTIONS
    render(<OptionSelect aria-label='여행' options={options} value='removed' onValueChange={() => {}} />)

    expect(getSelect().value).toBe('')
    expect(getSelect().options[0]?.hidden).toBe(true)
})
