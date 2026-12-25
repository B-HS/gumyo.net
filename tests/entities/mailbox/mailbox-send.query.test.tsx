import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { useForwardMail, useReplyMail, useSendMail } from '@entities/mailbox/mailbox-send.query'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const { FOLDERS, MESSAGES } = QUERY_KEY.MAILBOX
const CACHED_KEYS = [MESSAGES.LIST({ folderId: 1 }), FOLDERS.LIST(1)]
const TO = [{ name: 'Test', address: 'test@example.com' }]
const NEW_MAIL = { accountId: 1, to: TO, subject: 'Test', bodyHtml: '<p>Hello</p>' }
const REPLY = { bodyHtml: '<p>Reply</p>', attachmentIds: [3] }

let queryClient: QueryClient

const useMailSending = () => ({ send: useSendMail(), reply: useReplyMail(), forward: useForwardMail() })

const render = () => renderHook(useMailSending, { wrapper: createQueryWrapper(queryClient) }).result

const seedCache = () => CACHED_KEYS.forEach((queryKey) => queryClient.setQueryData(queryKey, []))

const readInvalidated = () => CACHED_KEYS.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)

beforeEach(() => {
    queryClient = new QueryClient()
})

afterEach(() => {
    mock.restore()
})

test('보내기, 답장, 전달은 정한 주소로 보내고 메일과 폴더를 다시 읽게 한다', async () => {
    const calls = stubHub(() => createDataResponse({ messageId: 'msg-1' }))
    const result = render()

    const sendings = [
        async () => result.current.send.mutateAsync(NEW_MAIL),
        async () => result.current.reply.mutateAsync({ messageId: 7, params: REPLY }),
        async () => result.current.forward.mutateAsync({ messageId: 7, params: { to: TO } }),
    ]
    for (const send of sendings) {
        seedCache()
        expect(await act(send)).toEqual({ messageId: 'msg-1' })
        expect(readInvalidated()).toEqual([true, true])
    }

    expect(calls.map(({ method, path, body }) => ({ method, path, body }))).toEqual([
        { method: 'POST', path: '/api/mail/messages/send', body: NEW_MAIL },
        { method: 'POST', path: '/api/mail/messages/7/reply', body: REPLY },
        { method: 'POST', path: '/api/mail/messages/7/forward', body: { to: TO } },
    ])
})

test('보내지 못하면 한 번만 시도하고 오류를 넘긴다', async () => {
    const calls = stubHub(() => createErrorResponse(502, 'MAIL_SEND_FAILED', 'Not sent'))
    seedCache()
    const result = render()

    await act(async () => {
        await expect(result.current.send.mutateAsync(NEW_MAIL)).rejects.toMatchObject({ code: 'MAIL_SEND_FAILED' })
    })
    expect(calls).toHaveLength(1)
    expect(readInvalidated()).toEqual([false, false])
})
