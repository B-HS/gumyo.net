import { afterEach, describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { PostListItem } from '@entities/trip/community/community.type'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { PostList } = await import('@features/trip/community/post-list')

const POST: PostListItem = {
    id: 'post-1',
    boardKey: 'qna',
    boardKind: 'qna',
    title: '간사이 공항 환승 시간',
    excerpt: '환승에 몇 시간이 필요할까요?',
    author: { id: 'user-1', name: '현석', username: 'hyunseok', image: null },
    tripId: null,
    viewCount: 12,
    likeCount: 3,
    commentCount: 5,
    hasAcceptedComment: false,
    createdAt: '2026-12-24T16:30:00.000Z',
}
const EMPTY = { title: '아직 글이 없습니다' }
const INITIAL_TIME_ZONE = process.env.TZ

const readPostLink = () => screen.getByRole('link', { name: POST.title })
const readCount = (label: string) => screen.getAllByText(label).at(-1)?.parentElement?.textContent

afterEach(() => {
    if (INITIAL_TIME_ZONE === undefined) delete process.env.TZ
    else process.env.TZ = INITIAL_TIME_ZONE
})

describe('PostList', () => {
    test('글, 작성자, 요약, 수를 보인다', () => {
        render(<PostList posts={[POST]} empty={EMPTY} />)

        expect(readPostLink().getAttribute('href')).toBe('/boards/qna/post-1')
        expect(screen.getByRole('link', { name: '현석' }).getAttribute('href')).toBe('/u/hyunseok')
        expect(screen.getByText(POST.excerpt)).toBeDefined()
        expect(['조회', '좋아요', '댓글'].map(readCount)).toEqual(['조회12', '좋아요3', '댓글5'])
    })

    test('사용자명이 없는 작성자는 링크 없이 이름만 보인다', () => {
        render(<PostList posts={[{ ...POST, author: { ...POST.author, username: null } }]} empty={EMPTY} />)

        expect(screen.getByText('현석')).toBeDefined()
        expect(screen.queryByRole('link', { name: '현석' })).toBeNull()
    })

    test('채택됨은 채택된 댓글이 있는 질문 글에만 붙는다', () => {
        const { rerender } = render(<PostList posts={[POST]} empty={EMPTY} />)
        expect(screen.queryByText('채택됨')).toBeNull()

        rerender(<PostList posts={[{ ...POST, hasAcceptedComment: true }]} empty={EMPTY} />)
        expect(screen.getByText('채택됨')).toBeDefined()

        rerender(<PostList posts={[{ ...POST, boardKey: 'free', boardKind: 'free', hasAcceptedComment: true }]} empty={EMPTY} />)
        expect(screen.queryByText('채택됨')).toBeNull()
    })

    test('게시판 배지는 두 밀도 모두 isBoardShown 일 때만 보인다', () => {
        const { rerender } = render(<PostList posts={[POST]} empty={EMPTY} />)
        expect(screen.queryByText('질문')).toBeNull()

        rerender(<PostList posts={[POST]} isBoardShown empty={EMPTY} />)
        expect(screen.getByText('질문')).toBeDefined()

        rerender(<PostList posts={[POST]} density='line' empty={EMPTY} />)
        expect(screen.queryByText('질문')).toBeNull()

        rerender(<PostList posts={[POST]} density='line' isBoardShown empty={EMPTY} />)
        expect(screen.getByText('질문')).toBeDefined()
    })

    test('짧은 행은 제목, 댓글 수, 날짜만 보인다', () => {
        render(<PostList posts={[POST]} density='line' empty={EMPTY} />)

        expect(readPostLink().getAttribute('href')).toBe('/boards/qna/post-1')
        expect(readPostLink().title).toBe(`${POST.title}\n2026.12.25 01:30`)
        expect(readCount('댓글')).toBe('댓글5')
        expect(screen.getByText('2026.12.25').tagName).toBe('TIME')
        expect(screen.queryByText(POST.excerpt)).toBeNull()
        expect(screen.queryByText('현석')).toBeNull()
    })

    test.each(['UTC', 'Asia/Seoul'])('서버의 시간대가 %s 여도 같은 시각을 보인다', (timeZone) => {
        process.env.TZ = timeZone
        const { rerender } = render(<PostList posts={[POST]} empty={EMPTY} />)
        expect(screen.getByText('2026.12.25 01:30').tagName).toBe('TIME')

        rerender(<PostList posts={[POST]} density='line' empty={EMPTY} />)
        expect(screen.getByText('2026.12.25').tagName).toBe('TIME')
    })

    test('글이 없으면 목록 대신 안내를 받은 크기로 보인다', () => {
        const { container, rerender } = render(<PostList posts={[]} empty={EMPTY} />)
        const hasClass = (name: string) => container.querySelector('[data-slot=empty-state]')?.classList.contains(name)
        expect(screen.getByText(EMPTY.title)).toBeDefined()
        expect(screen.queryByRole('list')).toBeNull()
        expect(hasClass('min-h-36')).toBe(true)

        rerender(<PostList posts={[]} empty={{ ...EMPTY, size: 'page' }} />)
        expect(hasClass('min-h-72')).toBe(true)
    })
})
