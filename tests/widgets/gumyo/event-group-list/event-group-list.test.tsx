import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => '/manage/calendar/groups' }))

const { showError } = setUpFakeToast()
const { EventGroupList } = await import('@widgets/gumyo/event-group-list/event-group-list.client')

const createGroup = (id: string, name: string, changes: object = {}) => ({
    id,
    name,
    color: 'bg-red-500',
    sortOrder: 0,
    isVisible: true,
    eventCount: 0,
    ...changes,
})
const GROUPS = [createGroup('a', '업무', { eventCount: 3 }), createGroup('b', '가족', { color: '#123456' }), createGroup('c', '운동')]

const renderList = async (respond: (call: HubCall) => Response | undefined = () => undefined) => {
    const calls = stubHub((call) => {
        const answer = respond(call)
        if (answer) return answer
        if (call.method === 'DELETE') return new Response(null, { status: 204 })
        if (call.method === 'PUT') return createDataResponse({ updated: true })
        return createDataResponse(call.method === 'GET' ? GROUPS : GROUPS[1])
    })
    render(
        <TooltipProvider>
            <EventGroupList />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText('업무')
    return { calls, listChanges: () => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body })) }
}

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))
const openMenu = async (name: string, item: string) => {
    await act(async () => void fireEvent.keyDown(screen.getByRole('button', { name: `${name} 그룹 메뉴` }), { key: 'Enter' }))
    await act(async () => void fireEvent.click(await screen.findByRole('menuitem', { name: item })))
}
const readNames = () => screen.getAllByRole('switch').map((element) => element.getAttribute('aria-label')?.replace(' 보임', ''))

afterEach(() => mock.restore())

test('일정 수는 그 그룹의 일정 목록으로 이어진다', async () => {
    await renderList()
    expect(screen.getByRole('link', { name: '업무 일정 3개 보기' }).getAttribute('href')).toBe('/manage/calendar/events?groupId=a')
})

test('아래로 옮기면 모든 번호를 보내고 누른 단추에 초점이 남는다', async () => {
    const { listChanges } = await renderList()
    await press('업무 위로')
    expect(listChanges()).toEqual([])

    const button = screen.getByRole('button', { name: '업무 아래로' })
    fireEvent.click(button)
    expect(readNames()).toEqual(['가족', '업무', '운동'])
    expect(document.activeElement).toBe(button)
    await waitFor(() => expect(listChanges()).toEqual([{ method: 'PUT', path: '/api/calendar/groups/order', body: { groupIds: ['b', 'a', 'c'] } }]))
    await waitFor(() => expect(readNames()).toEqual(['업무', '가족', '운동']))
})

test('순서가 거절되면 원래 순서로 돌리고 목록을 다시 읽는다', async () => {
    const { calls } = await renderList(({ method }) =>
        method === 'PUT' ? createErrorResponse(404, 'CALENDAR_GROUP_NOT_FOUND', 'missing') : undefined,
    )
    await press('운동 위로')
    await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(readNames()).toEqual(['업무', '가족', '운동']))
    expect(calls.filter(({ method }) => method === 'GET').length).toBeGreaterThan(1)
})

test('이름만 고치면 아홉 색 밖의 색을 보내지 않는다', async () => {
    const { listChanges } = await renderList()
    await openMenu('가족', '이름과 색 바꾸기')
    fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value: ' 식구 ' } })
    await press('저장')
    await waitFor(() => expect(listChanges()).toEqual([{ method: 'PATCH', path: '/api/calendar/groups/b', body: { name: '식구' } }]))
})

test('새 그룹의 색은 파랑이다', async () => {
    const { listChanges } = await renderList()
    await press('그룹 추가')
    await press('추가')
    expect(await screen.findByText('그룹 이름을 입력하세요.')).toBeTruthy()
    fireEvent.change(screen.getByRole('textbox', { name: '이름' }), { target: { value: '공부' } })
    await press('추가')
    await waitFor(() =>
        expect(listChanges()).toEqual([{ method: 'POST', path: '/api/calendar/groups', body: { name: '공부', color: 'bg-blue-500' } }]),
    )
})

test('보임은 원하는 값을 보낸다', async () => {
    const { listChanges } = await renderList()
    await act(async () => void fireEvent.click(screen.getByRole('switch', { name: '운동 보임' })))
    await waitFor(() => expect(listChanges()).toEqual([{ method: 'PATCH', path: '/api/calendar/groups/c', body: { isVisible: false } }]))
})

test('일정이 있는 그룹은 둘 곳을 보내고, 취소하면 보내지 않는다', async () => {
    const { listChanges } = await renderList()
    await openMenu('업무', '삭제')
    const dialog = within(screen.getByRole('alertdialog', { name: "'업무' 그룹을 삭제할까요?" }))
    expect(dialog.getByRole('combobox', { name: '일정을 둘 곳' }).textContent).toContain('그룹 없음으로 두기')
    await press('취소')
    expect(listChanges()).toEqual([])

    await openMenu('업무', '삭제')
    await act(async () => void fireEvent.keyDown(screen.getByRole('combobox', { name: '일정을 둘 곳' }), { key: 'Enter' }))
    await act(async () => void fireEvent.keyDown(await screen.findByRole('option', { name: "'운동' 그룹으로 옮기기" }), { key: 'Enter' }))
    await press('삭제')
    await waitFor(() => expect(listChanges()).toEqual([{ method: 'DELETE', path: '/api/calendar/groups/a?moveTo=c', body: undefined }]))
})

test('그사이 일정이 생겨 거절되면 창을 유지하고 둘 곳을 묻는다', async () => {
    const state = { hasEvents: false }
    const { calls, listChanges } = await renderList(({ method, path }) => {
        if (method === 'DELETE' && !path.includes('moveTo')) {
            state.hasEvents = true
            return createErrorResponse(409, 'CALENDAR_GROUP_HAS_EVENTS', 'has events')
        }
        return method === 'GET' && state.hasEvents
            ? createDataResponse(GROUPS.map((group) => (group.id === 'c' ? { ...group, eventCount: 2 } : group)))
            : undefined
    })
    await openMenu('운동', '삭제')
    expect(screen.queryByRole('combobox')).toBeNull()
    await press('삭제')
    expect(await screen.findByRole('combobox', { name: '일정을 둘 곳' })).toBeTruthy()
    expect(await screen.findByText(/일정 2개는 지워지지 않습니다/)).toBeTruthy()
    expect(calls.filter(({ method }) => method === 'GET').length).toBeGreaterThan(1)

    await press('삭제')
    await waitFor(() => expect(listChanges().at(-1)?.path).toBe('/api/calendar/groups/c?moveTo=none'))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
})
