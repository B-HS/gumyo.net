import { afterEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { createMailboxAttachmentUrl, fetchMailboxAttachment } from '@entities/mailbox/mailbox-attachment.api'
import { useDeleteMailUpload, useUploadMailFile } from '@entities/mailbox/mailbox-upload.query'
import { getHubUrl } from '@shared/api/hub-url'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMailboxUpload } from '@tests/support/mail/create-mailbox-data'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

notifyManager.setScheduler(queueMicrotask)

const ATTACHMENT = { messageId: 3, attachmentId: 9 }
const ATTACHMENT_PATH = '/api/mail/messages/3/attachments/9'

const render = <Result,>(hook: () => Result) => renderHook(hook, { wrapper: createQueryWrapper(new QueryClient()) }).result

afterEach(() => {
    mock.restore()
})

describe('파일 올리기', () => {
    test.each([true, false])('파일과 본문 그림인지(%p)를 새 이름과 옛 이름으로 함께 보낸다', async (isInline) => {
        const upload = createMailboxUpload({ isInline })
        const calls = stubHub(() => createDataResponse(upload))
        const result = render(() => useUploadMailFile())
        const file = new File(['content'], 'photo.png', { type: 'image/png' })

        expect(await act(async () => result.current.mutateAsync({ file, isInline }))).toEqual(upload)
        expect(calls[0]).toMatchObject({ method: 'POST', path: '/api/mail/uploads' })

        const form = calls[0]?.init.body
        if (!(form instanceof FormData)) throw new Error('폼으로 보내지 않았다')
        expect(form.get('file')).toMatchObject({ name: 'photo.png', type: 'image/png' })
        expect([form.get('inline'), form.get('isInline')]).toEqual([String(isInline), String(isInline)])
    })

    test('올린 파일을 지운다', async () => {
        const calls = stubHub(() => createDataResponse({ deleted: true }))
        const result = render(() => useDeleteMailUpload())

        await act(async () => result.current.mutateAsync(5))
        expect(calls[0]).toMatchObject({ method: 'DELETE', path: '/api/mail/uploads/5' })
    })
})

describe('첨부 받기', () => {
    test('메일과 첨부의 번호로 주소를 만든다', () => {
        expect(createMailboxAttachmentUrl(ATTACHMENT)).toBe(`${getHubUrl()}${ATTACHMENT_PATH}`)
    })

    test('쿠키와 함께 받아 파일의 내용을 돌려준다', async () => {
        const calls = stubHub(() => new Response('content', { headers: { 'Content-Type': 'application/pdf' } }))
        const { signal } = new AbortController()
        const blob = await fetchMailboxAttachment(ATTACHMENT, signal)

        expect(await blob.text()).toBe('content')
        expect(blob.type).toBe('application/pdf')
        expect(calls[0]).toMatchObject({ path: ATTACHMENT_PATH, init: { credentials: 'include' } })
        expect(calls[0]?.init.signal).toBe(signal)
    })

    test('받지 못하면 서버의 코드를 던진다', async () => {
        stubHub(() => createErrorResponse(404, 'MAIL_ATTACHMENT_NOT_FOUND', 'Not found'))

        await expect(fetchMailboxAttachment(ATTACHMENT)).rejects.toMatchObject({ code: 'MAIL_ATTACHMENT_NOT_FOUND', status: 404 })
    })
})
