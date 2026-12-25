import { beforeEach, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { POST } from '@tests/support/post-fixture'

const getPostList = mock()
mock.module('@entities/post/post', () => ({ getPostList }))

const { PostRelatedList } = await import('@widgets/blog/post-detail/post-related-list')

const CURRENT = { postId: 3, categoryId: 2, categoryName: '개발' }

const answer = (postIds: readonly number[]) =>
    getPostList.mockResolvedValue({
        data: postIds.map((postId) => ({ ...POST, postId, title: `글 ${postId}` })),
        pagination: { total: 12 },
    })

beforeEach(() => getPostList.mockReset())

test('같은 카테고리의 다른 글 넷과 전체 보기를 보인다', async () => {
    answer([1, 2, 3, 4, 5])
    render(await PostRelatedList({ post: CURRENT }))

    const section = within(screen.getByRole('region', { name: '개발' }))
    expect(getPostList.mock.calls).toEqual([[{ categoryId: 2, limit: 5 }]])
    expect(section.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        '/article/1',
        '/article/2',
        '/article/4',
        '/article/5',
        '/article?categoryId=2',
    ])
    expect(section.getByText('12')).toBeTruthy()
})

test('지금 글이 받은 목록에 없어도 넷까지만 보인다', async () => {
    answer([4, 5, 6, 7, 8])
    render(await PostRelatedList({ post: CURRENT }))

    expect(screen.getAllByRole('listitem')).toHaveLength(4)
})

test('다른 글이나 카테고리가 없으면 그리지 않는다', async () => {
    answer([3])

    expect(await PostRelatedList({ post: CURRENT })).toBeNull()
    expect(await PostRelatedList({ post: { ...CURRENT, categoryId: null, categoryName: null } })).toBeNull()
    expect(getPostList).toHaveBeenCalledTimes(1)
})
