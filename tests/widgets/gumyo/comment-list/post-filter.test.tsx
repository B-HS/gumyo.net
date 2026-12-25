import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { stubHub } from '@tests/support/stub-hub'

const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { PostFilter } = await import('@widgets/gumyo/comment-list/post-filter.client')

const TIMESTAMP = '2026-12-25T00:30:00.000Z'

const createPost = (postId: number, title: string) => ({
    postId,
    title,
    categoryId: null,
    categoryName: null,
    excerpt: '',
    readingMinutes: 1,
    commentCount: 0,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    publishedAt: null,
    status: 'draft',
    hasDraft: false,
    views: 0,
    isPublished: false,
    isNotice: false,
    isHide: false,
    isComment: true,
    tags: [],
})

beforeEach(() => push.mockClear())
afterEach(() => mock.restore())

test('제목으로 모든 상태의 글을 찾고, 고르면 번호만 주소에 넣어 1쪽으로 간다', async () => {
    const calls = stubHub(({ path }) =>
        Response.json({
            success: true,
            data: path.includes('keyword=') ? [createPost(7, '찾은 초안')] : [createPost(1, '첫 글')],
            pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }),
    )
    render(<PostFilter pathname='/admin/blog/comments' query={{ q: '댓글', page: 3 }} chosenTitle={null} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })
    expect(calls).toEqual([])

    fireEvent.click(screen.getByRole('combobox', { name: '글' }))
    await screen.findByRole('option', { name: '첫 글' })
    fireEvent.change(screen.getByRole('combobox', { name: '글 찾기' }), { target: { value: '초안' } })
    fireEvent.click(await screen.findByRole('option', { name: '찾은 초안' }))

    expect(Object.fromEntries(new URLSearchParams(calls.at(-1)?.path.split('?')[1]))).toEqual({
        view: 'summary',
        status: 'all',
        keyword: '초안',
        limit: '20',
    })
    const href = new URL(push.mock.calls[0]?.[0], 'http://localhost')
    expect(Object.fromEntries(href.searchParams)).toEqual({ q: '댓글', postId: '7' })
})
