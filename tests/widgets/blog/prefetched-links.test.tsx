import { beforeEach, expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import type { FC } from 'react'
import type { PostListItem } from '@entities/post/post.schema'
import { recordLinkProps } from '@tests/support/record-link-props'
import { POST, POST_DETAIL } from '@tests/support/post-fixture'

const { ArticleLedgerRow } = await import('@features/blog/article-list/article-ledger-row')
const { PostCard } = await import('@features/blog/post/post-card')
const { PostHead } = await import('@features/blog/post/post-head')
const { TagList } = await import('@features/blog/tag-list/tag-list')
const { HomeNoticeSection } = await import('@widgets/blog/home/home-notice-section')
const { HomeTopicSection } = await import('@widgets/blog/home/home-topic-section')
const { LoginRecentPanel } = await import('@widgets/blog/login/login-recent-panel')

const POSTS: PostListItem[] = [1, 2, 3].map((postId) => ({ ...POST, postId, tags: [{ tagId: postId, tag: `tag${postId}` }] }))
const MORE_LINKS = ['/article', '/article?notice=true']

const BlogLists: FC = () => (
    <>
        <HomeNoticeSection posts={POSTS} total={POSTS.length} />
        <HomeTopicSection categories={[{ categoryId: 1, category: '개발', isHide: false, postCount: 3 }]} />
        <LoginRecentPanel posts={POSTS} />
        <TagList tags={[{ tagId: 9, tag: 'bun', postCount: 4 }]} />
        <PostHead post={{ ...POST_DETAIL, categoryId: 2, categoryName: '개발' }} />
        <ul>
            {POSTS.map((post) => (
                <PostCard key={post.postId} post={post} />
            ))}
            {POSTS.map((post) => (
                <ArticleLedgerRow key={post.postId} post={post} />
            ))}
        </ul>
    </>
)

beforeEach(() => recordLinkProps.mockClear())

test('목록의 글, 태그, 카테고리 링크는 미리 받지 않는다', () => {
    render(<BlogLists />)

    const links = recordLinkProps.mock.calls.map(([{ href, prefetch }]) => ({ href: String(href), prefetch }))
    const prefetched = links.filter(({ prefetch }) => prefetch !== false).map(({ href }) => href)

    expect(links.length).toBeGreaterThan(prefetched.length)
    expect(prefetched.toSorted()).toEqual(MORE_LINKS)
})
