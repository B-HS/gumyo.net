import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps, PropsWithChildren } from 'react'
import { BOARD_CELL_LINKS } from '@/tests/support/community-repository-mock'

const LinkStub = ({ href, children, ...props }: PropsWithChildren<{ href: string }> & ComponentProps<'a'>) => (
    <a href={href} {...props}>
        {children}
    </a>
)

mock.module('next/link', () => ({ default: LinkStub }))

const { CommunityHome } = await import('@/widgets/community/community-home')

const renderHome = async () => render(await CommunityHome({ viewerId: null }))

afterEach(cleanup)

describe('CommunityHome', () => {
    test('머리줄 아래에 게시판 진입 셀 3개를 둔다', async () => {
        await renderHome()

        BOARD_CELL_LINKS.forEach(({ name, href }) => expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href))
    })

    test('페이지 제목은 h1, 섹션 제목은 h2 로 둔다', async () => {
        await renderHome()
        expect(screen.getByRole('heading', { level: 1, name: '커뮤니티 홈' })).toBeDefined()
        expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
            '이번 주 여행 플랜',
            '이번 달 여행 플랜',
            '최신 글',
            '최신 후기',
            '최근 공개 트립',
            '인기 트립',
        ])
    })
})
