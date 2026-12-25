import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { AiEmpty } from '@features/mail/ai-messages/ai-empty'
import { AiMessages } from '@features/mail/ai-messages/ai-messages'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

type AiMessagesProps = ComponentProps<typeof AiMessages>

const QUESTION = { role: 'user', content: 'question' } as const
const ANSWER = { role: 'assistant', content: 'answer' } as const
const EMPTY_ANSWER = { role: 'assistant', content: '' } as const

const renderMessages = (props: Partial<AiMessagesProps> = {}) =>
    render(<AiMessages turns={[QUESTION, ANSWER]} isStreaming={false} error={null} onRetry={mock()} {...props} />, { wrapper: MailIntlWrapper })

const findRole = (text: string) => screen.getByText(text).closest('[data-slot="bubble"]')?.getAttribute('data-role')

afterEach(() => mock.restore())

describe('AiMessages', () => {
    test('답변을 기다리는 동안에만 생성 중 표시를 보인다', () => {
        const { unmount } = renderMessages({ turns: [QUESTION, EMPTY_ANSWER], isStreaming: true })
        expect(screen.queryByRole('status', { name: 'Generating response' })).not.toBeNull()
        unmount()

        renderMessages({ turns: [QUESTION, EMPTY_ANSWER] })
        expect(screen.queryByRole('status', { name: 'Generating response' })).toBeNull()
    })

    test('질문과 답변을 다른 말풍선으로 보인다', () => {
        renderMessages()
        expect([findRole('question'), findRole('answer')]).toEqual(['user', 'assistant'])
    })

    test('다시 생성은 할 수 있을 때 마지막 답변에만 보인다', () => {
        const onRegenerate = mock()
        const { unmount } = renderMessages()
        expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeNull()
        expect(screen.queryByRole('button', { name: 'Regenerate' })).toBeNull()
        unmount()

        renderMessages({ turns: [QUESTION, ANSWER, QUESTION, { ...ANSWER, content: 'second' }], onRegenerate })
        expect(screen.getAllByRole('button', { name: 'Copy' }).length).toBe(2)
        fireEvent.click(screen.getByRole('button', { name: 'Regenerate' }))
        expect(onRegenerate).toHaveBeenCalledTimes(1)
    })

    test('답변을 받는 동안에는 동작을 숨긴다', () => {
        renderMessages({ isStreaming: true, onRegenerate: mock() })
        expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
        expect(screen.queryByRole('button', { name: 'Regenerate' })).toBeNull()
    })

    test('복사에 성공했을 때만 복사됨을 보인다', async () => {
        const writeText = spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'))
        renderMessages()
        fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
        await Promise.resolve()
        expect(screen.queryByRole('button', { name: 'Copied' })).toBeNull()

        writeText.mockResolvedValueOnce(undefined)
        fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Copied' })).not.toBeNull())
        expect(writeText).toHaveBeenLastCalledWith('answer')
    })

    test('오류를 알리고 다시 시도할 수 있다', () => {
        const onRetry = mock()
        renderMessages({ turns: [QUESTION], error: 'Request failed', onRetry })
        expect(screen.getByRole('alert').textContent).toContain('Request failed')
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
        expect(onRetry).toHaveBeenCalledTimes(1)
    })
})

describe('AiEmpty', () => {
    test('읽을 메일이 있을 때만 제안을 보이고 누르면 그 글을 넘긴다', () => {
        const onSelectSuggestion = mock()
        const { rerender } = render(<AiEmpty hasContext={false} onSelectSuggestion={onSelectSuggestion} />, { wrapper: MailIntlWrapper })
        expect(screen.queryAllByRole('button')).toEqual([])
        expect(screen.queryByText('Select a mail or folder first.')).not.toBeNull()

        rerender(<AiEmpty hasContext onSelectSuggestion={onSelectSuggestion} />)
        expect(screen.getAllByRole('button').length).toBe(4)
        fireEvent.click(screen.getByRole('button', { name: 'Draft a reply' }))
        expect(onSelectSuggestion).toHaveBeenCalledWith('Draft a reply')
    })
})
