import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { AdminPostListItem } from '@entities/post/post-admin.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { POST } from '@tests/support/post-fixture'

const [replace, getAdminPostList, updatePostFlagsAction, setPostPublishedAction] = [mock(), mock(), mock(), mock()]

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/blog/posts',
    useRouter: () => ({ push: mock(), replace, refresh: mock() }),
}))
mock.module('@entities/post/post-admin', () => ({
    getAdminPostList,
    getAdminPostCounts: async () => ({ published: 3, scheduled: 1, draft: 2, hidden: 0, revising: 1 }),
}))
mock.module('@entities/category/category', () => ({
    getAdminCategoryList: async () => [{ categoryId: 5, category: '개발', isHide: false, postCount: 1, totalPostCount: 1 }],
}))
mock.module('@entities/tag/tag', () => ({ getAdminTagList: async () => [{ tagId: 3, tag: 'bun', postCount: 1 }] }))
mock.module('@entities/post/post.action', () => ({ updatePostFlagsAction, setPostPublishedAction, deletePostAction: mock() }))
setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { postListSchema } = await import('@widgets/gumyo/post-list/post-list-query')
const { PostList } = await import('@widgets/gumyo/post-list/post-list')

const DRAFT: AdminPostListItem = { ...POST, postId: 8, title: '', status: 'draft', isPublished: false, isHide: true, publishedAt: null }
const REVISED: AdminPostListItem = { ...POST, hasDraft: true, isNotice: true, isComment: false, revision: 'r1' }

const openList = async (search = '', { canManage = true, totalPages = 3 } = {}) => {
    getAdminPostList.mockResolvedValue({ data: [REVISED, DRAFT], pagination: { page: 1, limit: 20, total: 42, totalPages } })
    const list = await PostList({ query: parseListQuery(postListSchema, search), canManage })
    render(<TooltipProvider>{list}</TooltipProvider>, { wrapper: createQueryWrapper(new QueryClient()) })
}

const openMenu = async (row: HTMLElement) =>
    act(async () => fireEvent.keyDown(within(row).getByRole('button', { name: '글 관리 더보기' }), { key: 'ArrowDown' }))

beforeEach(() => [replace, getAdminPostList, updatePostFlagsAction, setPostPublishedAction].forEach((fake) => fake.mockReset()))

test('주소의 조건을 hub 의 이름으로 보내고 이름으로 보인다', async () => {
    await openList('q=러스트&status=revising&categoryId=5&tagId=3&isNotice=true&sort=views&order=asc&page=2')

    expect(getAdminPostList.mock.calls[0]?.[0]).toMatchObject({
        keyword: '러스트',
        status: 'revising',
        categoryId: 5,
        tagId: 3,
        isNotice: 'true',
        sort: 'views',
        order: 'asc',
        page: 2,
    })
    expect(['검색어: 러스트', '상태: 작업본 있음', '카테고리: 개발', '태그: bun', '공지: 공지만'].every((text) => screen.getByText(text))).toBe(true)
    expect(screen.getByRole('link', { name: '예약 1' }).getAttribute('href')).toContain('status=scheduled')
})

test('틀린 값은 없는 조건으로 읽는다', async () => {
    await openList(`status=x&categoryId=abc&tagId=99999999999&isNotice=1&sort=x&page=0&q=${'가'.repeat(101)}`)

    expect(getAdminPostList.mock.calls[0]?.[0]).toEqual({
        keyword: undefined,
        status: 'all',
        categoryId: undefined,
        tagId: undefined,
        isNotice: undefined,
        sort: undefined,
        order: undefined,
        page: 1,
        limit: 20,
    })
})

test('공개 글은 글 주소로, 초안은 미리보기 주소로 새 탭에서 열고 상태를 나눠 보인다', async () => {
    await openList()

    const [, published, draft] = screen.getAllByRole('row')
    const publishedLink = within(published).getByRole('link', { name: POST.title })
    expect(publishedLink.getAttribute('href')).toMatch(/\/article\/7$/)
    expect(publishedLink.getAttribute('target')).toBe('_blank')
    expect(within(draft).getByRole('link', { name: '제목 없음' }).getAttribute('href')).toMatch(/\/preview\/8$/)
    expect(['공개', '작업본'].every((text) => within(published).getByText(text))).toBe(true)
    expect(['공지', '댓글 닫힘'].every((name) => within(published).getByRole('img', { name }))).toBe(true)
    expect(within(draft).getByText('초안')).toBeDefined()
    expect(within(draft).queryByText('숨김') === null).toBe(true)
})

test('메뉴는 상태에 맞는 동작을 보이고 revision 과 원하는 값을 보낸다', async () => {
    updatePostFlagsAction.mockResolvedValue({ success: true, data: { postId: 7, revision: 'r2' } })
    await openList()
    const [, published, draft] = screen.getAllByRole('row')

    await openMenu(draft)
    expect(screen.getByRole('menuitem', { name: '공개' })).toBeDefined()
    expect(screen.getByRole('menuitem', { name: 'blog 에서 편집' }).getAttribute('href')).toMatch(/\/edit\/8$/)
    await act(async () => fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' }))
    await waitFor(() => expect(screen.queryByRole('menu') === null).toBe(true))

    await openMenu(published)
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '공지 해제' })))
    await waitFor(() => expect(updatePostFlagsAction.mock.calls).toEqual([[7, { isNotice: false, revision: 'r1' }]]))

    await openMenu(published)
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: '내리기' })))
    expect(screen.getByRole('alertdialog').textContent).toContain('작업본이 글에 합쳐지고 초안이 됩니다.')
    expect(setPostPublishedAction).not.toHaveBeenCalled()
})

test('바꿀 권한이 없으면 메뉴가 없다', async () => {
    await openList('', { canManage: false })
    expect(screen.queryAllByRole('button', { name: '글 관리 더보기' })).toHaveLength(0)
})

test('끝을 넘은 쪽은 마지막 쪽으로 옮긴다', async () => {
    await openList('status=draft&page=9')
    expect(replace.mock.calls[0]?.[0]).toBe('/admin/blog/posts?status=draft&page=3')
})

test('빠른 보기는 요약과 태그를 보인다', async () => {
    await openList()
    fireEvent.click(screen.getByRole('button', { name: `${POST.title} 빠른 보기` }))

    const panel = within(await screen.findByRole('dialog'))
    expect(panel.getByText(POST.excerpt)).toBeDefined()
    expect(panel.getByText('#bun')).toBeDefined()
})
