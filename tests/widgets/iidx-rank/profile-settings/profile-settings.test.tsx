import { beforeEach, afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import type { MyProfile } from '@entities/iidx-rank/profile/profile.dto'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import { SAVE_BAR_TEXT } from '@shared/constants/save-bar-text'
import { VIEWER_CHANGED_ERROR_CODE } from '@shared/constants/hub-viewer'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const PROFILE: MyProfile = {
    userId: '11111111-1111-4111-8111-111111111111',
    handle: 'player',
    name: '플레이어',
    bio: '',
    avatarKey: null,
    avatarUrl: null,
    isPublic: true,
}
const AVATAR_KEY = 'avatar/22222222-2222-4222-8222-222222222222.png'

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const push = mock()
const refetchSession = mock()
const originalFetch = globalThis.fetch

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: { useSession: () => ({ refetch: refetchSession }) } }))
mock.module('@entities/iidx-rank/auth/use-viewer-identity', () => ({
    useViewerIdentity: (viewerId: string | null) => ({ isAligned: true, viewerId }),
}))
mock.module('@widgets/iidx-rank/auth/sign-in-prompt', () => ({ SignInPrompt: ({ title }: { title: string }) => <p>{title}</p> }))
mock.module('@widgets/iidx-rank/eamusement-import/eamusement-import', () => ({ EamusementImport: () => null }))
mock.module('@widgets/iidx-rank/login-methods/login-methods', () => ({ LoginMethods: () => null }))
mock.module('@widgets/iidx-rank/blocked-users/blocked-users', () => ({ BlockedUsers: () => <a href='/board'>게시판</a> }))
const { showSuccess, showError } = setUpFakeToast()

const { ProfileSettings } = await import('@widgets/iidx-rank/profile-settings/profile-settings')

let respondToSave: () => Response | Promise<Response>
let respondToRead: () => Response

const openSettings = (profile: MyProfile | null = PROFILE) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (profile) queryClient.setQueryData(IIDX_QUERY_KEY.PROFILE.ME, profile)
    render(<ProfileSettings initialUserId={PROFILE.userId} initialProfile={null} />, { wrapper: createQueryWrapper(queryClient) })
    return queryClient
}

const getField = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
const type = (name: string, value: string) => fireEvent.change(getField(name), { target: { value } })
const getSave = () => screen.getByRole<HTMLButtonElement>('button', { name: '저장' })
const getSaves = () => request.mock.calls.filter(([, init]) => init?.method === 'PATCH')
const save = () => act(async () => fireEvent.click(getSave()))
const selectAvatar = (file: File) =>
    act(async () => fireEvent.change(screen.getByLabelText(ko.settings.avatarLabel, { selector: 'input' }), { target: { files: [file] } }))

beforeEach(() => {
    respondToSave = () => createDataResponse(PROFILE)
    respondToRead = () => createDataResponse(PROFILE)
    request.mockReset()
    refetchSession.mockReset()
    push.mockReset()
    request.mockImplementation(async (input, init) => {
        if (String(input).includes('/api/uploads')) return createDataResponse({ id: AVATAR_KEY, url: `/api/files/${AVATAR_KEY}` })
        return init?.method === 'PATCH' ? respondToSave() : respondToRead()
    })
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
})

afterEach(() => {
    globalThis.fetch = originalFetch
})

test('쓰는 중에 다시 불러오기가 실패해도 입력이 남는다', async () => {
    const queryClient = openSettings()
    type(ko.settings.bioLabel, '쓰던 소개')
    respondToRead = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')
    await act(async () => queryClient.invalidateQueries({ queryKey: IIDX_QUERY_KEY.PROFILE.ME }))

    expect(queryClient.getQueryState(IIDX_QUERY_KEY.PROFILE.ME)?.status).toBe('error')
    expect(getField(ko.settings.bioLabel).value).toBe('쓰던 소개')
})

test('계정 메뉴가 같은 조회를 먼저 시작했어도 서버가 폼을 그린다', () => {
    const queryClient = new QueryClient()
    queryClient.getQueryCache().build(queryClient, { queryKey: IIDX_QUERY_KEY.PROFILE.ME })
    const Wrapper = createQueryWrapper(queryClient)
    const html = renderToString(
        <Wrapper>
            <ProfileSettings initialUserId={PROFILE.userId} initialProfile={PROFILE} />
        </Wrapper>,
    )

    expect(html).toContain('<form')
    expect(html).not.toContain(ko.settings.loading)
})

test('처음부터 불러오지 못하면 다시 시도할 수 있다', async () => {
    respondToRead = () => createErrorResponse(500, 'INTERNAL_ERROR', '실패')
    openSettings(null)
    expect(await screen.findByText(ko.settings.loadErrorTitle)).toBeDefined()

    respondToRead = () => createDataResponse(PROFILE)
    fireEvent.click(screen.getByRole('button', { name: ko.common.retry }))
    await waitFor(() => expect(getField(ko.settings.nameLabel).value).toBe(PROFILE.name))
})

test('저장은 화면의 계정을 함께 보내고, 그동안 더 쓴 글을 지우지 않는다', async () => {
    const { promise, resolve } = Promise.withResolvers<Response>()
    respondToSave = () => promise
    openSettings()
    expect(getSave().disabled).toBe(true)
    type(ko.settings.nameLabel, '새 이름')
    await save()
    type(ko.settings.bioLabel, '저장하는 동안 쓴 글')
    await act(async () => resolve(createDataResponse({ ...PROFILE, name: '새 이름' })))

    await waitFor(() => expect(refetchSession).toHaveBeenCalledTimes(1))
    const [[, init]] = getSaves()
    expect(new Headers(init?.headers).get(VIEWER_ID_HEADER)).toBe(PROFILE.userId)
    expect(JSON.parse(String(init?.body))).toEqual({ name: '새 이름', handle: 'player', bio: '', isPublic: true, avatarKey: null })
    expect(showSuccess.mock.calls).toEqual([[ko.settings.saveSuccess]])
    expect(getField(ko.settings.nameLabel).value).toBe('새 이름')
    expect(getField(ko.settings.bioLabel).value).toBe('저장하는 동안 쓴 글')
    expect(screen.getByText(SAVE_BAR_TEXT.ko.dirty)).toBeDefined()
})

test('이미 쓰는 핸들은 그 칸에만 알리고 초점을 옮긴다', async () => {
    respondToSave = () => createErrorResponse(409, 'HANDLE_TAKEN', '사용 중')
    openSettings()
    type(ko.settings.handleLabel, 'taken_one')
    await save()

    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(ko.settings.handleTaken))
    expect(document.activeElement).toBe(getField(ko.settings.handleLabel))
    expect(screen.getByText(SAVE_BAR_TEXT.ko.invalid)).toBeDefined()
})

test.each([
    [VIEWER_CHANGED_ERROR_CODE, 409, ko.auth.viewerChanged],
    ['INTERNAL_ERROR', 500, ko.settings.saveError],
])('저장이 %s 로 실패하면 이유를 알리고 입력을 남긴다', async (code, status, message) => {
    respondToSave = () => createErrorResponse(status, code, '실패')
    openSettings()
    type(ko.settings.nameLabel, '새 이름')
    await save()

    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(message))
    expect(getField(ko.settings.nameLabel).value).toBe('새 이름')
    expect(getSave().disabled).toBe(false)
})

test('빈 사진은 이유를 알리고 올리지 않는다', async () => {
    openSettings()
    await selectAvatar(new File([], 'empty.png', { type: 'image/png' }))

    expect(showError.mock.calls).toEqual([[ko.common.emptyFile]])
    expect(request).not.toHaveBeenCalled()
})

test('사진만 바꿔도 저장할 수 있고 되돌리면 처음 값이 된다', async () => {
    openSettings()
    await selectAvatar(new File(['png'], 'photo.png', { type: 'image/png' }))
    await waitFor(() => expect(getSave().disabled).toBe(false))
    await save()
    await waitFor(() => expect(getSaves()).toHaveLength(1))
    expect(JSON.parse(String(getSaves()[0][1]?.body)).avatarKey).toBe(AVATAR_KEY)

    await screen.findByText(new RegExp(SAVE_BAR_TEXT.ko.saved))
    type(ko.settings.nameLabel, '되돌릴 이름')
    fireEvent.click(screen.getByRole('button', { name: SAVE_BAR_TEXT.ko.reset }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: SAVE_BAR_TEXT.ko.reset }))
    await waitFor(() => expect(getField(ko.settings.nameLabel).value).toBe(PROFILE.name))
})

test('저장하지 않고 링크를 누르면 묻고, 머무르면 입력이 남는다', async () => {
    openSettings()
    type(ko.settings.nameLabel, '쓰던 이름')
    fireEvent.click(screen.getByRole('link', { name: '게시판' }))

    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: LEAVE_TEXT.ko.cancel }))
    expect(push).not.toHaveBeenCalled()
    expect(getField(ko.settings.nameLabel).value).toBe('쓰던 이름')
})

test('저장한 뒤 고쳐서 다시 저장하면 새 값을 보낸다', async () => {
    respondToSave = () => createDataResponse({ ...PROFILE, name: '첫 이름' })
    openSettings()
    type(ko.settings.nameLabel, '첫 이름')
    await save()
    await screen.findByText(new RegExp(SAVE_BAR_TEXT.ko.saved))

    type(ko.settings.nameLabel, '둘째 이름')
    await save()
    await waitFor(() => expect(getSaves()).toHaveLength(2))
    expect(JSON.parse(String(getSaves()[1][1]?.body)).name).toBe('둘째 이름')
})

test.each([
    [429, 'RATE_LIMITED', ko.common.uploadRateLimited],
    [503, 'FILE_STORAGE_UNAVAILABLE', ko.common.uploadStorageUnavailable],
    [500, 'INTERNAL_ERROR', ko.settings.avatarUploadError],
])('사진 올리기가 %i 로 실패하면 이유를 나누어 알린다', async (status, code, message) => {
    openSettings()
    request.mockImplementation(async () => createErrorResponse(status, code, '실패'))
    await selectAvatar(new File(['png'], 'photo.png', { type: 'image/png' }))

    await waitFor(() => expect(showError.mock.calls).toEqual([[message]]))
})
