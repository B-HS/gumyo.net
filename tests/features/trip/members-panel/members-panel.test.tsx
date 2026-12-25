import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { TripMembersView, TripMemberView } from '@entities/trip/trip/trip.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import messages from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type Answer = ActionResult<unknown>

const TRIP_ID = 'trip-1'
const DONE = createSuccessBody({ id: TRIP_ID })
const TEXT = messages.tripEditor.members

const createAction = () => mock<(...input: unknown[]) => Promise<Answer>>()
const actions = {
    createTripAction: createAction(),
    createTripFromTemplateAction: createAction(),
    deleteDayAction: createAction(),
    deleteTripAction: createAction(),
    exportTripAction: createAction(),
    importTripAction: createAction(),
    inviteMemberAction: createAction(),
    removeInviteAction: createAction(),
    removeMemberAction: createAction(),
    reorderDaysAction: createAction(),
    saveBookingsAction: createAction(),
    saveDayAction: createAction(),
    saveFlightsAction: createAction(),
    saveInfoSectionsAction: createAction(),
    saveLodgingsAction: createAction(),
    saveScheduleKindsAction: createAction(),
    saveSidebarAction: createAction(),
    saveTripBasicsAction: createAction(),
    toggleTripLikeAction: createAction(),
    updateMemberRoleAction: createAction(),
    updateShareSettingsAction: createAction(),
}
const fetchTripMembers = mock<(tripId: string) => Promise<TripMembersView>>()

mock.module('@entities/trip/trip/trip.action', () => actions)
mock.module('@entities/trip/trip/trip.api', () => ({
    fetchTripDetail: mock(),
    fetchTripLike: mock(),
    fetchTripList: mock(),
    fetchTripMembers,
}))
mockNextIntl(messages)

const { showError } = setUpFakeToast()
const { MembersPanel } = await import('@features/trip/members-panel/members-panel')

notifyManager.setScheduler(queueMicrotask)

const createMember = (userId: string, name: string, role: TripMemberView['role']): TripMemberView => ({
    userId,
    name,
    email: `${userId}@example.com`,
    username: userId,
    image: null,
    role,
})

const VIEW: TripMembersView = {
    members: [createMember('owner', '소유한 사람', 'owner'), createMember('kim', '김편집', 'editor'), createMember('lee', '이열람', 'viewer')],
    invites: [{ id: 'invite-1', email: 'wait@example.com', role: 'viewer', createdAt: '2026-12-25T00:00:00.000Z' }],
}

const renderPanel = () =>
    render(<MembersPanel tripId={TRIP_ID} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })

const getRoleSelect = (name: string) => screen.getByLabelText<HTMLSelectElement>(`${name} 권한`)
const getRemoveButton = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name: `${name} 삭제` })
const getDialog = () => document.querySelector('[data-slot=confirm-dialog]')
const getConfirmButton = () => document.querySelector('[data-slot=confirm-dialog-action]')
const confirmRemoval = () => {
    const button = getConfirmButton()
    if (button) fireEvent.click(button)
}
const submitEmail = (email: string) => {
    fireEvent.change(screen.getByLabelText(TEXT.email), { target: { value: email } })
    fireEvent.click(screen.getByRole('button', { name: TEXT.invite }))
}

beforeEach(() => {
    Object.values(actions).forEach((action) => action.mockReset())
    fetchTripMembers.mockReset()
    fetchTripMembers.mockResolvedValue(VIEW)
})

describe('MembersPanel', () => {
    test('불러오지 못하면 빈 목록과 다른 안내를 보이고 다시 시도할 수 있다', async () => {
        fetchTripMembers.mockRejectedValueOnce(new Error('failed'))
        renderPanel()

        expect(await screen.findByText(TEXT.loadFailed)).toBeDefined()
        expect(screen.queryByText(TEXT.noInvites)).toBeNull()

        fireEvent.click(screen.getByRole('button', { name: messages.common.actions.retry }))
        expect(await screen.findByText('kim@example.com')).toBeDefined()
        expect(screen.queryByText(TEXT.loadFailed)).toBeNull()
    })

    test('소유자의 역할은 바꾸거나 지울 수 없다', async () => {
        renderPanel()
        await screen.findByText('소유한 사람')

        expect(screen.queryByLabelText('소유한 사람 권한')).toBeNull()
        expect(screen.queryByRole('button', { name: '소유한 사람 삭제' })).toBeNull()
        expect(getRoleSelect('김편집').value).toBe('editor')
    })

    test('역할을 바꾸는 동안 누른 행만 잠근다', async () => {
        const answer = Promise.withResolvers<Answer>()
        actions.updateMemberRoleAction.mockReturnValue(answer.promise)
        renderPanel()
        await screen.findByText('김편집')

        fireEvent.change(getRoleSelect('김편집'), { target: { value: 'viewer' } })
        await waitFor(() => expect(getRoleSelect('김편집').disabled).toBe(true))
        expect(getRemoveButton('김편집').disabled).toBe(true)
        expect(getRoleSelect('이열람').disabled).toBe(false)
        expect(getRemoveButton('이열람').disabled).toBe(false)

        await act(async () => answer.resolve(DONE))
        await waitFor(() => expect(getRoleSelect('김편집').disabled).toBe(false))
        expect(actions.updateMemberRoleAction).toHaveBeenCalledWith(TRIP_ID, 'kim', 'viewer')
    })

    test('확인한 뒤에만 멤버를 지우고, 실패하면 확인 창을 남긴다', async () => {
        actions.removeMemberAction.mockResolvedValueOnce(createActionFailure(new ApiError('FORBIDDEN')))
        actions.removeMemberAction.mockResolvedValueOnce(DONE)
        renderPanel()
        await screen.findByText('김편집')

        fireEvent.click(getRemoveButton('김편집'))
        expect(getDialog()?.textContent).toContain('김편집 님은')
        expect(actions.removeMemberAction).not.toHaveBeenCalled()

        confirmRemoval()
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.forbidden))
        await waitFor(() => expect(getConfirmButton()?.getAttribute('aria-busy')).toBeNull())
        expect(getDialog()).not.toBeNull()

        fetchTripMembers.mockResolvedValue({ ...VIEW, members: VIEW.members.filter(({ userId }) => userId !== 'kim') })
        confirmRemoval()
        await waitFor(() => expect(getDialog() === null).toBe(true))
        expect(actions.removeMemberAction).toHaveBeenLastCalledWith(TRIP_ID, 'kim')
        expect(screen.queryByText('kim@example.com')).toBeNull()
    })

    test('초대 취소도 확인을 거친다', async () => {
        actions.removeInviteAction.mockResolvedValue(DONE)
        renderPanel()

        fireEvent.click(await screen.findByRole('button', { name: 'wait@example.com 초대 취소' }))
        expect(getDialog()?.textContent).toContain('wait@example.com 님은')
        expect(actions.removeInviteAction).not.toHaveBeenCalled()

        fetchTripMembers.mockResolvedValue({ ...VIEW, invites: [] })
        confirmRemoval()
        expect(await screen.findByText(TEXT.noInvites)).toBeDefined()
        expect(actions.removeInviteAction).toHaveBeenCalledWith(TRIP_ID, 'invite-1')
    })

    test('틀린 이메일은 번역한 문구로 막고, 초대한 뒤에만 입력을 비운다', async () => {
        actions.inviteMemberAction.mockResolvedValueOnce(createActionFailure(new ApiError('VALIDATION_ERROR', 'error.ownerAlreadyMember')))
        actions.inviteMemberAction.mockResolvedValueOnce(createSuccessBody({ kind: 'invite', inviteId: 'invite-2' }))
        renderPanel()
        const input = screen.getByLabelText<HTMLInputElement>(TEXT.email)

        submitEmail('틀린 주소')
        expect(await screen.findByText(messages.validation.emailInvalid)).toBeDefined()
        expect(actions.inviteMemberAction).not.toHaveBeenCalled()

        submitEmail('new@example.com')
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.ownerAlreadyMember))
        expect(input.value).toBe('new@example.com')

        submitEmail('new@example.com')
        await waitFor(() => expect(input.value).toBe(''))
        expect(actions.inviteMemberAction).toHaveBeenLastCalledWith(TRIP_ID, { email: 'new@example.com', role: 'editor' })
    })
})
