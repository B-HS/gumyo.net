import { afterEach, describe, expect, mock, test } from 'bun:test'
import * as nextServer from 'next/server'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { publicPageSchema } from '@entities/memo/publication/public-page.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoOption, createMemoProperty } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/server', () => ({ ...nextServer, connection: async () => {} }))
mock.module('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
mockNextIntl(memoKo)

const { PublicMemo } = await import('@widgets/memo/public-page/public-memo')
await import('@widgets/memo/public-page/public-rows.client')

const PATIENCE = { timeout: 10_000 }
const SITE = {
    slug: 'team',
    rootId: 'tasks',
    isIndexed: false,
    allowsDuplicate: false,
    theme: 'auto',
    title: '팀의 일',
    description: null,
    imageFileId: null,
}
const SOURCE = {
    id: 'rows',
    title: '일',
    properties: [
        createMemoProperty('title', { id: 'name', name: '이름' }),
        createMemoProperty('status', {
            id: 'state',
            name: '상태',
            options: [
                createMemoOption({ id: 'todo', name: '시작 전', group: 'todo' }),
                createMemoOption({ id: 'done', name: '완료', group: 'complete', position: 'a1' }),
            ],
        }),
        createMemoProperty('person', { id: 'who', name: '맡은 사람' }),
        createMemoProperty('relation', { id: 'goal', name: '목표' }),
        createMemoProperty('button', { id: 'press', name: '누르기' }),
    ],
}
const createView = (id: string, type: string, changes = {}) => ({ id, sourceId: 'rows', blockId: null, name: '', type, config: {}, ...changes })
const createRow = (id: string, title: string, values = {}, related = {}) => ({ id, title, cover: null, values, related })
const ROWS = [
    createRow('b', '나중 일', { state: { status: 'todo' }, who: { person: ['김서연'] } }),
    createRow('a', '먼저 한 일', { state: { status: 'done' }, goal: { relation: ['plan'] } }, { plan: '올해 계획' }),
]
const DATABASE = {
    site: SITE,
    id: 'tasks',
    kind: 'database',
    title: '할 일',
    updatedAt: '2026-12-30T01:00:00.000Z',
    content: [],
    path: [],
    children: [],
    views: [createView('table', 'table', { name: '모든 일' }), createView('board', 'board')],
    sources: [SOURCE],
}

const show = async (page: unknown, isEmbedded = false) => {
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    return render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>{await PublicMemo({ page: publicPageSchema.parse(page), isEmbedded })}</TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
}
const answer = () =>
    stubHub(({ path }) => {
        if (path.includes('/views')) return createDataResponse(null)
        if (path.endsWith('/query/board'))
            return createDataResponse({
                items: [],
                nextCursor: null,
                groups: [
                    { key: 'todo', items: [ROWS[0]], nextCursor: null },
                    { key: 'done', items: [ROWS[1]], nextCursor: null },
                ],
            })
        return createDataResponse({ items: ROWS, nextCursor: null })
    })

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('배포한 데이터베이스', () => {
    test('받은 사람에게 행을 hub 의 순서대로, 이름과 함께 보인다', async () => {
        const calls = answer()
        await show(DATABASE)
        const table = await screen.findByRole('grid', { name: '표' }, PATIENCE)

        const titles = within(table)
            .getAllByRole('link')
            .map((link) => [link.textContent, link.getAttribute('href')])
        expect(titles).toEqual([
            ['나중 일', '/p/team/b'],
            ['먼저 한 일', '/p/team/a'],
        ])
        expect(within(table).getByText('김서연')).toBeTruthy()
        expect(within(table).getByText('올해 계획')).toBeTruthy()
        expect(within(table).queryByText('누르기')).toBeNull()
        expect(screen.queryByRole('button', { name: '새 행' })).toBeNull()
        expect(calls.some(({ path }) => path.includes('get-session'))).toBe(false)
        expect(calls.filter(({ path }) => path.endsWith('/public/team/views'))).toHaveLength(1)
    })

    test('다른 보기로 가면 그 보기의 행을 묶음대로 보인다', async () => {
        answer()
        await show(DATABASE)
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '보드' })))
        const done = await screen.findByRole('list', { name: '완료' }, PATIENCE)
        expect(within(done).getByRole('link').textContent).toBe('먼저 한 일')
        expect(screen.queryByRole('button', { name: /추가/ })).toBeNull()
    })

    test('본문에 끼운 보기와 행의 속성도 보인다', async () => {
        answer()
        const link = { type: 'pageLink', attrs: { id: 'place', pageId: 'tasks', title: '할 일' } }
        await show({
            ...DATABASE,
            id: 'a',
            kind: 'page',
            title: '먼저 한 일',
            content: [link, { ...link, attrs: { ...link.attrs, id: 'other' } }],
            views: [createView('inner', 'list', { blockId: 'place' })],
            row: ROWS[1],
        })
        const properties = screen.getByLabelText('속성')
        expect(properties.textContent).toContain('완료')
        expect(properties.textContent).not.toContain('맡은 사람')
        await waitFor(() => expect(screen.getByRole('link', { name: /나중 일/ }).getAttribute('href')).toBe('/p/team/b'), PATIENCE)
        expect(screen.getAllByRole('link', { name: '할 일' })).toHaveLength(1)
    })

    test('다른 사이트 안에서는 링크를 새 탭에 연다', async () => {
        answer()
        const { container } = await show({ ...DATABASE, kind: 'page', views: [], sources: [], children: [{ id: 'next', title: '다음 장' }] }, true)
        const child = screen.getByRole('link', { name: '다음 장' })
        fireEvent.click(child)
        expect(child.getAttribute('target')).toBe('_blank')
        expect(screen.getByRole('link', { name: /에서 열기/ }).getAttribute('href')).toBe('/p/team')
        expect(container.querySelector('[data-slot=site-header]')).toBeNull()
    })
})
