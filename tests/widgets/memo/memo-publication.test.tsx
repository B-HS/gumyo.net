import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { NEW_PUBLICATION } from '@entities/memo/publication/publication'
import type { Publication } from '@entities/memo/publication/publication.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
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

const PUBLICATION: Publication = {
    ...NEW_PUBLICATION,
    pageId: 'trip',
    slug: 'jeju-trip',
    title: '우리 여행',
    createdAt: '2026-12-29T08:31:00.000Z',
}

const PATIENCE = { timeout: 10_000 }
const originalIndexedDb = globalThis.indexedDB
const copied: string[] = []

const start = async (path: string, publications: readonly Publication[] = []) => {
    window.history.replaceState(null, '', path)
    const isPublished = (id: string) => publications.some(({ pageId }) => pageId === id)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'trip', title: '제주 3일', parentId: 'notes', isPublished: isPublished('trip') }),
            createMemoPage({ id: 'hotels', title: '숙소', parentId: 'trip' }),
            createMemoPage({ id: 'plan', title: '계획', parentId: 'notes', isPublished: isPublished('plan') }),
        ],
        publications,
    })
    /** The IndexedDB of the tests cannot store the files of the DOM of the tests, so everything stays in the memory. */
    Reflect.deleteProperty(globalThis, 'indexedDB')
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

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const body = () => screen.getByRole('region', { name: '메모 본문' })
/** The screen behind the dialog is hidden from the queries by role. */
const readNotice = () => document.querySelector('[data-slot="publication-notice"]')?.textContent ?? ''
const openDialog = async (name: string) => {
    await press(await within(body()).findByRole('button', { name }))
    const dialog = await screen.findByRole('dialog', { name: '공유' })
    const tab = within(dialog).getByRole('radio', { name: '웹에 배포' })
    if (tab.getAttribute('aria-checked') !== 'true') await press(tab)
    await within(dialog).findByRole('textbox', { name: '주소' })
    return within(dialog)
}

beforeEach(() => {
    copied.length = 0
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void copied.push(text) } })
})

afterEach(() => {
    cleanup()
    mock.restore()
    Object.assign(globalThis, { indexedDB: originalIndexedDb })
})

describe('웹에 배포', () => {
    test('배포하면 주소를 복사하고 본문 위에 알린다', async () => {
        const hub = await start('/app/p/trip')
        const dialog = await openDialog('공유')
        expect(dialog.getByText('아래에 있는 페이지 1개가 함께 공개됩니다')).toBeTruthy()
        await press(dialog.getByRole('switch', { name: '검색 엔진에 보이기' }))
        fireEvent.change(dialog.getByRole('textbox', { name: '주소' }), { target: { value: 'Jeju Trip' } })
        await press(dialog.getByRole('button', { name: '배포하기' }))

        await dialog.findByRole('link', { name: '열어 보기' })
        expect(hub.publications.get('trip')).toMatchObject({ slug: 'jeju-trip', isIndexed: true, includesChildren: true, audience: 'anyone' })
        expect(copied).toEqual([`${window.location.origin}/p/jeju-trip`])
        await waitFor(() => expect(readNotice()).toBe('배포됨/p/jeju-trip'))
        expect((await screen.findAllByRole('link', { name: /배포한 메모/, hidden: true })).length).toBeGreaterThan(0)
    })

    test('설정 하나를 바꾸면 나머지는 그대로 둔다', async () => {
        const hub = await start('/app/p/trip', [PUBLICATION])
        const dialog = await openDialog('배포됨')
        await press(dialog.getByRole('switch', { name: '하위 페이지도 배포' }))
        await waitFor(() => expect(hub.publications.get('trip')).toMatchObject({ slug: 'jeju-trip', includesChildren: false, title: '우리 여행' }))

        await press(dialog.getByRole('button', { name: '더 정하기' }))
        await press(dialog.getByRole('switch', { name: '로그인한 사람만 보기' }))
        await waitFor(() => expect(hub.publications.get('trip')?.audience).toBe('signed_in'))
        expect(dialog.getByRole('switch', { name: '검색 엔진에 보이기' }).hasAttribute('disabled')).toBe(true)
    })

    test('이미 쓰는 주소로는 바꾸지 않는다', async () => {
        const hub = await start('/app/p/trip', [PUBLICATION, { ...PUBLICATION, pageId: 'plan', slug: 'plan-2027' }])
        const dialog = await openDialog('배포됨')
        const input = dialog.getByRole('textbox', { name: '주소' })
        fireEvent.change(input, { target: { value: 'x' } })
        expect(dialog.getByRole('button', { name: '주소 바꾸기' }).hasAttribute('disabled')).toBe(true)

        fireEvent.change(input, { target: { value: 'plan-2027' } })
        await press(dialog.getByRole('button', { name: '주소 바꾸기' }))
        await waitFor(() => expect(dialog.getByRole('button', { name: '주소 바꾸기' }).getAttribute('aria-busy')).toBeNull())
        expect(hub.publications.get('trip')?.slug).toBe('jeju-trip')
        expect(input).toHaveProperty('value', 'plan-2027')

        fireEvent.change(input, { target: { value: 'jeju-2027' } })
        await press(dialog.getByRole('button', { name: '주소 바꾸기' }))
        await dialog.findByRole('button', { name: '주소 복사' })
        expect(hub.publications.get('trip')?.slug).toBe('jeju-2027')
    })

    test('주소와 함께 보일 제목과 설명과 그림을 정한다', async () => {
        const hub = await start('/app/p/trip', [PUBLICATION])
        const dialog = await openDialog('배포됨')
        expect(await dialog.findByText('128')).toBeTruthy()
        await press(dialog.getByRole('button', { name: '더 정하기' }))

        const title = dialog.getByRole('textbox', { name: '제목' })
        expect(title).toHaveProperty('value', '우리 여행')
        fireEvent.change(title, { target: { value: ' ' } })
        await act(async () => fireEvent.blur(title))
        await waitFor(() => expect(hub.publications.get('trip')?.title).toBeNull(), PATIENCE)
        const description = dialog.getByRole('textbox', { name: '설명' })
        fireEvent.change(description, { target: { value: '사흘 동안의 계획' } })
        await act(async () => fireEvent.blur(description))
        await waitFor(() => expect(hub.publications.get('trip')?.description).toBe('사흘 동안의 계획'), PATIENCE)

        const picker = document.querySelector('[role=dialog] input[type=file]')
        if (picker === null) throw new Error('no picker')
        await act(async () => fireEvent.change(picker, { target: { files: [new File(['그림'], '바다.png', { type: 'image/png' })] } }))
        await press(await dialog.findByRole('button', { name: '대표 그림 빼기' }, PATIENCE))
        await waitFor(() => expect(hub.publications.get('trip')?.imageFileId).toBeNull(), PATIENCE)
    })

    test('다른 사이트에 넣을 코드를 복사한다', async () => {
        await start('/app/p/trip', [PUBLICATION])
        const dialog = await openDialog('배포됨')
        await press(dialog.getByRole('button', { name: '더 정하기' }))
        await press(dialog.getByRole('button', { name: '코드 복사' }))
        expect(copied[0]).toStartWith(`<iframe src="${window.location.origin}/embed/jeju-trip" title="우리 여행"`)
        await press(dialog.getByRole('switch', { name: '로그인한 사람만 보기' }))
        await waitFor(() => expect(dialog.queryByRole('button', { name: '코드 복사' })).toBeNull(), PATIENCE)
    })

    test('배포를 멈추면 다시 배포할 수 있다', async () => {
        const hub = await start('/app/p/trip', [PUBLICATION])
        const dialog = await openDialog('배포됨')
        await press(dialog.getByRole('button', { name: '배포 멈추기' }))
        await dialog.findByRole('button', { name: '배포하기' })
        expect(hub.publications.size).toBe(0)
        await waitFor(() => expect(hub.getPage('trip')?.isPublished).toBe(false))
        await waitFor(() => expect(readNotice()).toBe(''))
    })

    test('위 페이지와 함께 배포된 메모에도 알린다', async () => {
        await start('/app/p/hotels', [PUBLICATION])
        await waitFor(() => expect(body().textContent).toContain('위 페이지와 함께 배포됨'))
        expect(within(body()).getByRole('link', { name: '/p/jeju-trip' }).getAttribute('href')).toBe('/p/jeju-trip/hotels')
    })

    test('배포한 메모만 모아 본다', async () => {
        await start('/app/publications', [PUBLICATION])
        const list = await screen.findByRole('region', { name: '메모 목록' })
        await within(list).findByText('제주 3일')
        expect(within(list).queryByText('계획')).toBeNull()
        expect(within(list).queryByRole('button', { name: '새 메모' })).toBeNull()
    })
})
