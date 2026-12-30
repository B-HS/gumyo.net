import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { zodResolver } from '@hookform/resolvers/zod'
import { QueryClient, useQuery } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import type { TripEditorTab, TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

const navigation = await import('next/navigation')
const fetchTripDetail = mock()
const replace = mock()
let search = ''

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock() }), useSearchParams: () => new URLSearchParams(search) }))
mock.module('@shared/i18n/navigation', () => ({ Link: 'a', useRouter: () => ({ replace }) }))
mock.module('@entities/trip/trip/trip.query', () => ({
    useTripDetail: (tripId: string) => useQuery({ queryKey: TRIP_QUERY_KEY.TRIP.DETAIL(tripId), queryFn: fetchTripDetail }),
}))
mockNextIntl(ko)

const { TripForm } = await import('@features/trip/form/trip-form')
const { TripEditorWidget } = await import('@widgets/trip/trip-editor/trip-editor-widget')

const TRIP_ID = 'trip-1'
const DETAIL = {
    title: '오사카',
    viewerRole: 'owner',
    sidebarLinks: [],
    flights: [{}, {}],
    lodgings: [{}],
    scheduleKinds: [],
    days: [],
    bookings: [],
    infoSections: [],
}
const saveForm = mock(async (values: { name: string }) => values)
const schema = z.object({ name: z.string() })

const BasicsTab: FC<TripEditorTabProps> = ({ detail }) => {
    'use no memo'
    const form = useForm({ resolver: zodResolver(schema), defaultValues: { name: detail.title } })

    return (
        <TripForm form={form} label='기본' onSubmit={saveForm}>
            <input aria-label='이름' {...form.register('name')} />
        </TripForm>
    )
}

const TABS = [
    { id: 'basics', labelKey: 'tabs.basics', render: BasicsTab },
    { id: 'travel', labelKey: 'tabs.travel', render: () => <p>항공 화면</p> },
    { id: 'share', labelKey: 'tabs.share', render: () => <p>공유 화면</p> },
] as const satisfies readonly TripEditorTab[]

const renderEditor = (detail?: object) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (detail) queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.DETAIL(TRIP_ID), detail)
    const editor = () => (
        <TooltipProvider>
            <TripEditorWidget tripId={TRIP_ID} isUploadEnabled tabs={TABS} />
        </TooltipProvider>
    )
    const { rerender } = render(editor(), { wrapper: createQueryWrapper(queryClient) })
    return () => rerender(editor())
}

const typeName = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value } })
const pressTab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 })
const answer = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const isAsked = () => screen.queryByRole('alertdialog') !== null

beforeEach(() => {
    search = ''
    replace.mockReset()
    fetchTripDetail.mockReset()
    saveForm.mockClear()
})

describe('편집 화면의 탭', () => {
    test('바뀐 것이 없으면 묻지 않고 주소의 탭을 바꾼다', () => {
        renderEditor(DETAIL)
        pressTab('항공·숙소 3')

        expect(isAsked()).toBe(false)
        expect(replace).toHaveBeenCalledWith('/trips/trip-1/edit?tab=travel', { scroll: false })
    })

    test('바뀐 입력이 있으면 먼저 묻고, 계속 편집하면 입력과 탭이 그대로다', async () => {
        renderEditor(DETAIL)
        typeName('교토')
        pressTab('항공·숙소 3')
        expect(isAsked()).toBe(true)

        await answer(LEAVE_TEXT.ko.cancel)
        expect(isAsked()).toBe(false)
        expect(replace).not.toHaveBeenCalled()
        expect(screen.getByRole<HTMLInputElement>('textbox', { name: '이름' }).value).toBe('교토')
    })

    test('바뀐 입력이 있을 때 방향키로 옮긴 초점은 묻지 않는다', () => {
        renderEditor(DETAIL)
        typeName('교토')
        fireEvent.focus(screen.getByRole('tab', { name: '항공·숙소 3' }))

        expect(isAsked()).toBe(false)
    })

    test('초점이 있는 탭에서 Enter 를 누르면 묻고, 그 Enter 가 확인 창의 버튼까지 누르지 않게 막는다', () => {
        renderEditor(DETAIL)
        typeName('교토')
        const isDefaultKept = fireEvent.keyDown(screen.getByRole('tab', { name: '항공·숙소 3' }), { key: 'Enter' })

        expect([isDefaultKept, isAsked()]).toEqual([false, true])
    })

    test('나가기로 하면 저장하지 않고 옮긴다', async () => {
        renderEditor(DETAIL)
        typeName('교토')
        pressTab('항공·숙소 3')
        await answer(LEAVE_TEXT.ko.confirm)

        expect(replace).toHaveBeenCalledTimes(1)
        expect(saveForm).not.toHaveBeenCalled()
    })

    test('주소의 탭을 열고, 모르는 이름이면 첫 탭을 연다', () => {
        search = 'tab=travel'
        const update = renderEditor(DETAIL)
        expect(screen.getByRole('tab', { selected: true }).textContent).toBe('항공·숙소3')
        expect(screen.queryByText('항공 화면')).not.toBeNull()

        search = 'tab=none'
        update()
        expect(screen.getByRole('tab', { selected: true }).textContent).toBe(ko.tripEditor.tabs.basics)
    })

    test('소유자가 아니면 공유 탭의 이름이 내보내기다', () => {
        renderEditor({ ...DETAIL, viewerRole: 'editor' })

        expect(screen.queryByRole('tab', { name: ko.tripEditor.tabs.export })).not.toBeNull()
        expect(screen.queryByRole('tab', { name: ko.tripEditor.tabs.share })).toBeNull()
    })
})

test('조회에 실패하면 다시 시도할 수 있고, 성공하면 편집 화면이 나온다', async () => {
    fetchTripDetail.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(DETAIL)
    renderEditor()
    expect(screen.queryByRole('status', { name: '불러오는 중' })).not.toBeNull()

    await waitFor(() => expect(screen.queryByText(ko.tripEditor.loadFailed)).not.toBeNull())
    await answer(ko.common.actions.retry)
    await waitFor(() => expect(screen.queryByRole('heading', { name: '오사카' })).not.toBeNull())
})
