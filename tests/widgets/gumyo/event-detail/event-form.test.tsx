import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const replace = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock(), replace }) }))

const { showError, showSuccess } = setUpFakeToast()
const { QUERY_KEY } = await import('@shared/query/query-key')
const { EventDetail } = await import('@widgets/gumyo/event-detail/event-detail.client')

const UID = 'a/b@google.com'
const EVENT_PATH = '/api/calendar/events/a%2Fb%40google.com'
const LIST_HREF = '/manage/calendar/events?page=2'
const HOLIDAY = {
    uid: UID,
    title: '휴가',
    location: '제주',
    startDate: '2026-12-24',
    endDate: '2026-12-27',
    isAllDay: true,
    groupId: null,
    status: 'tentative',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
}
const MEETING = { ...HOLIDAY, title: '회의', isAllDay: false, endDate: '2026-12-24', startTime: '09:00', endTime: '10:00' }

const openDetail = (initial: Record<string, unknown>) => {
    const hub = { event: initial, isRefused: false }
    const calls = stubHub(({ method, path, body }) => {
        if (method !== 'GET' && hub.isRefused) return createErrorResponse(500, 'INTERNAL_ERROR', 'failed')
        if (method === 'DELETE') return new Response(null, { status: 204 })
        if (method === 'PATCH') hub.event = { ...hub.event, ...(body instanceof Object ? body : {}) }
        if (path.startsWith('/api/calendar/groups')) return createDataResponse([])
        return createDataResponse(hub.event)
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
        <TooltipProvider>
            <EventDetail eventId={UID} listHref={LIST_HREF} calendarOrigin='https://calendar.test' />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )

    return {
        hub,
        calls,
        readBodies: () => calls.filter(({ method }) => method === 'PATCH').map(({ body }) => body),
        refetch: () => act(() => queryClient.invalidateQueries({ queryKey: QUERY_KEY.HUB_CALENDAR.ALL })),
    }
}

const findInput = (name: string) => screen.findByRole<HTMLInputElement>('textbox', { name })
const type = async (name: string, value: string) => fireEvent.change(await findInput(name), { target: { value } })
const save = () => act(async () => fireEvent.click(screen.getByRole('button', { name: '저장' })))

afterEach(() => {
    mock.restore()
    ;[replace, showError, showSuccess].forEach((fake) => fake.mockClear())
})

test('바뀐 칸만 보내고, 저장한 뒤 처음 값으로 되돌려도 다시 보낸다', async () => {
    const { calls, readBodies } = openDetail(HOLIDAY)

    await type('제목', '연말 휴가')
    await save()
    await screen.findByText(/^저장됨/)
    await type('제목', '휴가')
    await save()
    await waitFor(() => expect(readBodies()).toEqual([{ title: '연말 휴가' }, { title: '휴가' }]))
    await type('장소', '')
    await save()
    await waitFor(() => expect(readBodies()[2]).toEqual({ location: '' }))
    expect(calls.find(({ method }) => method === 'PATCH')?.path).toBe(EVENT_PATH)
})

test('다른 곳에서 바뀐 일정은 고치지 않은 화면에만 들어오고, 고치던 화면은 고친 칸만 보낸다', async () => {
    const { hub, readBodies, refetch } = openDetail(HOLIDAY)
    await findInput('제목')

    hub.event = { ...hub.event, title: '다른 기기의 제목' }
    await refetch()
    await waitFor(async () => expect((await findInput('제목')).value).toBe('다른 기기의 제목'))

    await type('장소', '부산')
    hub.event = { ...hub.event, title: '또 바뀐 제목' }
    await refetch()
    expect((await findInput('장소')).value).toBe('부산')
    await save()
    await waitFor(() => expect(readBodies()).toEqual([{ location: '부산' }]))
})

test('끝이 시작보다 빠르면 보내지 않고 이유를 적는다', async () => {
    const { readBodies } = openDetail(MEETING)

    fireEvent.change(await screen.findByRole('combobox', { name: '종료 시' }), { target: { value: '08' } })
    await save()

    expect(await screen.findByText('종료 시간은 시작 시간보다 늦어야 합니다.')).toBeDefined()
    expect(readBodies()).toEqual([])
})

test('저장이 거절되면 입력을 남기고 다시 저장할 수 있다', async () => {
    const { hub, readBodies } = openDetail(HOLIDAY)
    hub.isRefused = true

    await type('제목', '새 제목')
    await save()
    await screen.findByText('저장 실패')
    expect((await findInput('제목')).value).toBe('새 제목')
    expect(showError).toHaveBeenCalledTimes(1)

    hub.isRefused = false
    await save()
    await waitFor(() => expect(readBodies()).toEqual([{ title: '새 제목' }, { title: '새 제목' }]))
})

test('반복 일정은 모든 회차에 적용된다고 알리고, 확인한 뒤에만 범위 없이 지우고 목록으로 간다', async () => {
    const { calls } = openDetail({ ...HOLIDAY, rrule: { freq: 'WEEKLY', byDay: ['MO'] } })
    const findDelete = () => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

    await screen.findByText(/^모든 회차에 적용됩니다/)
    expect(screen.getByText('매주 월')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/모든 회차가 삭제되고/)).toBeDefined()
    expect(findDelete()).toEqual([])

    const readCount = calls.length
    await act(async () => fireEvent.click(dialog.getByRole('button', { name: '삭제' })))
    await waitFor(() => expect(replace).toHaveBeenCalledWith(LIST_HREF))
    expect(calls.slice(readCount).map(({ method, path }) => [method, path])).toEqual([['DELETE', EVENT_PATH]])
})

test('삭제가 거절되면 화면에 남는다', async () => {
    const { hub } = openDetail(HOLIDAY)
    await findInput('제목')
    hub.isRefused = true

    fireEvent.click(screen.getByRole('button', { name: '삭제' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    await act(async () => fireEvent.click(dialog.getByRole('button', { name: '삭제' })))

    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
    expect(replace).not.toHaveBeenCalled()
})
