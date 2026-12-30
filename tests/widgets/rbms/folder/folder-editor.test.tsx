import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import * as navigation from 'next/navigation'
import type { ComponentProps, FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { FolderDetail, FolderItem } from '@entities/rbms/folder/folder.schema'
import type { TableSnapshot } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const push = mock()
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, useRouter: () => ({ replace: mock() }) }))

const { showSuccess, showError } = setUpFakeToast()
const { FolderEditor } = await import('@widgets/rbms/folder/folder-editor')

const { folder: text } = ko.browse
const { conflict: conflictText } = ko.pages.folder
const FOLDER_ID = `uf_${'a'.repeat(30)}`
const FOLDER_PATH = `/api/fe/me/folders/${FOLDER_ID}`
const DOWNLOAD_URL = 'https://bms.hyuns.uk/api/training/tc_1/chart.zip'

const createItem = (digit: string, title: string, overrides: Partial<FolderItem> = {}): FolderItem => ({
    md5: digit.repeat(32),
    sha256: '',
    title,
    artist: '작곡가',
    note: '',
    ...overrides,
})

const FOLDER: FolderDetail = {
    id: FOLDER_ID,
    name: '연습',
    description: '',
    is_public: false,
    position: 0,
    item_count: 2,
    updated_at: 1000,
    items: [createItem('1', '첫 곡', { download_url: DOWNLOAD_URL }), createItem('2', '둘째 곡')],
}
const LEVEL_LABELS = { [FOLDER.items[0]?.md5 ?? '']: '★12', [FOLDER.items[1]?.md5 ?? '']: null }

let stored: FolderDetail
let answerSave: (call: HubCall) => Response

const open = (levelLabels: ComponentProps<typeof FolderEditor>['levelLabels'] = LEVEL_LABELS) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.DETAIL(FOLDER_ID), FOLDER)
    const calls = stubHub((call) => {
        if (call.path === FOLDER_PATH) return createDataResponse(stored)
        return call.method === 'PUT' ? answerSave(call) : createErrorResponse(500, 'INTERNAL', '실패')
    })
    render(
        <TooltipProvider>
            <FolderEditor folderId={FOLDER_ID} levelLabels={levelLabels} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return calls
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const listTitles = () => screen.getAllByRole('button', { name: / 빼기$/ }).map((button) => button.getAttribute('aria-label')?.replace(' 빼기', ''))

beforeEach(() => {
    push.mockClear()
    stored = FOLDER
    answerSave = () => {
        stored = { ...FOLDER, updated_at: 2000, items: FOLDER.items.toReversed() }
        return createDataResponse({ added: 0, removed: 0, skipped: 0, item_count: 2, updated_at: 2000 })
    }
})

afterEach(() => mock.restore())

test('열 때는 난이도표를 부르지 않고, 레벨을 모르는 곡이 있을 때만 부른다', async () => {
    const calls = open()
    expect(screen.getByText('★12')).toBeTruthy()
    expect(calls).toHaveLength(0)

    press(text.editor.importFromTable)
    await screen.findByText(ko.pages.folder.tableImport.loadError)
    expect(calls.map(({ path }) => path)).toEqual(['/api/fe/tables/insane1'])
})

test('난이도표를 읽는 동안 창의 첫 초점은 취소가 아니라 본문이고, 다시 열면 모두 선택이다', async () => {
    open()
    const { promise, resolve: sendTable } = Promise.withResolvers<Response>()
    stubHub(() => promise)
    press(text.editor.importFromTable)

    const loading = await screen.findByRole('status', { name: ko.pages.folder.tableImport.loading })
    expect(document.activeElement).toBe(loading.parentElement)

    const table: TableSnapshot = {
        table: {
            id: 'insane1',
            name: '발광',
            symbol: '★',
            entry_count: 1,
            level_count: 1,
            last_update: '',
            levels: [{ level: '1', count: 1 }],
            standard_paths: { page: '', header: '', data: '' },
            source: null,
        },
        levels: [{ level: '1', entries: [{ md5: '9'.repeat(32), level: '1', title: '표의 곡', artist: '', url: '', url_diff: '', name_diff: '' }] }],
    }
    sendTable(createDataResponse(table))
    expect(await screen.findByRole('button', { name: ko.pages.folder.tableImport.selectAll })).toBeTruthy()
    press(ko.pages.shared.cancel)
    await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0))

    press(text.editor.importFromTable)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: ko.pages.folder.tableImport.selectAll })))
})

test('이름이 길어도 곡 수와 고친 시각은 줄어들지 않는다', () => {
    open()

    expect(screen.getByText(/^2곡 · .+ 수정$/).className.split(' ')).toContain('shrink-0')
})

test('서버가 레벨을 읽지 못했으면 브라우저가 난이도표를 읽는다', async () => {
    const calls = open({})

    await waitFor(() => expect(calls.map(({ path }) => path)).toEqual(['/api/fe/tables/insane1']))
})

test('받는 주소가 있는 곡에만 받기 링크가 있다', () => {
    open()

    expect(screen.getByRole('link', { name: '첫 곡 받기' }).getAttribute('href')).toBe(DOWNLOAD_URL)
    expect(screen.queryAllByRole('link', { name: '둘째 곡 받기' })).toHaveLength(0)
})

test('옮긴 순서를 읽은 시각과 함께 저장하고 저장된 폴더를 따른다', async () => {
    const calls = open()
    press('첫 곡 아래로')
    expect(listTitles()).toEqual(['둘째 곡', '첫 곡'])
    expect(screen.getByText('저장 안 됨 · 순서')).toBeTruthy()

    press(text.editor.save)
    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(text.editor.saved))
    expect(calls.find(({ method }) => method === 'PUT')?.body).toEqual({
        items: [
            { md5: '2'.repeat(32), note: '' },
            { md5: '1'.repeat(32), note: '' },
        ],
        base_updated_at: 1000,
    })
    expect(screen.queryAllByText(/^저장 안 됨/)).toHaveLength(0)
    expect(listTitles()).toEqual(['둘째 곡', '첫 곡'])
})

test('저장하지 못하면 고친 것을 남기고 이유를 보인다', async () => {
    answerSave = () => createErrorResponse(409, 'IR_FOLDER_NAME_TAKEN', '서버의 문장')
    open()
    press('둘째 곡 빼기')
    press(text.editor.save)

    expect((await screen.findByText(new RegExp(`^${ko.pages.folder.error.nameTaken}`))).textContent).toContain('변경은 이 화면에 그대로 있습니다.')
    expect(showError).toHaveBeenCalledWith(ko.pages.folder.error.nameTaken)
    expect(listTitles()).toEqual(['첫 곡'])
})

describe('다른 곳에서 먼저 고친 폴더', () => {
    const openConflict = async () => {
        stored = { ...FOLDER, name: '서버의 이름', updated_at: 1500, items: [createItem('3', '서버의 곡')] }
        answerSave = () => createErrorResponse(409, 'IR_FOLDER_CONFLICT', '서버의 문장')
        const calls = open()
        press('둘째 곡 빼기')
        press(text.editor.save)
        await screen.findByText(conflictText.title)
        return calls
    }

    test('고친 것을 버리지 않고 다른 점을 알린다', async () => {
        await openConflict()

        expect(listTitles()).toEqual(['첫 곡'])
        expect(screen.getByRole('alert').textContent).toContain('서버에만 있는 곡 1곡, 이 화면에만 있는 곡 1곡, 이름(서버: 서버의 이름)')
    })

    test('목록을 내린 채 저장해도 보이게 안내로 초점을 옮긴다', async () => {
        await openConflict()

        expect(document.activeElement).toBe(screen.getByRole('group', { name: conflictText.title }))
        expect(showError).not.toHaveBeenCalledWith(conflictText.title)
    })

    test('창을 연 채 저장하면 가려진 안내 대신 토스트로 알린다', async () => {
        answerSave = () => createErrorResponse(409, 'IR_FOLDER_CONFLICT', '서버의 문장')
        open()
        press('둘째 곡 빼기')
        press(text.editor.addCharts)
        const dialog = await screen.findByRole('dialog')
        fireEvent.keyDown(dialog, { key: 's', ctrlKey: true })

        await waitFor(() => expect(showError).toHaveBeenCalledWith(conflictText.title))
    })

    test('서버 내용을 고르면 서버의 폴더로 바뀐다', async () => {
        await openConflict()
        press(conflictText.useServer)

        expect(listTitles()).toEqual(['서버의 곡'])
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('서버의 이름')
    })

    test('덮어쓰면 서버의 새 시각으로 다시 저장한다', async () => {
        const calls = await openConflict()
        press(conflictText.overwrite)

        await waitFor(() => expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(2))
        expect(calls.findLast(({ method }) => method === 'PUT')?.body).toMatchObject({ base_updated_at: 1500, name: '연습' })
    })
})

test('저장하지 않고 링크로 나가면 묻고, 고친 것이 없으면 묻지 않는다', () => {
    open()
    const link = document.createElement('a')
    link.href = '/leaderboards'
    document.body.append(link)
    link.addEventListener('click', (event) => event.preventDefault())

    fireEvent.click(link)
    expect(screen.queryAllByRole('alertdialog')).toHaveLength(0)

    press('둘째 곡 빼기')
    fireEvent.click(link)
    expect(screen.getByRole('alertdialog').textContent).toContain('변경 1건(빼기 1)이 사라집니다.')

    press(LEAVE_TEXT.ko.confirm)
    expect(push).toHaveBeenCalledWith('/leaderboards')
    link.remove()
})

test.each([
    [404, 'IR_FOLDER_NOT_FOUND', text.notFoundTitle],
    [500, 'INTERNAL', text.loadError],
])('폴더를 받지 못했을 때 %p 를 나눠 보인다', async (status, code, title) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    stubHub(() => createErrorResponse(status, code, '서버의 문장'))
    render(
        <TooltipProvider>
            <FolderEditor folderId={FOLDER_ID} levelLabels={{}} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )

    expect(await screen.findByText(title)).toBeTruthy()
})
