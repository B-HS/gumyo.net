import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps, PropsWithChildren } from 'react'
import '@/tests/support/community-repository-mock'

const LinkStub = ({ href, children, ...props }: PropsWithChildren<{ href: string }> & ComponentProps<'a'>) => (
    <a href={href} {...props}>
        {children}
    </a>
)

mock.module('next/link', () => ({ default: LinkStub }))

const { ExploreList } = await import('@/widgets/community/explore-list')

const FIRST_PAGE = 1

const renderList = async () => render(await ExploreList({ sort: 'recent', page: FIRST_PAGE }))

afterEach(cleanup)

describe('ExploreList', () => {
    test('페이지 제목과 정렬 링크를 그리고 현재 정렬을 표시한다', async () => {
        await renderList()
        expect(screen.getByRole('heading', { level: 1, name: '탐색' })).toBeDefined()
        expect(screen.getByRole('link', { name: '최신순' }).getAttribute('aria-current')).toBe('page')
        expect(screen.getByRole('link', { name: '인기순' }).getAttribute('aria-current')).toBeNull()
    })
})
