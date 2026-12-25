import { beforeEach, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { PostEditorResponse } from '@entities/post/post-admin.schema'
import { POST_DETAIL } from '@tests/support/post-fixture'
import type { PostAdminMenuProps } from '@widgets/post/post-admin-menu.client'

const PostAdminMenu = mock<(props: PostAdminMenuProps) => null>(() => null)
mock.module('@widgets/post/post-admin-menu.client', () => ({ PostAdminMenu }))
mock.module('@widgets/blog/owner-card/owner-card', () => ({ OwnerCard: () => null }))

const { PostPreviewView } = await import('@widgets/blog/post-detail/post-preview')

const NEW_IMAGE = 'https://image.test/new.webp'
const DRAFT: NonNullable<PostEditorResponse['draft']> = {
    title: '고친 제목',
    description: `고친 본문\n\n![그림](${NEW_IMAGE})`,
    categoryId: 9,
    categoryName: '숨긴 분류',
    tagIds: [4],
    tags: [{ tagId: 4, tag: 'rust' }],
    images: [{ url: NEW_IMAGE, width: 200, height: 100 }],
    readingMinutes: 6,
    isNotice: false,
    isHide: false,
    isComment: true,
    savedAt: '2026-05-01T00:00:00.000Z',
    revision: 2,
    baseRevision: 1,
    isStale: false,
}

const renderPreview = (post: Partial<PostEditorResponse['post']> = {}, draft: PostEditorResponse['draft'] = null) =>
    render(<PostPreviewView editor={{ post: { ...POST_DETAIL, ...post }, draft, revision: 'r1' }} />)

const getBackHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

beforeEach(() => PostAdminMenu.mockClear())

test.each([
    ['초안', { status: 'draft', isPublished: false }, null, '초안 목록', '/article?status=draft', '수정에서 발행'],
    ['예약', { status: 'scheduled' }, null, '예약 목록', '/article?status=scheduled', '수정에서 예약 변경'],
    ['작업본', {}, DRAFT, '작업본 목록', '/article?status=revising', '수정에서 이어 쓰기'],
    ['숨김', { isHide: true }, null, '숨김 글 목록', '/article?status=hidden', '수정에서 숨김 해제'],
] as const)('%s 글은 상태를 알리고 그 상태의 목록으로 돌아간다', (title, post, draft, backLabel, backHref, actionLabel) => {
    renderPreview(post, draft)

    expect(within(screen.getByRole('alert')).getByText(title)).toBeTruthy()
    expect(getBackHref(backLabel)).toBe(backHref)
    expect(getBackHref(actionLabel)).toBe('/edit/7')
})

test('공개 글은 알림 없이 글 목록으로 돌아간다', () => {
    renderPreview()

    expect(screen.queryByRole('alert')).toBeNull()
    expect(getBackHref('글 목록')).toBe('/article')
})

test('숨긴 글은 관리자만 볼 수 있다고 알린다', () => {
    renderPreview({ isHide: true })

    expect(screen.getByRole('alert').textContent).toContain('관리자만 볼 수 있습니다')
    expect(screen.getByRole('alert').textContent).not.toContain('주소를 아는 사람만')
})

test('작업본의 분류, 태그, 읽는 시간, 그림 크기를 보인다', () => {
    const { container } = renderPreview({}, DRAFT)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('고친 제목')
    expect(screen.getByText('숨긴 분류')).toBeTruthy()
    expect(screen.getAllByText(/^#?rust$/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/^#?bun$/)).toBeNull()
    expect(screen.getByText('READING').closest('div')?.textContent).toBe('READING6분')
    const image = container.querySelector('article img')
    expect([image?.getAttribute('width'), image?.getAttribute('height')]).toEqual(['200', '100'])
})

test('관리 메뉴는 공개본의 값을 쓰고, 지우면 목록으로 가고, 숨기면 머문다', () => {
    renderPreview({ isNotice: true, commentCount: 3 }, DRAFT)

    expect(PostAdminMenu.mock.calls[0]?.[0]).toEqual({
        postId: 7,
        initialFlags: { isNotice: true, isComment: true, isHide: false },
        commentCount: 3,
        deletedRedirectPath: '/article',
    })
})
