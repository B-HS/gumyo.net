import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/mail/uploads',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { OwnMailUploadList } = await import('@widgets/gumyo/own-mail-upload-list/own-mail-upload-list.client')

const UPLOAD = {
    id: 3,
    url: 'https://files.example.test/3',
    filename: '견적서.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    isInline: false,
    createdAt: '2026-12-25T01:00:00.000Z',
}

afterEach(() => mock.restore())

test('내가 올린 파일만 읽고, 이름을 누르면 새 탭에서 연다', async () => {
    const data = [UPLOAD, { ...UPLOAD, id: 4, filename: '로고.png', isInline: true }]
    const calls = stubHub(() => Response.json({ success: true, data, pagination: { page: 1, limit: 20, total: 2, totalPages: 1 } }))
    render(
        <TooltipProvider>
            <OwnMailUploadList query={{ page: 1 }} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

    const link = await screen.findByRole('link', { name: /견적서\.pdf/ })
    expect([link.getAttribute('href'), link.getAttribute('target')]).toEqual([UPLOAD.url, '_blank'])
    expect(screen.getByText('본문 그림')).toBeDefined()
    expect(calls.map(({ path }) => path)).toEqual(['/api/mail/uploads?page=1'])
})
