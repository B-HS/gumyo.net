import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createEmptyResumeContent } from '@entities/gumyo/resume-document/resume-content.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const [replace, updateResumeAction, deleteResumeAction] = [mock(), mock(), mock()]

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock(), replace }) }))
mock.module('@entities/gumyo/resume-document/resume-document.action', () => ({ createResumeAction: mock(), updateResumeAction, deleteResumeAction }))
const toast = setUpFakeToast()

const { OwnResumeEditor } = await import('@widgets/gumyo/resume-editor/own-resume-editor.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const LIST_HREF = '/manage/resume?type=cv'
const CONFLICT = { success: false, error: { code: 'RESUME_CONFLICT', message: 'conflict', status: 409 } }

const createResume = (changes: object = {}) => ({
    id: 7,
    userId: 'user-1',
    type: 'cv',
    title: '경력',
    isPublic: false,
    isShownOnSite: false,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    revision: '7.1',
    data: createEmptyResumeContent('cv'),
    ...changes,
})

let stored = createResume()

beforeEach(() => {
    stored = createResume()
    ;[replace, updateResumeAction, deleteResumeAction].forEach((fake) => fake.mockReset())
    updateResumeAction.mockResolvedValue({ success: true, data: { success: true, updatedAt: TIMESTAMP, revision: '7.2' } })
    deleteResumeAction.mockResolvedValue({ success: true, data: { success: true } })
})

afterEach(() => mock.restore())

const openEditor = async (changes: object = {}, isSiteOwner = false) => {
    stored = createResume(changes)
    const calls = stubHub(() => createDataResponse(stored))
    render(
        <TooltipProvider>
            <OwnResumeEditor resumeId={7} listHref={LIST_HREF} isSiteOwner={isSiteOwner} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient()) },
    )
    await screen.findByRole('textbox', { name: 'JSON' })
    return calls
}

const getTitle = () => screen.getByRole<HTMLInputElement>('textbox', { name: '제목' })
const getJson = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON' })
const getSave = () => screen.getByRole<HTMLButtonElement>('button', { name: '저장' })
const type = async (input: HTMLElement, value: string) => act(async () => fireEvent.change(input, { target: { value } }))
const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const editSummary = async (summary: string) => type(getJson(), JSON.stringify({ ...createEmptyResumeContent('cv'), summary }))

test('제목만 고치면 내용을 보내지 않는다', async () => {
    await openEditor()
    expect(getSave().disabled).toBe(true)

    await type(getTitle(), ' 새 제목 ')
    await press('저장')

    await waitFor(() => expect(updateResumeAction).toHaveBeenCalledTimes(1))
    const [id, changes] = updateResumeAction.mock.calls[0]
    expect([id, JSON.parse(JSON.stringify(changes))]).toEqual([7, { type: 'cv', title: '새 제목', revision: '7.1' }])
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalled())
    expect([getTitle().value, getSave().disabled]).toEqual(['새 제목', true])
})

test('간격과 이름의 순서만 다른 JSON 은 고친 것이 아니다', async () => {
    await openEditor()
    const reordered = Object.fromEntries(Object.entries(createEmptyResumeContent('cv')).toReversed())
    await type(getJson(), JSON.stringify(reordered))

    expect(getSave().disabled).toBe(true)
})

test('문법과 모양의 오류를 알리고 저장만 잠근다', async () => {
    await openEditor()

    await type(getJson(), '{\n  "name": \n}')
    expect(screen.getByRole('button', { name: /번째 줄 .*번째 칸/ })).toBeDefined()
    expect(getSave().disabled).toBe(true)

    await type(getJson(), JSON.stringify({ ...createEmptyResumeContent('cv'), name: 1 }))
    expect(screen.getByRole('button', { name: /name.*글자 형식/ })).toBeDefined()
    expect([getSave().disabled, screen.getByRole<HTMLButtonElement>('button', { name: '되돌리기' }).disabled]).toEqual([true, false])
})

test('모양이 틀린 옛 자료도 제목은 고칠 수 있다', async () => {
    await openEditor({ data: { name: '옛 자료' } })
    await type(getTitle(), '새 제목')
    await press('저장')

    await waitFor(() => expect(updateResumeAction).toHaveBeenCalledTimes(1))
    expect(updateResumeAction.mock.calls[0][1].data).toBeUndefined()
})

test('저장하면 빠지는 이름을 알린다', async () => {
    await openEditor()
    await type(getJson(), JSON.stringify({ ...createEmptyResumeContent('cv'), memo: '메모' }))

    expect(screen.getByText(/없는 이름입니다: memo/)).toBeDefined()
})

test('hub 가 거절한 칸을 알리고 입력을 지킨다', async () => {
    updateResumeAction.mockResolvedValue({
        success: false,
        error: {
            code: 'VALIDATION_ERROR',
            message: 'invalid',
            status: 400,
            details: {
                fields: [
                    { path: 'data.summary', reason: 'required' },
                    { path: 'title', reason: 'too_long', limit: 255 },
                ],
            },
        },
    })
    await openEditor()
    await editSummary('고친 요약')
    await press('저장')

    await waitFor(() => expect(screen.getByRole('button', { name: /summary.*필요한 항목입니다/ })).toBeDefined())
    expect(screen.getByText('너무 깁니다.')).toBeDefined()
    expect(getJson().value).toContain('고친 요약')
})

test('먼저 고친 것이 있으면 입력을 지키고, 덮어쓸 때만 force 를 보낸다', async () => {
    updateResumeAction.mockResolvedValueOnce(CONFLICT)
    await openEditor()
    await editSummary('내 요약')
    await press('저장')

    await screen.findByText('다른 곳에서 먼저 고쳤습니다')
    expect(getJson().value).toContain('내 요약')
    expect(updateResumeAction.mock.calls[0][1]).toMatchObject({ revision: '7.1', force: undefined, data: { summary: '내 요약' } })

    await press('내 내용으로 덮어쓰기')
    await waitFor(() => expect(updateResumeAction).toHaveBeenCalledTimes(2))
    expect(updateResumeAction.mock.calls[1][1]).toMatchObject({ force: true, data: { summary: '내 요약' } })
    await waitFor(() => expect(screen.queryByText('다른 곳에서 먼저 고쳤습니다')).toBeNull())
})

test('충돌한 뒤 다시 불러오면 최신 내용과 revision 으로 이어 간다', async () => {
    updateResumeAction.mockResolvedValueOnce(CONFLICT)
    await openEditor()
    await editSummary('내 요약')
    await press('저장')
    await screen.findByText('다른 곳에서 먼저 고쳤습니다')

    stored = createResume({ revision: '7.9', data: { ...createEmptyResumeContent('cv'), summary: '남의 요약' } })
    await press('다시 불러오기')
    await waitFor(() => expect(getJson().value).toContain('남의 요약'))

    await type(getTitle(), '새 제목')
    await press('저장')
    await waitFor(() => expect(updateResumeAction).toHaveBeenCalledTimes(2))
    expect(updateResumeAction.mock.calls[1][1]).toMatchObject({ revision: '7.9', title: '새 제목', data: undefined })
})

test('사이트에 새로 나올 웹 이력서의 내용은 묻고 저장한다', async () => {
    const data = createEmptyResumeContent('web')
    await openEditor({ type: 'web', data }, true)
    await type(getJson(), JSON.stringify({ ...data, skillGroups: [{ name: { ko: '', en: '', jp: '' }, items: [] }] }))
    await press('저장')

    await screen.findByRole('alertdialog', { name: '이력서 사이트의 내용이 바뀝니다' })
    expect(updateResumeAction).not.toHaveBeenCalled()

    fireEvent.click(document.querySelector('[data-slot=confirm-dialog-action]') ?? document.body)
    await waitFor(() => expect(updateResumeAction).toHaveBeenCalledTimes(1))
})

test('표시 중인 이력서의 삭제는 알리고, 확인해야 지운다', async () => {
    await openEditor({ type: 'web', data: createEmptyResumeContent('web'), isShownOnSite: true })
    await press('삭제')

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('이력서 사이트에 표시 중인 이력서입니다.')
    expect(dialog.textContent).toContain('JSON 내려받기')
    expect(deleteResumeAction).not.toHaveBeenCalled()

    fireEvent.click(document.querySelector('[data-slot=confirm-dialog-action]') ?? document.body)
    await waitFor(() => expect(replace).toHaveBeenCalledWith(LIST_HREF))
    expect(deleteResumeAction.mock.calls).toEqual([[7, 'web']])
})

test('없는 이력서는 목록으로 가는 안내를 보인다', async () => {
    stubHub(() => createErrorResponse(404, 'RESUME_NOT_FOUND', 'missing'))
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <OwnResumeEditor resumeId={7} listHref={LIST_HREF} isSiteOwner={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )

    await screen.findByText('이력서를 찾을 수 없습니다')
})
