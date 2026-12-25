import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@shared/trip/constants/model-example'
import ko from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type Answer = ActionResult<{ id: string }>

const TRIP_ID = 'trip-1'
const CREATED: Answer = { success: true, data: { id: TRIP_ID } }
const { labels, templateTitle } = ko.trips.create

const createTripAction = mock<(input: unknown) => Promise<Answer>>()
const createTripFromTemplateAction = mock<(input: unknown) => Promise<Answer>>()
const push = mock()

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push }), usePathname: () => '/trips/new' }))
mock.module('@shared/i18n/navigation', () => ({ useRouter: () => ({ push }), Link: 'a' }))
mock.module('@entities/trip/trip/trip.action', () => ({
    createTripAction,
    createTripFromTemplateAction,
    deleteDayAction: mock(),
    deleteTripAction: mock(),
    exportTripAction: mock(),
    importTripAction: mock(),
    inviteMemberAction: mock(),
    removeInviteAction: mock(),
    removeMemberAction: mock(),
    reorderDaysAction: mock(),
    saveBookingsAction: mock(),
    saveDayAction: mock(),
    saveFlightsAction: mock(),
    saveInfoSectionsAction: mock(),
    saveLodgingsAction: mock(),
    saveScheduleKindsAction: mock(),
    saveSidebarAction: mock(),
    saveTripBasicsAction: mock(),
    toggleTripLikeAction: mock(),
    updateMemberRoleAction: mock(),
    updateShareSettingsAction: mock(),
}))

const { showError } = setUpFakeToast()
const { TripCreateWidget } = await import('@widgets/trip/trip-create/trip-create-widget')

const renderWidget = () => {
    const QueryWrapper = createQueryWrapper(new QueryClient())
    render(
        <QueryWrapper>
            <TooltipProvider>
                <TripCreateWidget />
            </TooltipProvider>
        </QueryWrapper>,
    )
}

const getSubmit = () => screen.getByRole('button', { name: labels.submit })
const getTemplateButton = () => screen.getByRole('button', { name: new RegExp(templateTitle) })
const typeText = (name: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })

const typeDate = (name: string, value: string) => {
    fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }))
    fireEvent.change(screen.getByPlaceholderText('YYYY.MM.DD'), { target: { value } })
    fireEvent.keyDown(screen.getByPlaceholderText('YYYY.MM.DD'), { key: 'Enter' })
}

const fillForm = (endDate = '2026.12.28') => {
    typeText(labels.title, '오사카')
    typeText(labels.destination, '간사이')
    typeDate(labels.startDate, '2026.12.25')
    typeDate(labels.endDate, endDate)
}

const getErrors = () => screen.queryAllByRole('alert').map(({ textContent }) => textContent)

MotionGlobalConfig.skipAnimations = true

beforeEach(() => {
    push.mockClear()
    createTripAction.mockReset().mockResolvedValue(CREATED)
    createTripFromTemplateAction.mockReset().mockResolvedValue(CREATED)
})

test('빈 폼은 칸마다 오류를 보이고 보내지 않는다', async () => {
    renderWidget()
    fireEvent.click(getSubmit())

    await waitFor(() =>
        expect(getErrors()).toEqual([
            ko.validation.titleRequired,
            ko.validation.required,
            ko.validation.tripStartDateRequired,
            ko.validation.tripEndDateRequired,
        ]),
    )
    expect(createTripAction).not.toHaveBeenCalled()
})

test('긴 제목과 거꾸로 된 날짜는 이유를 번역해 보인다', async () => {
    renderWidget()
    fillForm('2026.12.24')
    typeText(labels.title, '가'.repeat(121))
    fireEvent.click(getSubmit())

    await waitFor(() => expect(getErrors()).toEqual([ko.validation.tripTitleTooLong, ko.validation.endDateBeforeStart]))
    expect(createTripAction).not.toHaveBeenCalled()
})

test('나라와 도시를 순서대로 보내고 편집 화면으로 간다', async () => {
    renderWidget()
    fillForm()
    expect(screen.getByRole('button', { name: '1번째 나라 삭제' }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: labels.addCountry }))
    typeText(`${labels.city} 2`, '교토')
    fireEvent.click(getSubmit())

    await waitFor(() => expect(push.mock.calls).toEqual([[`/trips/${TRIP_ID}/edit`]]))
    expect(createTripAction.mock.calls).toEqual([
        [
            expect.objectContaining({
                title: '오사카',
                destination: '간사이',
                eyebrow: null,
                periodNote: null,
                startDate: '2026-12-25',
                endDate: '2026-12-28',
                destinations: [
                    { countryCode: 'JP', city: null },
                    { countryCode: 'JP', city: '교토' },
                ],
            }),
        ],
    ])
})

test('예시는 연달아 누르거나 만든 뒤에 다시 눌러도 하나만 만든다', async () => {
    renderWidget()
    act(() => {
        getTemplateButton().click()
        getTemplateButton().click()
    })
    await waitFor(() => expect(push.mock.calls).toEqual([[`/trips/${TRIP_ID}`]]))
    fireEvent.click(getTemplateButton())

    expect(createTripFromTemplateAction.mock.calls).toEqual([[MODEL_EXAMPLE_TRIP_TEMPLATE]])
    expect(getSubmit().hasAttribute('disabled')).toBe(true)
})

test('만들지 못하면 입력을 남기고 다시 보낼 수 있다', async () => {
    createTripAction.mockResolvedValueOnce(createActionFailure(new ApiError('INTERNAL_ERROR')))
    renderWidget()
    fillForm()
    fireEvent.click(getSubmit())
    await waitFor(() => expect(showError.mock.calls).toEqual([[ko.error.internal]]))
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: labels.title }).value).toBe('오사카')

    fireEvent.click(getSubmit())
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1))
    expect(createTripAction).toHaveBeenCalledTimes(2)
})
