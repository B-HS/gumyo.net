import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { type HubCall, stubHub } from '@tests/support/stub-hub'

const [replace, setResumeVisibilityAction, deleteAnyResumeAction] = [mock(), mock(), mock()]

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/resumes',
    useRouter: () => ({ push: mock(), replace }),
}))
mock.module('@entities/gumyo/resume-document/resume-document.action', () => ({ setResumeVisibilityAction, deleteAnyResumeAction }))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { adminResumeListSchema } = await import('@widgets/gumyo/resume-list/resume-list-query')
const { AdminResumeList } = await import('@widgets/gumyo/resume-list/admin-resume-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const HIDDEN = {
    id: 7,
    userId: 'user-1',
    userEmail: 'member@example.com',
    type: 'cv',
    title: '경력',
    isPublic: false,
    isShownOnSite: false,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}
const SHOWN = { ...HIDDEN, id: 8, type: 'web', title: '사이트 이력서', isPublic: true, isShownOnSite: true }
const SHOWN_REFUSAL = { success: false, error: { code: 'RESUME_SHOWN_ON_SITE', message: 'shown', status: 409 } }
const MISSING_REFUSAL = { success: false, error: { code: 'RESUME_NOT_FOUND', message: 'missing', status: 404 } }
const ALL_PERMISSIONS = { canWrite: true, canDelete: true, canListUsers: false, canOpenUsers: false }

const createPage = (call: HubCall) => {
    const page = Number(new URLSearchParams(call.path.split('?')[1]).get('page'))
    return Response.json({ success: true, data: [HIDDEN, SHOWN], pagination: { page, limit: 20, total: 22, totalPages: 2 } })
}

const openList = async (search = '', permissions = ALL_PERMISSIONS) => {
    const calls = stubHub(createPage)
    render(
        <TooltipProvider>
            <AdminResumeList query={parseListQuery(adminResumeListSchema, search)} {...permissions} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByRole('link', { name: HIDDEN.title })
    return calls
}

const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

beforeEach(() => {
    ;[replace, setResumeVisibilityAction, deleteAnyResumeAction].forEach((fake) => fake.mockReset())
    setResumeVisibilityAction.mockImplementation(async (id: number, isPublic: boolean) => ({
        success: true,
        data: { ...(id === SHOWN.id ? SHOWN : HIDDEN), isPublic },
    }))
    deleteAnyResumeAction.mockImplementation(async (id: number) => ({ success: true, data: { id } }))
})

afterEach(() => mock.restore())

test('주소의 조건으로 읽고, 상세 링크가 그 조건과 쪽을 싣는다', async () => {
    const calls = await openList('q=이력&type=cv&isPublic=false&userId=user-1&page=2')

    const [path, search] = calls[0]?.path.split('?') ?? []
    expect(path).toBe('/api/resume/admin')
    expect(Object.fromEntries(new URLSearchParams(search))).toEqual({
        q: '이력',
        type: 'cv',
        isPublic: 'false',
        userId: 'user-1',
        page: '2',
    })

    const href = screen.getByRole('link', { name: HIDDEN.title }).getAttribute('href') ?? ''
    expect(href.startsWith('/admin/resumes/7?list=')).toBe(true)
    expect(new URLSearchParams(new URLSearchParams(href.split('?')[1]).get('list') ?? '').get('page')).toBe('2')
    expect(['검색어', '종류', '공개', '사용자'].every((name) => screen.getByRole('link', { name: `${name} 조건 빼기` }))).toBe(true)
})

test('공개는 원하는 값을 보내고, 요청 중에는 그 행만 잠근다', async () => {
    const reply = Promise.withResolvers<unknown>()
    setResumeVisibilityAction.mockImplementation(() => reply.promise)
    await openList()

    const toggle = screen.getByRole('switch', { name: '경력 공개' })
    fireEvent.click(toggle)
    await waitFor(() => expect(toggle.getAttribute('aria-busy')).toBe('true'))
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(toggle)
    expect(setResumeVisibilityAction.mock.calls).toEqual([[7, true]])
    expect(screen.getByRole('switch', { name: '사이트 이력서 공개' }).hasAttribute('aria-busy')).toBe(false)

    await act(async () => reply.resolve({ success: true, data: { ...HIDDEN, isPublic: true } }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('공개로 바꿨습니다.'))
})

test('표시 중인 이력서의 공개는 사이트에 계속 나온다고 알린 뒤 바꾼다', async () => {
    await openList()

    fireEvent.click(screen.getByRole('switch', { name: '사이트 이력서 공개' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('공개 여부를 바꿔도 사이트에는 계속 나옵니다.')
    expect(setResumeVisibilityAction).not.toHaveBeenCalled()

    press('비공개로 바꾸기')
    await waitFor(() => expect(setResumeVisibilityAction.mock.calls).toEqual([[8, false]]))
})

test('삭제는 묻고 보내며, 표시 중인 것은 사이트가 바뀐다고 알리고 force 를 보낸다', async () => {
    await openList()

    fireEvent.click(screen.getByRole('button', { name: '경력 삭제' }))
    expect(screen.getByRole('alertdialog').textContent).not.toContain('이력서 사이트의 내용이 바뀝니다')
    press('취소')
    expect(deleteAnyResumeAction).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: '사이트 이력서 삭제' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('지우면 이력서 사이트의 내용이 바뀝니다.')
    press('삭제')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(deleteAnyResumeAction.mock.calls).toEqual([[8, 'web', true]])
})

test('그 사이에 표시되어 거절되면 같은 창에서 다시 묻고, 확인한 뒤에만 force 를 보낸다', async () => {
    deleteAnyResumeAction.mockResolvedValueOnce(SHOWN_REFUSAL)
    await openList()

    fireEvent.click(screen.getByRole('button', { name: '경력 삭제' }))
    press('삭제')
    await waitFor(() => expect(screen.getByRole('alertdialog').textContent).toContain('이력서 사이트의 내용이 바뀝니다'))
    expect(deleteAnyResumeAction.mock.calls).toEqual([[7, 'cv', false]])

    await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' }).hasAttribute('aria-busy')).toBe(false))
    press('삭제')
    await waitFor(() => expect(deleteAnyResumeAction.mock.calls[1]).toEqual([7, 'cv', true]))
})

test('이미 없는 이력서는 성공으로 알리지 않고 창을 닫은 뒤 목록을 다시 읽는다', async () => {
    deleteAnyResumeAction.mockResolvedValueOnce(MISSING_REFUSAL)
    const calls = await openList()

    fireEvent.click(screen.getByRole('button', { name: '경력 삭제' }))
    press('삭제')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(toast.showSuccess).not.toHaveBeenCalled()
    expect(toast.showError).toHaveBeenCalledWith('이미 없는 항목입니다.')
    await waitFor(() => expect(calls).toHaveLength(2))
})

test('바꾸고 지울 권한이 없으면 스위치와 삭제가 없다', async () => {
    await openList('', { ...ALL_PERMISSIONS, canWrite: false, canDelete: false })

    expect(screen.queryAllByRole('switch')).toHaveLength(0)
    expect(screen.queryAllByRole('button', { name: '경력 삭제' })).toHaveLength(0)
})
