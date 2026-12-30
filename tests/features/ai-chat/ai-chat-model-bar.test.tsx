import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { AiChatModelBar } from '@features/ai-chat/ai-chat-model-bar'

const MODELS = [
    { value: 'large', label: 'Large' },
    { value: 'small', label: 'Small' },
]
const REASONING = [
    { value: 'none', label: '추론 사용 안 함' },
    { value: 'high', label: 'high' },
]

const getSelect = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })

test('칸마다 이름이 있고 고른 값을 그 칸의 콜백으로 넘긴다', () => {
    const onModelChange = mock()
    const onReasoningChange = mock()
    render(
        <AiChatModelBar
            label='답변 설정'
            fields={[
                { id: 'model', label: '모델', value: 'large', options: MODELS, onValueChange: onModelChange },
                { id: 'reasoning', label: '추론 강도', value: 'none', options: REASONING, onValueChange: onReasoningChange },
            ]}
            end={<button type='button'>갱신</button>}
        />,
    )
    const group = screen.getByRole('group', { name: '답변 설정' })

    fireEvent.change(getSelect('추론 강도'), { target: { value: 'high' } })

    expect(getSelect('추론 강도').selectedOptions[0]?.textContent).toBe('추론 사용 안 함')
    expect([onModelChange.mock.calls, onReasoningChange.mock.calls]).toEqual([[], [['high']]])
    expect(group.lastElementChild?.textContent).toBe('갱신')
})

test('모델이 없으면 안내 문구가 보이고 막힌다', () => {
    render(
        <AiChatModelBar
            label='답변 설정'
            fields={[
                { id: 'model', label: '모델', value: '', options: [], placeholder: '모델이 없습니다', isDisabled: true, onValueChange: () => {} },
            ]}
        />,
    )

    expect(getSelect('모델').selectedOptions[0]?.textContent).toBe('모델이 없습니다')
    expect(getSelect('모델').disabled).toBe(true)
})

test('찾는 문구를 넘긴 칸은 찾아서 고르는 목록을 연다', async () => {
    const onValueChange = mock()
    render(
        <AiChatModelBar
            label='답변 설정'
            fields={[{ id: 'model', label: '모델', value: 'large', options: MODELS, searchPlaceholder: '모델 찾기', onValueChange }]}
        />,
    )
    fireEvent.click(screen.getByRole('combobox', { name: '모델' }))
    fireEvent.change(await screen.findByPlaceholderText('모델 찾기'), { target: { value: 'sma' } })
    fireEvent.click(screen.getByRole('option', { name: 'Small' }))

    expect(onValueChange).toHaveBeenCalledWith('small')
})
