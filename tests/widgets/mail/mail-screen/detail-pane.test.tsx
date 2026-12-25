import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, render, screen } from '@testing-library/react'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'
import type { MessageDetailProps } from '@widgets/mail/message-detail/message-detail.client'
import type { ReplySectionProps, ReplyState } from '@widgets/mail/reply-section/reply-section.client'

let detail: MessageDetailProps | null = null
let reply: ReplySectionProps | null = null

mock.module('@widgets/mail/message-detail/message-detail.client', () => ({
    MessageDetail: (props: MessageDetailProps) => {
        detail = props
        return null
    },
}))
mock.module('@widgets/mail/reply-section/reply-section.client', () => ({
    ReplySection: (props: ReplySectionProps) => {
        reply = props
        return null
    },
}))

const { DetailPane } = await import('@widgets/mail/mail-screen/detail-pane.client')

const renderPane = (props: Partial<Parameters<typeof DetailPane>[0]> = {}) => {
    const onReplyStateChange = mock<(value: ReplyState | null) => void>()
    render(<DetailPane messageId={5} replyState={null} onReplyStateChange={onReplyStateChange} {...props} />, { wrapper: MailIntlWrapper })
    return onReplyStateChange
}

beforeEach(() => {
    detail = null
    reply = null
})

describe('DetailPane', () => {
    it('상세를 이름 있는 section 으로 감싸고 받은 동작을 상세에 넘긴다', () => {
        const actions = { onBack: mock(), onCompose: mock(), onDeleted: mock() }
        renderPane({ isSinglePane: true, ...actions })

        expect(screen.getByRole('region', { name: 'Message details' })).toBeDefined()
        expect(detail).toMatchObject({ messageId: 5, isSinglePane: true, ...actions })
    })

    it('상세의 답장과 전달을 답장 상태로 바꿔 알린다', () => {
        const onReplyStateChange = renderPane()

        act(() => detail?.onReply(7))
        expect(onReplyStateChange).toHaveBeenLastCalledWith({ mode: 'reply', messageId: 7 })

        act(() => detail?.onForward(8))
        expect(onReplyStateChange).toHaveBeenLastCalledWith({ mode: 'forward', messageId: 8 })
    })

    it('답장의 기본 대상은 고른 메일이고, 대화가 알린 대상이 있으면 그 메일이다', () => {
        const replyState: ReplyState = { mode: 'reply', messageId: 5 }
        const onReplyStateChange = renderPane({ replyState })
        expect(reply).toMatchObject({ value: replyState, onChange: onReplyStateChange, defaultMessageId: 5 })

        act(() => detail?.onReplyTargetChange?.({ messageId: 9, fromAddress: 'last@example.com' }))
        expect(reply?.defaultMessageId).toBe(9)

        act(() => detail?.onReplyTargetChange?.(null))
        expect(reply?.defaultMessageId).toBe(5)
    })

    it('메일을 고르지 않았으면 답장 영역을 그리지 않는다', () => {
        renderPane({ messageId: undefined })

        expect(detail).not.toBeNull()
        expect(reply).toBeNull()
    })
})
