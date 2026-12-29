import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Editor } from '@tiptap/core'
import * as Y from 'yjs'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MemoAccess } from '@entities/memo/access/access.schema'
import { readPresence, type TextCursor, writePresence } from '@entities/memo/live/presence.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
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
            pageId: 'trip',
            pageTitle: '장보기',
            isInherited: false,
        },
    ],
    invites: [],
    requests: [],
}

const start = async (isShared = true) => {
    window.history.replaceState(null, '', '/app/p/trip')
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모' }),
            createMemoPage({ id: 'trip', title: '장보기', parentId: 'notes', isShared, documentRevision: 1 }),
        ],
        bodies: { trip: [{ type: 'paragraph', attrs: { id: 'milk' }, content: [{ type: 'text', text: '우유와 빵을 산다' }] }] },
        access: { trip: ACCESS },
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress='/app/p/trip' defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    const text = await screen.findByRole<HTMLElement & { editor: Editor }>('textbox', { name: '메모 본문' })
    await waitFor(() => expect(text.textContent).toContain('우유와 빵을 산다'))
    return { hub, text }
}

/** The hub answers the connection that listens for the page. */
const connect = async (hub: Awaited<ReturnType<typeof start>>['hub']) => {
    await waitFor(() => expect(hub.live.addresses.at(-1)?.searchParams.get('pages')).toBe('trip'), { timeout: 3000 })
    await act(async () => hub.live.tell('changed', { seq: 1 }))
}

const getCursorAt = (hub: Awaited<ReturnType<typeof start>>['hub'], from: number, to: number): TextCursor => {
    const line = hub.getText('trip').get(0)
    if (!(line instanceof Y.XmlElement)) throw new Error('no line')
    const words = line.get(0)
    if (!(words instanceof Y.XmlText)) throw new Error('no words')
    const write = (index: number) => toBase64(Y.encodeRelativePosition(Y.createRelativePositionFromTypeIndex(words, index)))
    return { anchor: write(from), head: write(to) }
}

const findIndex = (hub: Awaited<ReturnType<typeof start>>['hub'], place: string) => {
    const { doc } = hub.getText('trip')
    return doc === null ? null : Y.createAbsolutePositionFromRelativePosition(Y.decodeRelativePosition(fromBase64(place)), doc)?.index
}

const comeIn = (hub: Awaited<ReturnType<typeof start>>['hub'], cursor: TextCursor | null, { userId = 'u1', clientId = 'tab-2' } = {}) =>
    act(async () => hub.live.tell('presence', { userId, clientId, pageId: 'trip', state: toBase64(writePresence(cursor)) }))

const getCarets = (text: HTMLElement) => [...text.querySelectorAll<HTMLElement>('.memo-peer-name')].map(({ dataset }) => dataset.name)

beforeEach(() => {
    window.innerWidth = 1440
})
afterEach(cleanup)

test('shows who else is on the page and where they are, and takes them away when they leave', async () => {
    const { hub, text } = await start()
    await connect(hub)
    await waitFor(() => expect(hub.presences).toHaveLength(1))

    await comeIn(hub, getCursorAt(hub, 0, 2))
    await waitFor(() => expect(getCarets(text)).toEqual(['김서연']))
    expect(text.querySelector('.memo-peer-choice')?.textContent).toBe('우유')
    expect(screen.getByRole('img', { name: '함께 보는 중: 김서연' })).toBeTruthy()

    act(() => {
        text.editor.commands.insertContentAt(1, '꼭 ')
    })
    expect(text.querySelector('.memo-peer-choice')?.textContent).toBe('우유')

    await comeIn(hub, null, { userId: USER.id, clientId: 'phone' })
    await comeIn(hub, null, { userId: 'u9', clientId: 'tab-9' })
    expect(screen.getByRole('img', { name: '함께 보는 중: 김서연, 나의 다른 화면, 다른 사람' })).toBeTruthy()

    await act(async () => hub.live.tell('presence', { userId: 'u1', clientId: 'tab-2', pageId: 'trip', state: null }))
    expect(getCarets(text)).toEqual([])
    expect(screen.getByRole('img', { name: '함께 보는 중: 나의 다른 화면, 다른 사람' })).toBeTruthy()
})

test('sends the cursor of the user only once somebody else is there', async () => {
    const { hub, text } = await start()
    await connect(hub)
    await waitFor(() => expect(hub.presences).toHaveLength(1))
    await comeIn(hub, null)
    act(() => {
        text.focus()
        fireEvent.focus(text)
        text.editor.commands.setTextSelection({ from: 1, to: 3 })
    })

    await waitFor(() => expect(hub.presences.length).toBeGreaterThan(1), { timeout: 3000 })
    const { state } = hub.presences.at(-1)!
    const cursor = readPresence(fromBase64(state ?? ''))
    expect([cursor?.anchor, cursor?.head].map((place) => findIndex(hub, place ?? ''))).toEqual([0, 2])
})

test('looks for nobody on a page that only the user sees', async () => {
    const { hub } = await start(false)
    await connect(hub)
    await comeIn(hub, null)
    expect(hub.presences).toEqual([])
    expect(screen.queryByRole('img', { name: /함께 보는 중/ })).toBeNull()
})
