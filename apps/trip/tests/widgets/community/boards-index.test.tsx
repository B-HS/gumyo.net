import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps, PropsWithChildren } from 'react'
import { MOCK_BOARD } from '@/tests/support/community-repository-mock'

const LinkStub = ({ href, children, ...props }: PropsWithChildren<{ href: string }> & ComponentProps<'a'>) => (
    <a href={href} {...props}>
        {children}
    </a>
)

mock.module('next/link', () => ({ default: LinkStub }))

const { BoardsIndex } = await import('@/widgets/community/boards-index')

const renderIndex = async () => render(await BoardsIndex({ viewerId: null }))

afterEach(cleanup)

describe('BoardsIndex', () => {
    test('페이지 제목과 게시판별 섹션 제목을 그린다', async () => {
        await renderIndex()
        expect(screen.getByRole('heading', { level: 1, name: '게시판' })).toBeDefined()
        expect(screen.getByRole('heading', { level: 2, name: MOCK_BOARD.name })).toBeDefined()
    })

    test('게시판 열기 셀은 게시판 주소를 가리킨다', async () => {
        await renderIndex()

        const cell = screen.getByRole('link', { name: '게시판 열기' })

        expect(cell.getAttribute('href')).toBe(`/boards/${MOCK_BOARD.key}`)
    })
})
