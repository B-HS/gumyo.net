import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { MAILBOX_QUERY_DEFAULTS, requestMailbox, requestMailboxPage } from '@entities/mailbox/mailbox-request'
import { mailboxFolderSchema, mailboxMessageSchema } from '@entities/mailbox/mailbox.schema'
import { ApiError } from '@shared/api/api-error'
import { createMailboxFolder, createMailboxMessage, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const REQUEST_TIMEOUT_MS = 30_000

afterEach(() => {
    mock.restore()
})

describe('메일 요청', () => {
    test('쿠키와 함께 보내고 봉투를 벗긴 값을 돌려준다', async () => {
        const calls = stubHub(() => createDataResponse([createMailboxFolder()]))

        expect(await requestMailbox('/folders', z.array(mailboxFolderSchema), { query: { accountId: 1 } })).toEqual([createMailboxFolder()])
        expect(calls[0]).toMatchObject({ method: 'GET', path: '/api/mail/folders?accountId=1', init: { credentials: 'include' } })
    })

    test('보내는 값은 JSON 으로, 파일은 폼 그대로 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(null))
        const form = new FormData()

        await requestMailbox('/sync', z.unknown(), { method: 'POST', body: { accountId: 1 } })
        await requestMailbox('/uploads', z.unknown(), { method: 'POST', body: form })
        expect(calls[0]?.body).toEqual({ accountId: 1 })
        expect(calls[0]?.headers.get('Content-Type')).toBe('application/json')
        expect(calls[1]?.init.body).toBe(form)
        expect(calls[1]?.headers.has('Content-Type')).toBe(false)
    })

    test('목록은 쪽 정보와 함께 읽는다', async () => {
        const page = createMailboxPage([createMailboxMessage()], { totalPages: 3 })
        const calls = stubHub(() => Response.json({ success: true, ...page }))

        expect(await requestMailboxPage('/messages', mailboxMessageSchema, { folderId: 1, isRead: false, page: 1 })).toEqual(page)
        expect(calls[0]?.path).toBe('/api/mail/messages?folderId=1&isRead=false&page=1')
    })

    test('30초 제한을 두고, 받은 신호가 있으면 그것을 쓴다', async () => {
        const timeout = spyOn(AbortSignal, 'timeout')
        const calls = stubHub(() => createDataResponse(null))
        const { signal } = new AbortController()

        await requestMailbox('/sync', z.unknown())
        expect(timeout.mock.calls).toEqual([[REQUEST_TIMEOUT_MS]])

        await requestMailbox('/sync', z.unknown(), { signal })
        expect(timeout).toHaveBeenCalledTimes(1)
        expect(calls[1]?.init.signal).toBe(signal)
    })

    test('서버가 알린 실패를 코드와 문장으로 던진다', async () => {
        stubHub(() => createErrorResponse(404, 'MAIL_FOLDER_NOT_FOUND', '폴더가 없다'))

        await expect(requestMailbox('/folders', z.unknown())).rejects.toMatchObject({
            code: 'MAIL_FOLDER_NOT_FOUND',
            message: '폴더가 없다',
            status: 404,
        })
    })
})

describe('조회의 공통값', () => {
    test('창에 돌아와도 다시 읽지 않는다', () => {
        expect(MAILBOX_QUERY_DEFAULTS.refetchOnWindowFocus).toBe(false)
    })

    test('세 번까지 다시 해 보고, 세션이 끝났으면 바로 멈춘다', () => {
        const { retry } = MAILBOX_QUERY_DEFAULTS

        expect([2, 3].map((failureCount) => retry(failureCount, new ApiError('NETWORK')))).toEqual([true, false])
        expect(retry(0, new ApiError('UNAUTHORIZED'))).toBe(false)
        expect(retry(0, new ApiError('MAIL_AUTH_FAILED', undefined, { status: 401 }))).toBe(true)
    })
})
