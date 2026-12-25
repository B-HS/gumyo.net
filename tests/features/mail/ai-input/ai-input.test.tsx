import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AiInput, type AiInputProps } from '@features/mail/ai-input/ai-input'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const QUESTION = 'hello'

const renderInput = (props: Partial<AiInputProps> = {}) => {
    const onSend = mock<AiInputProps['onSend']>(async () => true)
    const onStop = mock()
    render(<AiInput onSend={onSend} onStop={onStop} isStreaming={false} isDisabled={false} {...props} />, { wrapper: MailIntlWrapper })
    return { onSend, onStop }
}

const getInput = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Ask about your mail' })
const getSendButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Send' })
const typeQuestion = () => fireEvent.change(getInput(), { target: { value: QUESTION } })

afterEach(cleanup)

describe('AI 질문 입력', () => {
    test('글이 없거나 빈칸뿐이면 보내지 못한다', () => {
        const { onSend } = renderInput()
        expect(getSendButton().disabled).toBe(true)

        fireEvent.change(getInput(), { target: { value: '   ' } })
        expect(getSendButton().disabled).toBe(true)
        fireEvent.keyDown(getInput(), { key: 'Enter' })
        expect(onSend).not.toHaveBeenCalled()
    })

    test('답변을 받는 중에는 중지 버튼만 있고 Enter 로 보내지 않는다', () => {
        const { onSend, onStop } = renderInput({ isStreaming: true })
        expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()

        typeQuestion()
        fireEvent.keyDown(getInput(), { key: 'Enter' })
        expect(onSend).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
        expect(onStop).toHaveBeenCalledTimes(1)
    })

    test('막혀 있으면 입력할 수 없다', () => {
        renderInput({ isDisabled: true })
        expect(getInput().disabled).toBe(true)
    })

    test('보내면 입력을 비운다', async () => {
        const { onSend } = renderInput()
        typeQuestion()
        fireEvent.click(getSendButton())

        await waitFor(() => expect(onSend).toHaveBeenCalledWith(QUESTION))
        expect(getInput().value).toBe('')
    })

    test('보내지 못하면 쓴 글을 되돌린다', async () => {
        const onSend = mock(async () => false)
        renderInput({ onSend })
        typeQuestion()
        fireEvent.click(getSendButton())

        await waitFor(() => expect(getInput().value).toBe(QUESTION))
        expect(onSend).toHaveBeenCalledTimes(1)
    })

    test('Enter 는 보내고 Shift+Enter 와 글자를 조합하는 중의 Enter 는 보내지 않는다', async () => {
        const { onSend } = renderInput()
        typeQuestion()

        fireEvent.keyDown(getInput(), { key: 'Enter', shiftKey: true })
        fireEvent.keyDown(getInput(), { key: 'Enter', isComposing: true })
        fireEvent.keyDown(getInput(), { key: 'Enter', keyCode: 229 })
        expect(onSend).not.toHaveBeenCalled()

        fireEvent.keyDown(getInput(), { key: 'Enter' })
        await waitFor(() => expect(onSend).toHaveBeenCalledWith(QUESTION))
    })

    test('읽는 범위를 넘기면 입력 위에 보인다', () => {
        renderInput({ contextSlot: <span>Thread (3)</span> })
        expect(screen.getByText('Thread (3)')).toBeDefined()
    })
})
