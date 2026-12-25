import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createCareerHistoryContent, createJapaneseResumeContent, createResumeSummary } from '@tests/support/create-japanese-resume'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('@shared/rirekisyo/ui/paper-font', () => ({ paperFont: { variable: 'paper-font' } }))

const { showSuccess, showError } = setUpFakeToast()
const { DocumentView } = await import('@widgets/rirekisyo/document-view/document-view.client')

const DOCUMENT_ID = 7

const createDocument = (type: 'resume' | 'cv' | 'web', data: unknown) => ({ ...createResumeSummary(DOCUMENT_ID, type), data, revision: '7.1' })
const renderView = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<DocumentView documentId={DOCUMENT_ID} />, { wrapper: createQueryWrapper(client) })
}
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
    document.title = ''
})

afterEach(() => {
    mock.restore()
})

test('읽는 동안 안내하고 종류에 맞는 종이를 그린다', async () => {
    stubHub(() => createDataResponse(createDocument('resume', createJapaneseResumeContent())))
    renderView()
    expect(screen.getByRole('status').textContent).toBe('読み込み中...')

    expect(await screen.findByRole('heading', { name: '履歴書' })).toBeTruthy()
    expect(document.title).toBe('RESUME_見本花子')
    expect(screen.getByRole('link', { name: '編集' }).getAttribute('href')).toBe('/resume/7/edit')
})

test('칸이 빠진 문서도 연다', async () => {
    stubHub(() => createDataResponse(createDocument('cv', { name: '見本 花子' })))
    renderView()

    expect(await screen.findByRole('heading', { name: '職務経歴書' })).toBeTruthy()
    expect(document.title).toBe('CV_見本花子')
})

test('인쇄와 주소 복사를 하고, 복사가 실패하면 실패라고 알린다', async () => {
    stubHub(() => createDataResponse(createDocument('cv', createCareerHistoryContent())))
    const print = mock()
    window.print = print
    const writeText = spyOn(navigator.clipboard, 'writeText').mockResolvedValueOnce()
    renderView()
    await screen.findByRole('heading', { name: '職務経歴書' })

    await press('印刷 / PDF 保存')
    expect(print).toHaveBeenCalledTimes(1)

    await press('URL コピー')
    expect(writeText.mock.calls).toEqual([[window.location.href]])
    expect(showSuccess.mock.calls).toEqual([['URLをコピーしました']])

    writeText.mockRejectedValueOnce(new Error('denied'))
    await press('URL コピー')
    expect(showError.mock.calls).toEqual([['URLをコピーできませんでした']])
})

test.each([
    ['없는 문서', () => createErrorResponse(404, 'RESUME_NOT_FOUND', '거절')],
    ['웹 이력서', () => createDataResponse(createDocument('web', {}))],
])('%s 는 다시 읽게 하지 않는다', async (_name, respond) => {
    stubHub(respond)
    renderView()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('データの取得に失敗しました')
    expect(alert.textContent).toContain('書類が見つかりません。')
    expect(screen.queryByRole('button')).toBeNull()
})

test('읽지 못하면 이유를 알리고 다시 읽는다', async () => {
    let isBroken = true
    stubHub(() =>
        isBroken ? createErrorResponse(500, 'INTERNAL_ERROR', '거절') : createDataResponse(createDocument('cv', createCareerHistoryContent())),
    )
    renderView()
    expect((await screen.findByRole('alert')).textContent).toContain('処理に失敗しました。')

    isBroken = false
    await press('再試行')
    expect(await screen.findByRole('heading', { name: '職務経歴書' })).toBeTruthy()
})
