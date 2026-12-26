import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { AiKeyForm } = await import('@features/rbms/ai-settings/ai-key-form')
const { AiModelSelect } = await import('@features/rbms/ai-settings/ai-model-select')
const { parseLimitInput } = await import('@features/rbms/ai-settings/parse-limit-input')

test.each([
    ['1,000', 1000],
    [' 5 ', 5],
    ['0', null],
    ['1001', null],
    ['1.5', null],
    ['-3', null],
    ['', null],
])('한도 %p 은 %p 로 읽는다', (text, expected) => {
    expect(parseLimitInput(text, { min: 1, max: 1000 })).toBe(expected)
})

test('키를 보내기 전에 입력칸을 비우고 앞뒤 공백을 뺀다', () => {
    const handleSubmit = mock()
    render(<AiKeyForm inputRef={createRef()} inputId='key' label='키' submitLabel='등록' isPending={false} onSubmitKey={handleSubmit} />)
    const input = screen.getByLabelText<HTMLInputElement>('키')
    input.value = '  sk-test-0123456789 '
    fireEvent.submit(input)

    expect(handleSubmit).toHaveBeenCalledWith('sk-test-0123456789')
    expect([input.value, input.type]).toEqual(['', 'password'])
})

test('공급자가 더 알려 주지 않는 모델도 고른 채로 보이고 형식을 지원하지 않는 모델은 막는다', () => {
    render(<AiModelSelect models={[{ id: 'new', label: 'New', structured: false }]} value='old' onValueChange={mock()} />)

    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: ko.pages.ai.modelSelect.label }).value).toBe('old')
    expect(screen.getByRole<HTMLOptionElement>('option', { name: `New · ${ko.pages.ai.modelSelect.unsupported}` }).disabled).toBe(true)
})
