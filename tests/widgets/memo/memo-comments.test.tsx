import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Editor } from '@tiptap/core'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoAccess, MemoRole } from '@entities/memo/access/access.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createMemoThread } from '@tests/support/fake-memo-comments'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
const { showError } = setUpFakeToast()
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const SEOYEON = { id: 'u1', name: '김서연', image: null }
const THUMB = '\u{1F44D}'
const BODY = [
    { type: 'paragraph', attrs: { id: 'milk' }, content: [{ type: 'text', text: '우유 두 팩과 빵을 산다' }] },
    { type: 'paragraph', attrs: { id: 'egg' }, content: [{ type: 'text', text: '달걀은 다음에' }] },
]
const ACCESS: MemoAccess = {
    role: 'owner',
    owner: { id: USER.id, name: USER.name, image: null },
    inherits: true,
    members: [{ ...SEOYEON, email: 'seoyeon@example.com', role: 'commenter', pageId: 'trip', pageTitle: '장보기', isInherited: false }],
    invites: [],
    requests: [],
}
const THREADS = [
    createMemoThread({ id: 'pack', pageId: 'trip', blockId: 'milk', anchor: { quote: '두 팩' }, author: SEOYEON, text: '한 팩이면 되지 않나요?' }),
    createMemoThread({ id: 'lost', pageId: 'trip', blockId: 'milk', anchor: { quote: '치즈' }, author: SEOYEON, text: '치즈도요' }),
]

const start = async (options: Partial<Parameters<typeof setUpFakeMemoHub>[0]> = {}, path = '/app/p/trip', hasDatabase = true) => {
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' }),
            createMemoPage({ id: 'trip', title: '장보기', parentId: 'notes', isShared: true, documentRevision: 1 }),
        ],
        bodies: { trip: BODY },
        access: { trip: ACCESS },
        threads: THREADS,
        ...options,
    })
    /** The IndexedDB of the tests cannot store the files of the DOM of the tests, so they stay in the memory. */
    if (!hasDatabase) Reflect.deleteProperty(globalThis, 'indexedDB')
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
    return hub
}

const startAsGuest = (role: MemoRole) =>
    start({
        pages: [createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' })],
        received: [
            {
                spaceId: 'space-1',
                owner: SEOYEON,
                roles: { trip: role },
                pages: [createMemoPage({ id: 'trip', title: '장보기', parentId: null, documentRevision: 1 })],
            },
        ],
        access: {
            trip: {
                ...ACCESS,
                role,
                owner: SEOYEON,
                members: [{ ...ACCESS.owner, email: null, role, pageId: 'trip', pageTitle: '장보기', isInherited: false }],
            },
        },
    })

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const body = () => screen.getByRole('region', { name: '메모 본문' })
const findEditor = async () =>
    (await within(body()).findByRole<HTMLElement & { editor: Editor }>('textbox', { name: '메모 본문' }, { timeout: 5000 })).editor
const findPane = async () => within(await screen.findByRole('complementary', { name: '댓글' }))
const openPane = async () => {
    await press(await within(body()).findByRole('button', { name: '댓글' }))
    return findPane()
}
const findThread = async (id: number) => {
    const pane = await findPane()
    const items = await waitFor(() => {
        const found = pane.getByRole('list', { name: '댓글' }).querySelectorAll<HTMLElement>('[data-slot="memo-thread"]')
        if (found.length <= id) throw new Error('아직 없다')
        return found
    })
    return within(items[id]!)
}
const writeIn = (field: HTMLElement, value: string) =>
    act(async () => {
        const area = field as HTMLTextAreaElement
        fireEvent.change(area, { target: { value } })
        area.setSelectionRange(value.length, value.length)
        fireEvent.select(area)
    })
const chooseItem = async (trigger: HTMLElement, name: string) => {
    await act(async () => fireEvent.keyDown(trigger, { key: 'Enter' }))
    await press(await screen.findByRole('menuitem', { name }))
}
const getMarks = () => [...document.querySelectorAll('.memo-thread')].map((mark) => mark.textContent)

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('대화 읽기', () => {
    test('이야기하는 글에 색이 있고, 누르면 그 대화가 열린다', async () => {
        await start()
        await findEditor()
        await waitFor(() => expect(getMarks()).toEqual(['두 팩']))
        await press(document.querySelector<HTMLElement>('.memo-thread')!)
        const thread = await findThread(0)
        expect(thread.getByText('한 팩이면 되지 않나요?')).toBeTruthy()
        expect(document.querySelector('.memo-thread.is-active')?.textContent).toBe('두 팩')
        expect((await findThread(1)).getByText('원래 글이 지워졌습니다.')).toBeTruthy()
    })

    test('다른 사람이 쓴 답글은 그 대화만 다시 읽는다', async () => {
        const hub = await start()
        await openPane()
        await findThread(1)
        const pack = hub.talk.threads.get('pack')!
        hub.talk.threads.set('pack', { ...pack, comments: [...pack.comments, { ...pack.comments[0]!, id: 'pack-2', text: '세 팩은요?' }] })
        await act(async () => hub.live.tell('thread', { pageId: 'trip', threadId: 'pack' }))
        expect(await (await findThread(0)).findByText('세 팩은요?')).toBeTruthy()

        hub.talk.threads.delete('lost')
        await act(async () => hub.live.tell('thread', { pageId: 'trip', threadId: 'lost' }))
        await waitFor(() => expect(document.querySelectorAll('[data-slot="memo-thread"]').length).toBe(1))
    })

    test('해결한 대화의 링크는 그 대화를 바로 연다', async () => {
        await start({ threads: [{ ...THREADS[0]!, resolvedAt: '2026-12-30T02:00:00.000Z' }] }, '/app/p/trip?in=all&thread=pack')
        const thread = await findThread(0)
        expect(thread.getByText('한 팩이면 되지 않나요?')).toBeTruthy()
        await press(thread.getByRole('button', { name: '다시 열기' }))
        const pane = await findPane()
        await press(pane.getByRole('radio', { name: '열린 댓글' }))
        expect(await (await findThread(0)).findByRole('button', { name: '해결' })).toBeTruthy()
    })
})

describe('댓글 쓰기', () => {
    test('고른 글에 댓글을 달면 자리와 인용이 함께 간다', async () => {
        const hub = await start({ threads: [] })
        const editor = await findEditor()
        await act(async () => editor.commands.setTextSelection({ from: 1, to: 3 }))
        await press(await within(body()).findByRole('button', { name: '댓글 달기' }))
        const pane = await findPane()
        await writeIn(await pane.findByRole('textbox', { name: '댓글' }), '저지방으로')
        await press(pane.getByRole('button', { name: '남기기' }))

        expect(await (await findThread(0)).findByText('저지방으로')).toBeTruthy()
        const [thread] = hub.talk.threads.values()
        expect(thread).toMatchObject({ blockId: 'milk', anchor: { quote: '우유' } })
        expect(typeof thread?.anchor?.start).toBe('string')
        await waitFor(() => expect(getMarks()).toEqual(['우유']))
        await act(async () => editor.commands.insertContentAt(1, '차가운 '))
        expect(getMarks()).toEqual(['우유'])
    })

    test('메모 전체에 남기고, @ 로 사람을 부른다', async () => {
        const hub = await start({ threads: [] })
        const pane = await openPane()
        const field = await pane.findByRole('textbox', { name: '댓글' })
        await writeIn(field, '확인해 주세요 @김서')
        await press(await screen.findByRole('option', { name: '김서연' }))
        await press(pane.getByRole('button', { name: '남기기' }))
        await waitFor(() => expect(hub.talk.threads.size).toBe(1))
        const [thread] = hub.talk.threads.values()
        expect(thread?.comments[0]?.text).toBe('확인해 주세요 [@김서연](/app/u/u1)')
        expect(thread?.blockId).toBeNull()
        expect((await findThread(0)).getByRole('link', { name: '@김서연' })).toBeTruthy()
    })

    test('답글을 쓰고, 반응하고, 고치고, 지우고, 해결한다', async () => {
        const hub = await start()
        await openPane()
        const thread = await findThread(0)
        await press(thread.getByRole('button', { name: '답글' }))
        await writeIn(thread.getByRole('textbox', { name: '답글' }), '손님이 와요')
        await press(thread.getByRole('button', { name: '답글' }))
        expect(await thread.findByText('손님이 와요')).toBeTruthy()

        await chooseItem(thread.getAllByRole('button', { name: '반응 더하기' })[0]!, THUMB)
        await press(await thread.findByRole('button', { name: `${THUMB}, 1명` }))
        await waitFor(() => expect(hub.talk.threads.get('pack')?.comments[0]?.reactions).toEqual([]))

        await chooseItem(thread.getByRole('button', { name: '김하늘 님의 댓글 메뉴' }), '고치기')
        await writeIn(thread.getByRole('textbox', { name: '고치기' }), '손님이 셋 와요')
        await press(thread.getByRole('button', { name: '저장' }))
        expect(await thread.findByText('손님이 셋 와요')).toBeTruthy()
        expect(thread.getByText('고침')).toBeTruthy()
        await chooseItem(thread.getByRole('button', { name: '김하늘 님의 댓글 메뉴' }), '지우기')
        await waitFor(() => expect(hub.talk.threads.get('pack')?.comments.length).toBe(1))

        await press(thread.getByRole('button', { name: '해결' }))
        await waitFor(() => expect(hub.talk.threads.get('pack')?.resolvedAt).not.toBeNull())
        await waitFor(() => expect(getMarks()).toEqual([]))
    })
})

describe('수정 제안', () => {
    test('블록의 글을 바꾸자고 제안하고 받아들인다', async () => {
        const hub = await start({ threads: [] })
        const editor = await findEditor()
        await act(async () => editor.commands.setTextSelection(2))
        await press(await within(body()).findByRole('button', { name: '댓글 달기' }))
        const pane = await findPane()
        await press(await pane.findByRole('radio', { name: '고치기' }))
        const field = await pane.findByRole('textbox', { name: '고치기' })
        expect((field as HTMLTextAreaElement).value).toBe('우유 두 팩과 빵을 산다')
        await writeIn(field, '우유 한 팩과 빵을 산다')
        await press(pane.getByRole('button', { name: '제안하기' }))

        const thread = await findThread(0)
        expect([...hub.talk.threads.values()][0]).toMatchObject({ blockId: 'milk', suggestion: { type: 'edit', text: '우유 한 팩과 빵을 산다' } })
        await press(thread.getByRole('button', { name: '받아들이기' }))
        await waitFor(() => expect([...hub.talk.threads.values()][0]?.outcome).toBe('accepted'))
    })

    test('블록 아래에 새 글을 넣자고 제안한다', async () => {
        const hub = await start({ threads: [] })
        const editor = await findEditor()
        await act(async () => editor.commands.setTextSelection(2))
        await press(await within(body()).findByRole('button', { name: '댓글 달기' }))
        const pane = await findPane()
        await press(await pane.findByRole('radio', { name: '아래에 넣기' }))
        await writeIn(await pane.findByRole('textbox', { name: '아래에 넣기' }), '- 딸기잼')
        await press(pane.getByRole('button', { name: '제안하기' }))

        const thread = await findThread(0)
        expect([...hub.talk.threads.values()][0]).toMatchObject({
            blockId: 'milk',
            suggestion: { type: 'insert', markdown: '- 딸기잼', position: { after: 'milk' } },
        })
        expect(thread.getByText('- 딸기잼').tagName).toBe('INS')
    })
})

describe('댓글의 첨부', () => {
    test('붙인 파일은 hub 에 올라간 뒤 댓글과 함께 가고, 글 아래에 보인다', async () => {
        const hub = await start({ threads: [] }, '/app/p/trip', false)
        const pane = await openPane()
        const field = await pane.findByRole('textbox', { name: '댓글' })
        const picker = field.closest('form')?.querySelector('input[type=file]')
        if (picker == null) throw new Error('고르는 칸이 없다')
        const files = [new File(['영수증'], '영수증 [12월].pdf', { type: 'application/pdf' }), new File(['그림'], '빵.png', { type: 'image/png' })]
        await act(async () => fireEvent.change(picker, { target: { files } }))
        await press(pane.getByRole('button', { name: '빵.png 빼기' }))
        await press(pane.getByRole('button', { name: '남기기' }))

        await waitFor(() => expect(hub.talk.threads.size).toBe(1), { timeout: 10_000 })
        const [sent] = [...hub.talk.threads.values()]
        expect(sent?.comments[0]?.text).toMatch(/^\[영수증 \\\[12월\\\]\.pdf\]\(\/app\/f\/[^)]+\)$/)
        const thread = await findThread(0)
        expect(thread.getByRole('list', { name: '첨부' }).textContent).toContain('영수증 [12월].pdf')
        expect(pane.queryAllByRole('button', { name: /빼기$/ })).toHaveLength(0)
    })
})

describe('행의 댓글', () => {
    const startRow = (path: string) =>
        start(
            {
                pages: [
                    createMemoPage({ id: 'tasks', kind: 'database', title: '할 일' }),
                    createMemoPage({ id: 'row', title: '우유', parentId: 'tasks', sourceId: 'rows', documentRevision: 1 }),
                ],
                sources: [
                    createMemoSource({
                        id: 'rows',
                        databaseId: 'tasks',
                        properties: [createMemoProperty('title', { id: 'name' }), createMemoProperty('number', { id: 'cost', name: '비용' })],
                    }),
                ],
                views: [createMemoView({ id: 'all', pageId: 'tasks', sourceId: 'rows' })],
                bodies: { row: BODY },
                access: {},
                threads: [createMemoThread({ id: 'price', pageId: 'row', propertyId: 'cost', author: SEOYEON, text: '올랐어요' })],
            },
            path,
        )

    test('데이터베이스 옆에 연 행에서도 속성의 댓글을 읽고 쓴다', async () => {
        const hub = await startRow('/app/p/tasks?row=row')
        const properties = within(await screen.findByRole('region', { name: '속성' }, { timeout: 10_000 }))
        await press(await properties.findByRole('button', { name: '비용의 댓글 1개' }))
        const pane = await findPane()
        const thread = await findThread(0)
        expect(thread.getByText('비용')).toBeDefined()
        await press(thread.getByRole('button', { name: '해결' }))
        await waitFor(() => expect(hub.talk.threads.get('price')?.resolvedAt).not.toBeNull())
        await press(await properties.findByRole('button', { name: '비용에 댓글' }))
        await writeIn(await pane.findByRole('textbox', { name: '댓글' }), '다른 가게는요?')
        await press(pane.getByRole('button', { name: '남기기' }))
        await waitFor(() => expect(hub.talk.threads.size).toBe(2))
        expect([...hub.talk.threads.values()].at(-1)).toMatchObject({ pageId: 'row', propertyId: 'cost', blockId: null })
    })
})

describe('권한', () => {
    test('댓글만 달 수 있으면 고른 글 아래에 버튼이 나온다', async () => {
        const hub = await startAsGuest('commenter')
        const editor = await findEditor()
        expect(editor.isEditable).toBe(false)
        await act(async () => editor.commands.setTextSelection({ from: 1, to: 3 }))
        await press(await within(body()).findByRole('button', { name: '댓글 달기' }))
        const pane = await findPane()
        await writeIn(await pane.findByRole('textbox', { name: '댓글' }), '이건요?')
        await press(pane.getByRole('button', { name: '남기기' }))
        await waitFor(() => expect(hub.talk.threads.size).toBe(3))
    })

    test('보기만 하면 읽기만 한다', async () => {
        await startAsGuest('viewer')
        await openPane()
        const thread = await findThread(0)
        expect(thread.queryByRole('button', { name: '답글' })).toBeNull()
        expect((await findPane()).queryByRole('textbox')).toBeNull()
    })

    test('연결이 없으면 쓴 글을 남겨 둔다', async () => {
        const hub = await start({ threads: [] })
        const pane = await openPane()
        const field = await pane.findByRole('textbox', { name: '댓글' })
        await writeIn(field, '남아 있어야 한다')
        hub.setOffline(true)
        await press(pane.getByRole('button', { name: '남기기' }))
        await waitFor(() => expect(showError).toHaveBeenCalled())
        expect((field as HTMLTextAreaElement).value).toBe('남아 있어야 한다')
    })
})
