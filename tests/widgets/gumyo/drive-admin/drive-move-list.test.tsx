import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ReactNode } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/drive/lifecycle-logs',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { driveFolderListSchema, driveMoveListSchema } = await import('@widgets/gumyo/drive-admin/drive-admin-query')
const { DriveFolderList } = await import('@widgets/gumyo/drive-admin/drive-folder-list.client')
const { DriveMoveList } = await import('@widgets/gumyo/drive-admin/drive-move-list.client')

const PERMISSIONS = { canListUsers: false, canOpenUsers: false }
const OWNER = { userId: 'user-1', userEmail: 'member@example.com', createdAt: '2026-12-25T01:00:00.000Z' }
const MOVE = { ...OWNER, id: 1, assetId: 7, originalName: '보고서.pdf', action: 'evict_l1', fromTier: 'L1', toTier: 'L3', reason: '30일 미접근' }
const UNKNOWN_MOVE = { ...MOVE, id: 2, originalName: '그림.png', action: 'replicate_l2' }
const FOLDER = {
    ...OWNER,
    id: 'folder-2',
    name: '2026',
    parentId: 'folder-1',
    path: [
        { id: 'folder-1', name: '문서' },
        { id: 'folder-2', name: '2026' },
    ],
    assetCount: 2,
    totalBytes: 4096,
}

const open = (data: readonly unknown[], list: ReactNode) => {
    const calls = stubHub(() => Response.json({ success: true, data, pagination: { page: 1, limit: 30, total: data.length, totalPages: 1 } }))
    render(<TooltipProvider>{list}</TooltipProvider>, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })
    return calls
}

const openMoves = (search: string, data: readonly unknown[]) =>
    open(data, <DriveMoveList query={parseListQuery(driveMoveListSchema, search)} {...PERMISSIONS} />)

afterEach(() => mock.restore())

test('파일, 동작, 한국의 하루로 거르고 파일 이름을 조건 줄에 보인다', async () => {
    const calls = openMoves('assetId=7&action=evict_l1&from=2026-12-01&to=2026-12-02', [MOVE])

    expect(await screen.findByText('파일: 보고서.pdf')).toBeTruthy()
    expect(Object.fromEntries(new URLSearchParams(calls[0]?.path.split('?')[1]))).toMatchObject({
        assetId: '7',
        action: 'evict_l1',
        from: '2026-12-01T00:00:00+09:00',
        to: '2026-12-02T23:59:59.999+09:00',
    })
    expect(screen.getByRole('link', { name: '기간 조건 빼기' }).getAttribute('href')).toBe('/admin/drive/lifecycle-logs?action=evict_l1&assetId=7')
})

test('모르는 동작은 원문을 보이고, 틀린 파일 번호는 없는 값으로 다룬다', async () => {
    openMoves('', [MOVE, UNKNOWN_MOVE])

    expect((await screen.findByText('보고서.pdf')).closest('tr')?.textContent).toContain('내리기')
    expect(screen.getByText('replicate_l2')).toBeTruthy()
    expect(['0', '1.5', 'abc', '2147483648'].map((id) => parseListQuery(driveMoveListSchema, `assetId=${id}`).assetId)).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
    ])
})

test('폴더의 경로는 그 폴더로 거른 파일 목록으로 간다', async () => {
    open([FOLDER], <DriveFolderList query={parseListQuery(driveFolderListSchema, 'q=20')} {...PERMISSIONS} />)

    const link = await screen.findByTitle('문서 / 2026')
    expect(link.textContent).toBe('문서 / 2026')
    expect(link.getAttribute('href')).toBe('/admin/drive/assets?folderId=folder-2')
})
