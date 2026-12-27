import { beforeEach, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { POST } from '@tests/support/post-fixture'

const getRelatedPosts = mock()
const getPostList = mock()
mock.module('@entities/post/post', () => ({ getRelatedPosts, getPostList }))

const { PostTaggedList } = await import('@widgets/blog/post-detail/post-tagged-list')

const RUST = { tagId: 1, tag: 'Rust' }
const SQL = { tagId: 2, tag: 'SQL' }
const CURRENT = { postId: 3, categoryId: 2, tags: [RUST, SQL] }

const createItem = (postId: number, categoryId: number, tags: readonly { tagId: number; tag: string }[]) => ({
    ...POST,
    postId,
    title: `글 ${postId}`,
    categoryId,
    tags,
})

beforeEach(() => {
    getRelatedPosts.mockReset()
    getPostList.mockReset().mockResolvedValue({ data: [createItem(3, 2, [RUST, SQL]), createItem(11, 2, [RUST])], pagination: { total: 2 } })
})

test('태그가 같은 글을 같은 태그와 함께 넷까지 보이고 옆 칸에 나온 글은 뺀다', async () => {
    getRelatedPosts.mockResolvedValue([
        createItem(10, 5, [RUST, SQL, { tagId: 9, tag: '기타' }]),
        createItem(11, 2, [RUST]),
        createItem(12, 5, []),
        createItem(20, 2, [SQL]),
        ...[13, 14, 15, 16].map((postId) => createItem(postId, 6, [SQL])),
    ])
    render(await PostTaggedList({ post: CURRENT }))

    const section = within(screen.getByRole('region', { name: '태그가 같은 글' }))
    expect(getRelatedPosts.mock.calls).toEqual([[3, 10]])
    expect(section.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        '/article/10',
        '/article/20',
        '/article/13',
        '/article/14',
    ])
    expect(section.getByText(/Rust, SQL$/)).toBeTruthy()
})

test('태그가 없거나 같은 글이 없으면 그리지 않는다', async () => {
    getRelatedPosts.mockResolvedValue([createItem(11, 2, [RUST])])

    expect(await PostTaggedList({ post: CURRENT })).toBeNull()
    expect(await PostTaggedList({ post: { ...CURRENT, tags: [] } })).toBeNull()
    expect(getRelatedPosts).toHaveBeenCalledTimes(1)
})
