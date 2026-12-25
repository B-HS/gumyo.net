import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createEmptyResumeContent } from '@entities/gumyo/resume-document/resume-content.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const [replace, setResumeVisibilityAction, deleteAnyResumeAction] = [mock(), mock(), mock()]

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock(), replace }) }))
mock.module('@entities/gumyo/resume-document/resume-document.action', () => ({ setResumeVisibilityAction, deleteAnyResumeAction }))
const toast = setUpFakeToast()

const { AdminResumeViewer } = await import('@widgets/gumyo/resume-editor/admin-resume-viewer.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const LIST_HREF = '/admin/resumes?type=resume&page=2'
const PHONE = '000-1234-5678'
const ALL_PERMISSIONS = { canWrite: true, canDelete: true, canOpenUsers: true }
const EMPTY = createEmptyResumeContent('resume')
const RESUME = {
    id: 7,
    userId: 'user-1',
    userEmail: 'member@example.com',
    type: 'resume',
    title: '지원용',
    isPublic: false,
    isShownOnSite: false,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    data: { ...EMPTY, name: '이름', contact: { ...EMPTY.contact, phone: PHONE } },
}
const createRefusal = (code: string, status: number) => ({ success: false, error: { code, message: code, status } })

const renderViewer = (respond: () => Response, permissions = ALL_PERMISSIONS, resumeId: number | null = RESUME.id) => {
    const calls = stubHub(respond)
    render(
        <TooltipProvider>
            <AdminResumeViewer resumeId={resumeId} listHref={LIST_HREF} {...permissions} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const openViewer = async (changes: object = {}, permissions = ALL_PERMISSIONS) => {
    const calls = renderViewer(() => createDataResponse({ ...RESUME, ...changes }), permissions)
    await screen.findByRole('textbox', { name: 'JSON' })
    return calls
}

const press = async (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const confirmDelete = async () => act(async () => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' })))

beforeEach(() => {
    ;[replace, setResumeVisibilityAction, deleteAnyResumeAction].forEach((fake) => fake.mockReset())
    deleteAnyResumeAction.mockResolvedValue({ success: true, data: { id: RESUME.id } })
})

afterEach(() => mock.restore())

test('개인정보는 눌러야 화면에 들어오고, 내용은 고칠 수 없다', async () => {
    const calls = await openViewer()
    const json = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'JSON' })

    expect(calls[0]?.path).toBe('/api/resume/admin/7')
    expect(json.readOnly).toBe(true)
    expect(json.value).toContain('이름')
    expect([json.value.includes(PHONE), document.body.innerHTML.includes(PHONE)]).toEqual([false, false])

    await press('개인정보 보기')
    expect(json.value).toContain(PHONE)

    await press('개인정보 가리기')
    expect([json.value.includes(PHONE), document.body.innerHTML.includes(PHONE)]).toEqual([false, false])
})

test('삭제하면 조건이 있는 목록으로 돌아간다', async () => {
    await openViewer()
    await press('삭제')
    expect(deleteAnyResumeAction).not.toHaveBeenCalled()

    await confirmDelete()
    expect(deleteAnyResumeAction.mock.calls).toEqual([[7, 'resume', false]])
    await waitFor(() => expect(replace).toHaveBeenCalledWith(LIST_HREF))
})

test('그 사이에 표시되어 거절되면 다시 묻고, 확인한 뒤에만 force 를 보낸다', async () => {
    deleteAnyResumeAction.mockResolvedValueOnce(createRefusal('RESUME_SHOWN_ON_SITE', 409))
    await openViewer()
    await press('삭제')
    await confirmDelete()

    await waitFor(() => expect(screen.getByRole('alertdialog').textContent).toContain('이력서 사이트의 내용이 바뀝니다'))
    expect([deleteAnyResumeAction.mock.calls.length, replace.mock.calls.length]).toEqual([1, 0])

    await confirmDelete()
    await waitFor(() => expect(deleteAnyResumeAction.mock.calls[1]).toEqual([7, 'resume', true]))
})

test('권한이 없으면 공개는 글자로만 보이고 삭제가 없다', async () => {
    await openViewer({}, { canWrite: false, canDelete: false, canOpenUsers: false })

    expect([screen.queryAllByRole('switch').length, screen.queryAllByRole('button', { name: '삭제' }).length]).toEqual([0, 0])
    expect(screen.getByText('비공개')).toBeDefined()
    expect(screen.queryAllByRole('link', { name: RESUME.userEmail })).toHaveLength(0)
})

test('없는 이력서와 숫자가 아닌 주소는 안내와 목록 링크를 보인다', async () => {
    renderViewer(() => createErrorResponse(404, 'RESUME_NOT_FOUND', 'missing'))
    expect(await screen.findByRole('heading', { name: '이력서를 찾을 수 없습니다' })).toBeDefined()

    const calls = renderViewer(() => createDataResponse(RESUME), ALL_PERMISSIONS, null)
    expect(screen.getAllByRole('heading', { name: '이력서를 찾을 수 없습니다' })).toHaveLength(2)
    expect(calls).toHaveLength(0)
    expect(toast.showError).not.toHaveBeenCalled()
})
