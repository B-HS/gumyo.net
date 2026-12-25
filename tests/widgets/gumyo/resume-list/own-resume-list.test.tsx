import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/resume',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { ownResumeListSchema } = await import('@widgets/gumyo/resume-list/resume-list-query')
const { OwnResumeList } = await import('@widgets/gumyo/resume-list/own-resume-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const RESUME = {
    id: 7,
    userId: 'user-1',
    type: 'web',
    title: '웹',
    isPublic: false,
    isShownOnSite: true,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}

const renderList = (search: string, resumes: readonly (typeof RESUME)[]) => {
    const calls = stubHub(() =>
        Response.json({ success: true, data: resumes, pagination: { page: 1, limit: 20, total: resumes.length, totalPages: resumes.length } }),
    )
    render(
        <TooltipProvider>
            <OwnResumeList query={parseListQuery(ownResumeListSchema, search)} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

afterEach(() => mock.restore())

test('내 이력서를 요약으로 읽고, 공개와 사이트 표시를 따로 보인다', async () => {
    const calls = renderList('type=web&isPublic=true', [RESUME])

    const link = await screen.findByRole('link', { name: '웹' })
    expect(link.getAttribute('href')).toBe('/manage/resume/7?list=type%3Dweb')
    const params = new URLSearchParams(calls[0]?.path.split('?')[1])
    expect(Object.fromEntries(params)).toEqual({ type: 'web', page: '1', view: 'summary' })

    const row = link.closest('tr')
    if (row === null) throw new Error('행이 없다')
    expect(within(row).getByText('비공개')).toBeTruthy()
    expect(within(row).getByText('사이트에 표시 중')).toBeTruthy()
    expect(within(row).queryAllByRole('switch')).toHaveLength(0)
})

test('이력서가 없어도 새로 만드는 링크가 있다', async () => {
    renderList('', [])

    expect(await screen.findByText('이력서가 없습니다')).toBeTruthy()
    expect(screen.getByRole('link', { name: '새 이력서' }).getAttribute('href')).toBe('/manage/resume/new')
})
