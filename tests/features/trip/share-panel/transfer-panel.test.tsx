import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import * as downloadBlobModule from '@shared/lib/download-blob'
import { MODEL_EXAMPLE_TRIP_TEMPLATE } from '@shared/trip/constants/model-example'
import messages from '@shared/trip/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

type Answer = ActionResult<unknown>

const TRIP_ID = 'trip-1'
const TEXT = messages.tripEditor.share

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

const { showSuccess, showError } = setUpFakeToast()
const downloadBlob = spyOn(downloadBlobModule, 'downloadBlob')
const { TransferPanel } = await import('@features/trip/share-panel/transfer-panel')

notifyManager.setScheduler(queueMicrotask)

const renderPanel = (shareSlug: string | null = null) =>
    render(<TransferPanel tripId={TRIP_ID} shareSlug={shareSlug} />, { wrapper: createQueryWrapper(new QueryClient()) })

const selectFile = (text: string) =>
    fireEvent.change(screen.getByLabelText(TEXT.import, { selector: 'input' }), { target: { files: [new File([text], 'trip.json')] } })
const getDialog = () => document.querySelector('[data-slot=confirm-dialog]')
const confirmImport = async () => {
    const button = await waitFor(() => {
        const element = document.querySelector('[data-slot=confirm-dialog-action]')
        if (!element || element.getAttribute('aria-busy')) throw new Error('확인 버튼이 없다')
        return element
    })
    fireEvent.click(button)
}

beforeEach(() => {
    Object.values(actions).forEach((action) => action.mockReset())
    downloadBlob.mockReset().mockReturnValue(undefined)
})

test('내보낸 파일의 이름은 공유 주소이고, 그대로 다시 가져올 수 있다', async () => {
    actions.exportTripAction.mockResolvedValue(createSuccessBody(MODEL_EXAMPLE_TRIP_TEMPLATE))
    renderPanel('osaka-trip')
    fireEvent.click(screen.getByRole('button', { name: TEXT.export }))

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith(messages.tripEditor.exportSuccess))
    const [blob, fileName] = downloadBlob.mock.calls[0]
    expect(fileName).toBe('trip-osaka-trip.json')

    selectFile(await blob.text())
    await waitFor(() => expect(getDialog()?.textContent).toContain(MODEL_EXAMPLE_TRIP_TEMPLATE.title))
})

test('확인한 뒤에만 교체하고, 실패하면 확인 창을 남긴다', async () => {
    actions.importTripAction.mockResolvedValueOnce(createActionFailure(new ApiError('FORBIDDEN')))
    actions.importTripAction.mockResolvedValueOnce(createSuccessBody({ id: TRIP_ID }))
    renderPanel()
    selectFile(JSON.stringify(MODEL_EXAMPLE_TRIP_TEMPLATE))

    await waitFor(() => expect(getDialog()?.textContent).toContain(TEXT.replaceWarning))
    expect(actions.importTripAction).not.toHaveBeenCalled()

    await confirmImport()
    await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.forbidden))
    expect(getDialog()).not.toBeNull()

    await confirmImport()
    await waitFor(() => expect(getDialog() === null).toBe(true))
    expect(actions.importTripAction).toHaveBeenCalledTimes(2)
    expect(document.activeElement?.textContent).toBe(TEXT.import)
})

test('틀린 JSON 은 첫 오류의 자리를 알리고 확인 창을 열지 않는다', async () => {
    renderPanel()

    selectFile('트립 아님')
    await waitFor(() => expect(showError).toHaveBeenLastCalledWith(TEXT.invalidJson))

    selectFile(JSON.stringify({ ...MODEL_EXAMPLE_TRIP_TEMPLATE, flights: [{ direction: 'x' }] }))
    await waitFor(() => expect(showError).toHaveBeenLastCalledWith(TEXT.invalidJsonAt.replace('{path}', 'flights[0].direction')))
    expect(getDialog()).toBeNull()
})
