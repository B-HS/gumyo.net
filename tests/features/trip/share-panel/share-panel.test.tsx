import { beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import messages from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type Answer = ActionResult<unknown>

const TRIP_ID = 'trip-1'
const TEXT = messages.tripEditor.share
const ORIGIN = 'https://trip.gumyo.net'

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

mock.module('@entities/trip/trip/trip.action', () => actions)
mockNextIntl(messages)
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock() }) }))

const { showError } = setUpFakeToast()
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { SharePanel } = await import('@features/trip/share-panel/share-panel')

notifyManager.setScheduler(queueMicrotask)

const TestScreen: FC<{ savedSlug: string | null }> = ({ savedSlug }) => (
    <TooltipProvider>
        <FormScope scope={useSaveScope()}>
            <SharePanel tripId={TRIP_ID} defaultValues={{ isPublic: false, slug: savedSlug ?? undefined }} savedSlug={savedSlug} />
        </FormScope>
    </TooltipProvider>
)

const renderPanel = (savedSlug: string | null) => render(<TestScreen savedSlug={savedSlug} />, { wrapper: createQueryWrapper(new QueryClient()) })

const getSlug = () => screen.getByLabelText<HTMLInputElement>(TEXT.shareAddress)
const getShareUrl = () => document.querySelector('[data-slot=share-url]')?.textContent
const pressSave = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

beforeEach(() => Object.values(actions).forEach((action) => action.mockReset()))

test('주소가 없으면 복사와 열기를 막고, 저장하면 만들어진 주소를 폼에 넣는다', async () => {
    actions.updateShareSettingsAction.mockResolvedValue(createSuccessBody({ isPublic: true, slug: 'osaka-abc' }))
    renderPanel(null)

    expect(getShareUrl()).toBe(TEXT.slugAfterSave)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.copyLink }).disabled).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.openNewTab }).disabled).toBe(true)

    fireEvent.click(screen.getByLabelText(TEXT.enablePublicLink))
    await pressSave()

    await waitFor(() => expect(getSlug().value).toBe('osaka-abc'))
    expect(actions.updateShareSettingsAction).toHaveBeenCalledWith(TRIP_ID, { isPublic: true, slug: undefined })
    expect(screen.getByLabelText(TEXT.enablePublicLink).getAttribute('aria-checked')).toBe('true')
})

test('치는 주소는 미리 보이고, 여는 링크는 저장된 주소다', () => {
    renderPanel('saved-trip')
    fireEvent.change(getSlug(), { target: { value: 'next-trip' } })

    expect(getShareUrl()).toBe(`${ORIGIN}/s/next-trip`)
    expect(screen.getByRole('link', { name: TEXT.openNewTab }).getAttribute('href')).toBe(`${ORIGIN}/s/saved-trip`)
})

test('틀린 주소는 보내지 않고, 겹치는 주소는 입력을 남긴다', async () => {
    actions.updateShareSettingsAction.mockResolvedValue(createActionFailure(new ApiError('VALIDATION_ERROR', 'error.slugTaken')))
    renderPanel('saved-trip')

    fireEvent.change(getSlug(), { target: { value: '틀린 주소' } })
    await pressSave()
    await waitFor(() => expect(getSlug().getAttribute('aria-invalid')).toBe('true'))
    expect(actions.updateShareSettingsAction).not.toHaveBeenCalled()

    fireEvent.change(getSlug(), { target: { value: 'taken-trip' } })
    await pressSave()
    await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.slugTaken))
    expect(getSlug().value).toBe('taken-trip')
})
