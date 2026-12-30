import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import * as downloadInFrameModule from '@shared/lib/download-in-frame'
import memoKo from '@shared/memo/messages/ko.json'
import { createDriveAsset } from '@tests/support/create-drive-item'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import type { FakeCalendar, FakeLink } from '@tests/support/fake-memo-calendar'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { createMailboxMessage } from '@tests/support/mail/create-mailbox-data'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'
import { waitForSearch } from '@tests/support/wait-for-search'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }
const downloadInFrame = mock()

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mock.module('@shared/lib/download-in-frame', () => ({ ...downloadInFrameModule, downloadInFrame }))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const MAIL: FakeLink = {
    id: 'c1',
    pageId: 'plan',
    kind: 'mail',
    messageId: 12,
    title: '견적서',
    detail: { accountId: 3, from: { name: '김서연', address: 'kim@example.com' }, snippet: null, receivedAt: '2027-01-04T01:00:00.000Z' },
}
const ARTICLE: FakeLink = {
    id: 'c2',
    pageId: 'plan',
    kind: 'article',
    articleId: 7,
    title: '새 모델',
    detail: { url: 'https://example.com/a', sourceValue: 'example.com', publishedAt: '2027-01-03T00:00:00.000Z' },
}
const FILE: FakeLink = {
    id: 'c3',
    pageId: 'plan',
    kind: 'file',
    assetId: 9,
    title: '예산.xlsx',
    detail: { mimeType: 'application/vnd.ms-excel', type: 'document', sizeBytes: 2048, folderId: 'f1', thumbnail: null },
}
const GONE: FakeLink = { id: 'c4', pageId: 'plan', kind: 'file', assetId: 10, title: '지운 파일.png', detail: null }
const createPost = (status: string): FakeLink => ({
    id: 'c5',
    pageId: 'plan',
    kind: 'post',
    postId: 54,
    title: '회의 준비',
    detail: { status, publishedAt: null, updatedAt: '2027-01-04T01:00:00.000Z' },
})

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const openMenu = (element: HTMLElement) => act(async () => fireEvent.keyDown(element, { key: 'Enter' }))

type Answer = NonNullable<Parameters<typeof setUpFakeMemoHub>[0]['answer']>

const start = async (calendar: Partial<FakeCalendar> = {}, answer?: Answer) => {
    window.history.replaceState(null, '', '/app/p/plan?in=notes')
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'plan', title: '회의 준비', parentId: 'notes', seq: 2 }),
        ],
        calendar,
        answer,
    })
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress='/app/p/plan?in=notes' defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    return hub
}

const findConnected = () => screen.findByRole('region', { name: '이은 것' }, PATIENCE)
const chooseItem = async (name: string) => {
    await openMenu(await screen.findByRole('button', { name: '더 보기' }, PATIENCE))
    await press(await screen.findByRole('menuitem', { name }, PATIENCE))
    return within(await screen.findByRole('dialog', { name }, PATIENCE))
}

/** Keeps the message of a failed try short, because writing out a dialog takes seconds. */
const waitUntilClosed = () =>
    waitFor(() => {
        if (screen.queryByRole('dialog') !== null) throw new Error('창이 아직 열려 있다')
    }, PATIENCE)

beforeEach(() => {
    window.innerWidth = 1440
    downloadInFrame.mockClear()
})

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('메모의 제목 아래', () => {
    test('메일과 기사와 글은 그 사이트로 가고 지워진 것은 열리지 않는다', async () => {
        await start({ links: [MAIL, ARTICLE, createPost('draft'), GONE] })
        const connected = within(await findConnected())
        const getHref = (name: RegExp) => connected.getByRole('link', { name }).getAttribute('href')
        expect(getHref(/견적서.*김서연/)).toBe('https://mail.gumyo.net/ko/mail?accountId=3&messageId=12')
        expect(getHref(/새 모델/)).toBe('https://trend.gumyo.net/article/7')
        expect(getHref(/블로그 초안/)).toBe('https://blog.gumyo.net/edit/54')
        expect(connected.getByText('지워졌거나 볼 수 없음')).toBeDefined()
        expect(connected.queryByRole('button', { name: /^지운 파일.png(?!: 연결 끊기)/ })).toBeNull()
    })

    test('저장소의 파일은 창에서 보고 내려받는다', async () => {
        await start({ links: [FILE] }, ({ pathname }) =>
            pathname === '/api/drive/assets/9/download-url'
                ? createDataResponse({ url: 'https://files.example.com/9', name: '예산.xlsx', expiresAt: null })
                : null,
        )
        await press(within(await findConnected()).getByRole('button', { name: /예산.xlsx.*2.0 KB/ }))
        const dialog = within(await screen.findByRole('dialog', { name: '예산.xlsx' }, PATIENCE))
        expect(dialog.getByRole('link', { name: /저장소에서 보기/ }).getAttribute('href')).toBe('https://storage.gumyo.net/storage?folder=f1')
        await press(dialog.getByRole('button', { name: '내려받기' }))
        await waitFor(() => expect(downloadInFrame).toHaveBeenCalledWith('https://files.example.com/9'), PATIENCE)
    })
})

describe('다른 사이트의 것 잇기', () => {
    test('메일을 찾아 잇는다', async () => {
        const hub = await start({
            mails: [createMailboxMessage({ id: 12, subject: '견적서' }), createMailboxMessage({ id: 13, subject: '초대장' })],
        })
        const dialog = await chooseItem('일정, 메일, 파일 잇기')
        await press(dialog.getByRole('radio', { name: '메일' }))
        fireEvent.change(await dialog.findByRole('searchbox', { name: '메일 찾기' }), { target: { value: '견적' } })
        await waitForSearch(hub.calls, '/api/mail/messages/search', '견적')
        await press(await dialog.findByRole('button', { name: /견적서/ }, PATIENCE))
        expect(await within(await findConnected()).findByRole('link', { name: /견적서/ }, PATIENCE)).toBeDefined()
        expect(hub.calendar.listLinks()).toMatchObject([{ pageId: 'plan', kind: 'mail', messageId: 12 }])
    })

    test('저장소의 파일을 잇고 끊는다', async () => {
        const hub = await start({ files: [createDriveAsset({ id: 9, originalName: '바다.jpg' })] })
        const dialog = await chooseItem('일정, 메일, 파일 잇기')
        await press(dialog.getByRole('radio', { name: '저장소의 파일' }))
        await press(await dialog.findByRole('button', { name: /바다.jpg/ }, PATIENCE))
        const connected = within(await findConnected())
        expect(hub.calendar.listLinks()).toMatchObject([{ kind: 'file', assetId: 9 }])
        await press(await connected.findByRole('button', { name: '바다.jpg: 연결 끊기' }, PATIENCE))
        await waitFor(() => expect(hub.calendar.listLinks()).toEqual([]), PATIENCE)
    })
})

describe('블로그 초안으로 보내기', () => {
    const DRAFT_PATH = '/api/memo/pages/plan/blog-draft'
    const sent = { connection: { ...createPost('draft') }, missingFileCount: 2 }

    test('처음이면 새 초안을 만들고 빠진 그림의 수를 알린다', async () => {
        const hub = await start({}, ({ pathname }) => (pathname === DRAFT_PATH ? createDataResponse(sent) : null))
        const dialog = await chooseItem('블로그 초안으로 보내기')
        expect(dialog.getByText(/공개는 블로그에서 직접 합니다/)).toBeDefined()
        await press(dialog.getByRole('button', { name: '초안으로 보내기' }))
        await waitUntilClosed()
        const [call] = hub.calls.filter(({ path }) => path === DRAFT_PATH)
        expect(call?.body).toEqual({ id: expect.any(String), isNew: true, overwrites: false })
    })

    test('그림이 많아 나중에 다시 오라고 하면 같은 번호로 이어서 보낸다', async () => {
        const hub = await start({}, ({ pathname }) => {
            if (pathname !== DRAFT_PATH) return null
            if (hub.calls.filter(({ path }) => path === DRAFT_PATH).length < 2)
                return Response.json({ success: false, error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503, headers: { 'Retry-After': '1' } })
            return createDataResponse({ ...sent, missingFileCount: 1, missingFiles: [{ name: '파도.mp4', reason: 'tooLarge' }] })
        })
        const dialog = await chooseItem('블로그 초안으로 보내기')
        expect(dialog.getByText('댓글과 다른 메모로 가는 링크는 빠집니다. 그림과 첨부는 함께 갑니다.')).toBeDefined()
        await press(dialog.getByRole('button', { name: '초안으로 보내기' }))
        await waitUntilClosed()
        const ids = hub.calls.filter(({ path }) => path === DRAFT_PATH).map(({ body }) => body)
        expect(ids).toHaveLength(2)
        expect(ids[0]).toEqual(ids[1])
    })

    test('블로그에서 고친 글은 물어본 뒤에만 덮어쓴다', async () => {
        const hub = await start({ links: [createPost('draft')] }, ({ pathname, body }) => {
            if (pathname !== DRAFT_PATH) return null
            const isForced = typeof body === 'object' && body !== null && 'overwrites' in body && body.overwrites === true
            return isForced ? createDataResponse(sent) : createErrorResponse(409, 'BLOG_POST_CONFLICT', '고친 글')
        })
        await findConnected()
        const dialog = await chooseItem('블로그 초안으로 보내기')
        await press(dialog.getByRole('button', { name: '초안으로 보내기' }))
        expect(await dialog.findByText('블로그에서 고친 글입니다', undefined, PATIENCE)).toBeDefined()
        await press(dialog.getByRole('button', { name: '덮어쓰기' }))
        await waitUntilClosed()
        const bodies = hub.calls.filter(({ path }) => path === DRAFT_PATH).map(({ body }) => body)
        expect(bodies).toMatchObject([
            { isNew: false, overwrites: false },
            { isNew: false, overwrites: true },
        ])
    })

    test('공개를 예약한 글에는 보내지 않고 새 초안은 만들 수 있다', async () => {
        const hub = await start({ links: [createPost('scheduled')] }, ({ pathname }) => (pathname === DRAFT_PATH ? createDataResponse(sent) : null))
        await findConnected()
        const dialog = await chooseItem('블로그 초안으로 보내기')
        expect(await dialog.findByText('공개를 예약한 글입니다', undefined, PATIENCE)).toBeDefined()
        expect(dialog.getByRole('button', { name: '초안으로 보내기' }).hasAttribute('disabled')).toBe(true)
        await press(dialog.getByRole('radio', { name: '새 초안 만들기' }))
        await press(dialog.getByRole('button', { name: '초안으로 보내기' }))
        await waitUntilClosed()
        expect(hub.calls.find(({ path }) => path === DRAFT_PATH)?.body).toMatchObject({ isNew: true })
    })
})
