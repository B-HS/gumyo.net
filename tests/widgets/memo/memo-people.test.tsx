import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoAccess } from '@entities/memo/access/access.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const ACCESS: MemoAccess = {
    role: 'owner',
    owner: { id: USER.id, name: USER.name, image: null },
    inherits: true,
    members: [
        {
            id: 'u1',
            name: '김서연',
            image: null,
            email: 'seoyeon@example.com',
            role: 'editor',
            pageId: 'tasks',
            pageTitle: '할 일',
            isInherited: false,
        },
    ],
    invites: [],
    requests: [],
}
const PROPERTIES = [
    createMemoProperty('title', { id: 'title', name: '이름' }),
    createMemoProperty('edited_by', { id: 'editor', name: '고친 사람' }),
    createMemoProperty('person', { id: 'who', name: '맡은 사람' }),
]

const start = async (isShared: boolean, path = '/app/p/tasks') => {
    window.history.replaceState(null, '', path)
    const row = (id: string, title: string, values = {}, updatedBy: string | null = null) =>
        createMemoPage({ id, title, parentId: 'tasks', sourceId: 'source', values, updatedBy })
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' }),
            createMemoPage({ id: 'tasks', kind: 'database', title: '할 일', isShared }),
            row('table', '표 화면', { who: { person: ['u1'] } }, 'u1'),
            row('alarm', '알림', {}, USER.id),
            row('backup', '백업', { who: { person: ['gone'] } }),
        ],
        sources: [createMemoSource({ id: 'source', databaseId: 'tasks', properties: PROPERTIES })],
        views: [
            createMemoView({ id: 'every', pageId: 'tasks', sourceId: 'source', name: '모든 일' }),
            createMemoView({
                id: 'hers',
                pageId: 'tasks',
                sourceId: 'source',
                position: 'a1',
                name: '서연의 일',
                config: { filter: { match: 'all', conditions: [{ propertyId: 'who', operator: 'any_of', value: ['u1'] }] } },
            }),
        ],
        access: { tasks: ACCESS },
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    await screen.findByRole('grid', { name: '표' })
    return hub
}

const cellOf = (row: string) => {
    const line = screen.getByRole('checkbox', { name: `${row} 고르기` }).closest('tr') ?? document.body
    return within(line).getAllByRole('gridcell').at(-1) ?? document.body
}
const editorOf = (row: string) =>
    within(cellOf(row).closest('tr') ?? document.body)
        .getAllByRole('gridcell')
        .at(-2)?.textContent
const pressCell = async (cell: HTMLElement) => {
    await act(async () => {
        fireEvent.pointerDown(cell, { button: 0, pointerType: 'mouse' })
        fireEvent.pointerUp(window)
    })
    await act(async () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Enter' }))
}

beforeEach(() => {
    window.innerWidth = 1440
})
afterEach(cleanup)

test('names the people of a shared database, and offers those who see it', async () => {
    const hub = await start(true)
    await waitFor(() => expect(cellOf('표 화면').textContent).toBe('김서연'))
    expect(cellOf('백업').textContent).toBe('다른 사람')

    await pressCell(cellOf('알림'))
    const list = await screen.findByRole('listbox', { name: '맡은 사람' })
    expect(
        within(list)
            .getAllByRole('option')
            .map(({ textContent }) => textContent),
    ).toEqual(['나', '김서연'])
    await act(async () => fireEvent.click(within(list).getByRole('option', { name: '김서연' })))
    await act(async () => fireEvent.click(within(list).getByRole('option', { name: '나' })))

    expect(cellOf('알림').textContent).toBe('김서연나')
    await waitFor(() => expect(JSON.stringify(hub.calls.map(({ body }) => body))).toContain(JSON.stringify({ person: ['u1', USER.id] })))
})

test('puts the user in with one press where nobody else sees the database', async () => {
    await start(false)
    await pressCell(cellOf('알림'))
    expect(cellOf('알림').textContent).toBe('나')
    expect(screen.queryByRole('listbox', { name: '맡은 사람' })).toBeNull()
})

test('filters by somebody else', async () => {
    await start(true, '/app/p/tasks?view=hers')
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: '알림 고르기' })).toBeNull())
    expect(cellOf('표 화면').textContent).toBe('김서연')
    expect(await screen.findByText(/맡은 사람.*김서연/)).toBeTruthy()
})

test('names who has last changed a row, which is the user after a change of theirs', async () => {
    await start(true)
    await waitFor(() => expect(editorOf('표 화면')).toBe('김서연'))
    expect(editorOf('알림')).toBe('나')
    expect(editorOf('백업')).toBe('')

    await pressCell(cellOf('백업'))
    const list = await screen.findByRole('listbox', { name: '맡은 사람' })
    await act(async () => fireEvent.click(within(list).getByRole('option', { name: '김서연' })))
    expect(editorOf('백업')).toBe('나')
})
