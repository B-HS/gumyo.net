import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { PostDetailFacts } from '@features/blog/post/post-detail-facts'
import { PostHead } from '@features/blog/post/post-head'
import { POST_DETAIL } from '@tests/support/post-fixture'

const POST = {
    ...POST_DETAIL,
    categoryId: 2,
    categoryName: '개발',
    publishedAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-25T00:30:00.000Z',
    readingMinutes: 5,
    commentCount: 2,
}

const getFacts = (container: HTMLElement) => [...(container.querySelector('[data-slot=post-facts]')?.children ?? [])].map((item) => item.textContent)

describe('PostHead', () => {
    test('카테고리는 목록 링크이고 정보는 발행일, 수정일, 읽는 시간, 댓글 순서다', () => {
        const { container } = render(<PostHead post={POST} />)

        expect(screen.getByRole('heading', { level: 1, name: POST.title })).toBeDefined()
        expect(screen.getByRole('link', { name: '개발' }).getAttribute('href')).toBe('/article?categoryId=2')
        expect(getFacts(container)).toEqual(['2026.12.01', '수정 2026.12.25', '5분', '댓글 2'])
    })

    test('초안, 숨김, 공지를 알리고 미리보기의 카테고리는 링크가 아니다', () => {
        render(<PostHead post={{ ...POST, isPublished: false, isHide: true, isNotice: true }} isPreview />)

        for (const label of ['개발', '초안', '숨김', 'NOTICE']) expect(screen.getByText(label)).toBeDefined()
        expect(screen.queryByRole('link')).toBeNull()
    })

    test('제목과 시각이 없는 편집기 미리보기도 그린다', () => {
        const { container } = render(
            <PostHead
                post={{ title: '', categoryId: null, categoryName: null, publishedAt: null, isNotice: false, isPublished: true, isHide: false }}
            />,
        )

        expect(screen.getByRole('heading', { name: '제목을 입력하세요' }).classList.contains('text-muted-foreground')).toBe(true)
        expect(getFacts(container)).toEqual([])
    })

    test('사실 칸이 따로 있으면 넓은 화면에서 정보 줄을 숨기고 댓글 수를 밖에서 받는다', () => {
        const { container } = render(<PostHead post={POST} hasFactsColumn commentCountValue={<b>9</b>} />)

        expect(container.querySelector('[data-slot=post-facts]')?.parentElement?.classList.contains('xl:hidden')).toBe(true)
        expect(getFacts(container).at(-1)).toBe('댓글 9')
    })
})

describe('PostDetailFacts', () => {
    test('있는 값만 이름과 함께 그리고 마지막 칸이 남은 폭을 채운다', () => {
        const { container } = render(<PostDetailFacts post={{ ...POST, updatedAt: POST.publishedAt }} commentCountValue={<b>9</b>} />)

        expect(screen.getAllByRole('term').map(({ textContent }) => textContent)).toEqual(['WRITTEN', 'READING', 'COMMENTS', 'TAGS'])
        expect(screen.getAllByRole('definition').map(({ textContent }) => textContent)).toEqual(['2026.12.01', '5분', '9', '#bun'])
        expect(container.querySelector('dl')?.lastElementChild?.classList.contains('flex-1')).toBe(true)
    })
})
