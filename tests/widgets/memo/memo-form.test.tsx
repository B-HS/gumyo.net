import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { formSchema, type MemoForm } from '@entities/memo/database/database.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createMemoOption, createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const PATIENCE = { timeout: 10_000 }
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const PROPERTIES = [
    createMemoProperty('title', { id: 'name', name: '이름' }),
    createMemoProperty('select', {
        id: 'coming',
        name: '참석',
        position: 'a1',
        options: [createMemoOption({ id: 'yes', name: '가요' }), createMemoOption({ id: 'no', name: '못 가요', position: 'a1' })],
    }),
    createMemoProperty('text', { id: 'words', name: '남긴 말', position: 'a2' }),
]
const FORM = formSchema.parse({ questions: [{ propertyId: 'name', isRequired: true }, { propertyId: 'coming' }] })

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const write = (element: HTMLElement, value: string) =>
    act(async () => {
        fireEvent.change(element, { target: { value } })
        fireEvent.blur(element)
    })
const findEditor = () => screen.findByRole('region', { name: '질문' }, PATIENCE)

const start = async ({ form = FORM, isLocked = false }: { form?: MemoForm | undefined; isLocked?: boolean } = {}) => {
    const path = '/app/p/party?view=form'
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoPage({ id: 'party', kind: 'database', title: '송년 모임', parentId: 'notes', isReadOnly: isLocked }),
        ],
        sources: [createMemoSource({ id: 'rows', databaseId: 'party', properties: PROPERTIES })],
        views: [
            createMemoView({ id: 'table', pageId: 'party', sourceId: 'rows', name: '받은 답', position: 'a1' }),
            createMemoView({ id: 'form', pageId: 'party', sourceId: 'rows', name: '참석 확인', type: 'form', config: { form } }),
        ],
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
    return { readSaved: () => hub.structure.getView('form')?.config.form }
}

beforeEach(() => {
    window.innerWidth = 1440
})

afterEach(() => {
    cleanup()
    mock.restore()
    window.localStorage.clear()
})

describe('양식 만들기', () => {
    test('질문의 글과 조건을 고치면 답하는 화면에도 보인다', async () => {
        const { readSaved } = await start()
        const editor = await findEditor()
        await press(within(editor).getByRole('button', { name: '참석 고치기' }))
        await write(within(editor).getByLabelText('물어볼 말'), '올 수 있나요?')
        await waitFor(() => expect(readSaved()?.questions[1]).toMatchObject({ text: '올 수 있나요?' }))
        expect(screen.getByRole('radiogroup', { name: '올 수 있나요?' })).toBeTruthy()

        const add = screen.getByRole('button', { name: '질문 더하기' })
        await act(async () => fireEvent.keyDown(add, { key: 'Enter' }))
        await press(await screen.findByRole('menuitem', { name: '남긴 말' }))
        await act(async () => fireEvent.change(await within(editor).findByLabelText('언제 물어볼까요'), { target: { value: 'coming' } }))
        await waitFor(() =>
            expect(readSaved()?.questions[2]).toMatchObject({ propertyId: 'words', shownIf: { propertyId: 'coming', anyOf: ['yes'] } }),
        )

        expect(screen.queryByRole('textbox', { name: '남긴 말' })).toBeNull()
        await press(screen.getByRole('radio', { name: '가요' }))
        expect(screen.getByRole('textbox', { name: '남긴 말' })).toBeTruthy()
    })

    test('질문을 빼면 그 답에 달린 조건도 없어진다', async () => {
        const { readSaved } = await start({
            form: formSchema.parse({
                questions: [{ propertyId: 'coming' }, { propertyId: 'words', shownIf: { propertyId: 'coming', anyOf: ['yes'] } }],
            }),
        })
        const editor = await findEditor()
        await press(within(editor).getByRole('button', { name: '참석 고치기' }))
        await press(within(editor).getByRole('button', { name: '질문 빼기' }))
        await waitFor(() => expect(readSaved()?.questions.map(({ propertyId }) => propertyId)).toEqual(['words']))
        expect(readSaved()?.questions[0]?.shownIf).toBeUndefined()
    })

    test('열고, 주소를 복사한다', async () => {
        const copied: string[] = []
        Object.defineProperty(window.navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async (text: string) => void copied.push(text) },
        })
        const { readSaved } = await start({ form: formSchema.parse({ ...FORM, closesAt: '2020-01-01T00:00:00.000Z' }) })
        await findEditor()
        expect(screen.getByText('닫혀 있습니다. 열면 답을 받기 시작합니다.')).toBeTruthy()

        await press(screen.getByRole('button', { name: '양식 열기' }))
        await waitFor(() => expect(readSaved()).toMatchObject({ isOpen: true, closesAt: null }))
        expect(screen.getByText('열려 있습니다. 답 하나가 행 하나가 됩니다.')).toBeTruthy()

        await press(screen.getByRole('button', { name: '양식의 주소 복사' }))
        expect(copied).toEqual([new URL('/form/form', window.location.origin).href])
        expect(screen.getByRole('link', { name: '답하는 화면 열기' }).getAttribute('href')).toBe('/form/form')
    })

    test('누가 답할 수 있는지와 마감을 정한다', async () => {
        const { readSaved } = await start()
        await findEditor()
        await act(async () => fireEvent.change(screen.getByLabelText('답할 수 있는 사람'), { target: { value: 'signed_in' } }))
        await waitFor(() => expect(readSaved()?.audience).toBe('signed_in'))
        await press(screen.getByRole('switch', { name: '마감 두기' }))
        await waitFor(() => expect(Date.parse(readSaved()?.closesAt ?? '')).toBeGreaterThan(Date.now()))
        await press(screen.getByRole('switch', { name: '누가 답했는지 남기지 않기' }))
        await waitFor(() => expect(readSaved()?.isAnonymous).toBe(true))
        expect(screen.queryByLabelText('답한 사람이 자기 답을')).toBeNull()
    })

    test('잠근 데이터베이스에서는 답하는 화면만 보인다', async () => {
        await start({ isLocked: true })
        expect(await screen.findByRole('radiogroup', { name: '참석' }, PATIENCE)).toBeTruthy()
        expect(screen.queryByRole('region', { name: '질문' })).toBeNull()
        expect(screen.queryByRole('button', { name: '양식 열기' })).toBeNull()
    })
})
