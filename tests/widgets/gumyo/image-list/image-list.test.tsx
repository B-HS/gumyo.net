import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const [refresh, replace] = [mock(), mock()]

mock.module('next/navigation', () => ({
    usePathname: () => '/admin/blog/images',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push: mock(), replace, refresh }),
}))

const { showError, showSuccess } = setUpFakeToast()

const getAdminBlogImageList = mock()
mock.module('@entities/blog-image/blog-image-admin', () => ({ getAdminBlogImageList }))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { ImageList } = await import('@widgets/gumyo/image-list/image-list')
const { imageListSchema } = await import('@widgets/gumyo/image-list/image-list-query')

const UNUSED = {
    id: 'image-1',
    r2Key: 'blog/free.webp',
    url: 'https://image.test/free.webp',
    mimeType: 'image/webp',
    sizeBytes: 2048,
    width: 640,
    height: 480,
    createdAt: '2026-01-01T00:00:00.000Z',
    bucket: 'pictures',
    uploadedBy: { id: 'user-1', email: 'writer@example.com' },
    usedBy: { posts: [], messageCount: 0 },
}
const USED = {
    ...UNUSED,
    id: 'image-2',
    r2Key: 'blog/used.webp',
    uploadedBy: { id: 'user-1', email: null },
    usedBy: {
        posts: [
            { postId: 7, title: '첫 글', isDraft: false },
            { postId: 8, title: '고치는 글', isDraft: true },
        ],
        messageCount: 1,
    },
}

const renderList = async (search = '', access = { canDelete: true, canOpenUsers: true }) => {
    getAdminBlogImageList.mockResolvedValueOnce({ data: [UNUSED, USED], pagination: { page: 1, limit: 20, total: 2, totalPages: 1 } })
    const list = await ImageList({ query: parseListQuery(imageListSchema, search), ...access })
    return render(<TooltipProvider>{list}</TooltipProvider>, { wrapper: createQueryWrapper(new QueryClient()) })
}

const askDelete = async (name: string) => {
    await renderList('view=table')
    fireEvent.click(screen.getByRole('button', { name: `${name} 삭제` }))
    return within(screen.getByRole('alertdialog'))
}

beforeEach(() => {
    refresh.mockClear()
    replace.mockClear()
})

afterEach(() => mock.restore())

test('주소의 조건으로 읽고, 보기를 바꾸는 링크가 조건과 쪽을 지킨다', async () => {
    await renderList('q=a&usage=post&view=wrong')

    expect(getAdminBlogImageList).toHaveBeenLastCalledWith({ page: 1, q: 'a', usage: 'post' })
    expect(screen.getByRole('button', { name: 'free.webp 크게 보기' })).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByRole('link', { name: '표' }).getAttribute('href')).toBe('/admin/blog/images?q=a&usage=post&view=table')
    expect(screen.getByRole('link', { name: '쓰임 조건 빼기' }).getAttribute('href')).toBe('/admin/blog/images?q=a')
})

test('누르면 그 이미지를 크게 본다', async () => {
    await renderList()
    fireEvent.click(screen.getByRole('button', { name: 'used.webp 크게 보기' }))

    expect(within(screen.getByRole('dialog')).getByText('2 / 2')).toBeTruthy()
})

test('빠른 보기에서 작업본만 쓰는 글은 편집 주소로, 나머지는 글 주소로 간다', async () => {
    await renderList('view=table')
    fireEvent.click(screen.getByRole('button', { name: 'used.webp 빠른 보기' }))

    const panel = within(screen.getByRole('dialog'))
    expect(panel.getByRole('link', { name: /^첫 글/ }).getAttribute('href')).toEndWith('/article/7')
    expect(panel.getByRole('link', { name: /^고치는 글/ }).getAttribute('href')).toEndWith('/edit/8')
    expect(panel.getByText('blog/used.webp')).toBeTruthy()
})

test('권한이 없으면 삭제와 사용자 링크가 없다', async () => {
    await renderList('view=table', { canDelete: false, canOpenUsers: false })

    expect(screen.getByText('writer@example.com')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'writer@example.com' })).toBeNull()
    expect(screen.queryByRole('button', { name: /삭제/ })).toBeNull()
})

test('쓰는 곳이 없으면 강제 없이 지우고 목록을 다시 읽는다', async () => {
    const dialog = await askDelete('free.webp')
    const calls = stubHub(() => createDataResponse({ id: UNUSED.id }))
    expect(dialog.queryByRole('checkbox')).toBeNull()
    fireEvent.click(dialog.getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(showSuccess).toHaveBeenCalled())
    expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual(['DELETE /api/blog/admin/images/image-1'])
    expect(refresh).toHaveBeenCalledTimes(1)
})

test('쓰는 곳이 있으면 따로 고르기 전에는 지우지 않는다', async () => {
    const dialog = await askDelete('used.webp')
    const calls = stubHub(() => createDataResponse({ id: USED.id }))
    expect(dialog.getByRole('list', { name: '쓰는 곳' }).textContent).toBe('첫 글고치는 글 (작업본)기록 1개')

    fireEvent.click(dialog.getByRole('button', { name: '삭제' }))
    expect(await dialog.findByText('쓰는 곳이 있어도 지우려면 고르세요.')).toBeTruthy()
    expect(calls).toHaveLength(0)

    fireEvent.click(dialog.getByRole('checkbox', { name: '그래도 삭제' }))
    fireEvent.click(await dialog.findByRole('button', { name: '삭제' }))
    await waitFor(() => expect(calls.map(({ path }) => path)).toEqual(['/api/blog/admin/images/image-2?force=true']))
})

test('그 사이에 쓰게 된 이미지는 지우지 않고 알린 뒤 목록을 다시 읽는다', async () => {
    const dialog = await askDelete('free.webp')
    stubHub(() => createErrorResponse(409, 'BLOG_IMAGE_IN_USE', 'in use'))
    fireEvent.click(dialog.getByRole('button', { name: '삭제' }))

    await waitFor(() => expect(showError).toHaveBeenCalledWith('그 사이에 쓰는 곳이 생겨 지우지 않았습니다. 다시 확인하세요.'))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(showSuccess).not.toHaveBeenCalled()
})
