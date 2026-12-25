import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/mail/uploads',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { mailUploadListSchema } = await import('@widgets/gumyo/mail-upload-list/mail-upload-list-query')
const { MailUploadList } = await import('@widgets/gumyo/mail-upload-list/mail-upload-list.client')

const UPLOAD = {
    id: 3,
    userId: 'user-1',
    userEmail: 'member@example.com',
    filename: '견적서.pdf',
    sizeBytes: 2048,
    createdAt: '2026-12-25T01:00:00.000Z',
}

const readUploads = ({ path }: HubCall) =>
    path.includes('/summary')
        ? createDataResponse({ count: 1, totalBytes: 2048 })
        : Response.json({ success: true, data: [UPLOAD], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })

const openList = async (search = '', { canDelete = true, remove = () => createDataResponse({ id: UPLOAD.id }) } = {}) => {
    const calls = stubHub((call: HubCall) => (call.method === 'DELETE' ? remove() : readUploads(call)))
    render(
        <TooltipProvider>
            <MailUploadList query={parseListQuery(mailUploadListSchema, search)} canDelete={canDelete} canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(UPLOAD.filename)
    return calls
}

const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

afterEach(() => mock.restore())

test('30일이 지난 것만 거르고 전체 수와 합계 용량을 보인다', async () => {
    const calls = await openList('olderThanDays=30')

    expect(calls.every(({ path }) => path.includes('olderThanDays=30'))).toBe(true)
    expect(screen.getByRole('link', { name: '올린 시각 조건 빼기' })).toBeTruthy()
    expect(await screen.findByText('합계 2.0 KB')).toBeTruthy()
})

test('삭제는 이름, 올린 사람, 크기를 보이고 확인한 뒤에만 보낸다', async () => {
    const calls = await openList()
    const listDeletes = () => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

    fireEvent.click(screen.getByRole('button', { name: '견적서.pdf 삭제' }))
    const text = screen.getByRole('alertdialog').textContent
    expect(['견적서.pdf', 'member@example.com', '2.0 KB', '작성 중인 메일의 첨부가 빠질 수 있습니다.'].every((word) => text.includes(word))).toBe(
        true,
    )
    press('취소')
    expect(listDeletes()).toEqual([])

    fireEvent.click(screen.getByRole('button', { name: '견적서.pdf 삭제' }))
    press('삭제')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('첨부를 삭제했습니다.'))
    expect(listDeletes()).toEqual(['/api/mail/admin/uploads/3'])
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
})

test('삭제가 실패하면 창을 그대로 두고, 이미 없는 첨부면 닫는다', async () => {
    const replies = [createErrorResponse(500, 'INTERNAL_SERVER_ERROR', 'down'), createErrorResponse(404, 'MAIL_UPLOAD_NOT_FOUND', 'missing')]
    await openList('', { remove: () => replies.shift() ?? createDataResponse({ id: UPLOAD.id }) })

    fireEvent.click(screen.getByRole('button', { name: '견적서.pdf 삭제' }))
    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('첨부를 삭제하지 못했습니다.'))
    await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' }).hasAttribute('aria-busy')).toBe(false))

    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('이미 없는 항목입니다.'))
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
})

test('지울 권한이 없으면 삭제가 없다', async () => {
    await openList('', { canDelete: false })
    expect(screen.queryByRole('button', { name: '견적서.pdf 삭제' })).toBeNull()
})
