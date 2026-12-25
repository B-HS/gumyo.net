import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { getMailUploadSummary, listMailUploads } from '@entities/gumyo/mail-upload/mail-upload.api'
import { useDeleteMailUpload } from '@entities/gumyo/mail-upload/mail-upload.query'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const PAGINATION = { page: 1, limit: 20, total: 1, totalPages: 1 }
const UPLOAD = {
    id: 3,
    userId: 'user-1',
    userEmail: 'user@example.com',
    filename: '견적서.pdf',
    sizeBytes: 2048,
    createdAt: '2026-12-25T00:30:00.000Z',
}

afterEach(() => {
    mock.restore()
})

describe('올린 첨부의 조회', () => {
    test('목록은 조건을 보내고 화면에 쓰는 값만 받는다', async () => {
        const calls = stubHub(() =>
            Response.json({ success: true, data: [{ ...UPLOAD, mimeType: 'application/pdf', isInline: false }], pagination: PAGINATION }),
        )

        expect(await listMailUploads({ q: '견적', olderThanDays: '30', sort: 'size', order: 'asc', page: 2 })).toEqual({
            data: [UPLOAD],
            pagination: PAGINATION,
        })
        expect(Object.fromEntries(new URL(calls[0]?.path ?? '', 'http://hub.test').searchParams)).toEqual({
            q: '견적',
            olderThanDays: '30',
            sort: 'size',
            order: 'asc',
            page: '2',
        })
    })

    test('합계는 거르는 조건만 보낸다', async () => {
        const calls = stubHub(() => createDataResponse({ count: 1, totalBytes: 2048 }))

        expect(await getMailUploadSummary({ olderThanDays: '30' })).toEqual({ count: 1, totalBytes: 2048 })
        expect(calls[0]?.path).toBe('/api/mail/admin/uploads/summary?olderThanDays=30')
    })
})

test.each([
    ['지우면', () => createDataResponse({ id: 3 }), true],
    ['이미 없는 첨부면', () => createErrorResponse(404, 'MAIL_UPLOAD_NOT_FOUND', 'Upload not found'), true],
    ['권한이 없으면', () => createErrorResponse(403, 'FORBIDDEN', 'Forbidden'), false],
])('%s 목록과 합계를 다시 읽을지 정한다', async (_name, respond, isReadAgain) => {
    const calls = stubHub(respond)
    const queryClient = new QueryClient()
    const keys = [CONSOLE_QUERY_KEY.MAIL_UPLOADS.LIST({}), CONSOLE_QUERY_KEY.MAIL_UPLOAD_SUMMARY.LIST({})]
    keys.forEach((queryKey) => queryClient.setQueryData(queryKey, {}))
    const { result } = renderHook(() => useDeleteMailUpload(), { wrapper: createQueryWrapper(queryClient) })

    act(() => result.current.mutate(3))
    await waitFor(() => expect(result.current.isPending).toBe(false))

    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual(['DELETE /api/mail/admin/uploads/3'])
    expect(keys.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)).toEqual(keys.map(() => isReadAgain))
})
