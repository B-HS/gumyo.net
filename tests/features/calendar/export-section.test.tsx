import { expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { CalendarSubscription } from '@entities/hub-calendar/hub-calendar.type'
import { ExportSection } from '@features/calendar/sidebar/export-section'

const SUBSCRIPTION: CalendarSubscription = {
    token: 'sample-token',
    icsToken: 'sample-ics-token',
    name: null,
    caldavUrl: 'https://dav.example.com/caldav/',
    icsUrl: 'https://hub.test/calendar/sample-ics-token.ics',
    isActive: true,
    lastAccessedAt: '2026-12-25T00:30:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
}
const renderReady = (changes: Partial<CalendarSubscription> = {}) =>
    render(<ExportSection state={{ status: 'ready', subscription: { ...SUBSCRIPTION, ...changes } }} />)
const getProfileButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'CalDAV 프로필 저장' })

test('내려받기 링크와 마지막 연결 시각을 보이고 hub 가 준 주소와 토큰으로 프로필 창을 연다', () => {
    renderReady()
    const link = screen.getByRole<HTMLAnchorElement>('link', { name: '.ics 파일 다운로드' })
    expect([link.href, link.download]).toEqual([SUBSCRIPTION.icsUrl, 'calendar.ics'])
    expect(screen.getByText(/^마지막 연결 .*09:30/)).toBeTruthy()

    fireEvent.click(getProfileButton())
    expect(screen.getByLabelText<HTMLInputElement>('캘린더 이름').value).toBe('내 캘린더')
    expect(screen.getByLabelText<HTMLInputElement>('서버 주소').value).toBe('dav.example.com')
    expect(screen.getByLabelText<HTMLInputElement>('비밀번호 (토큰)').value).toBe(SUBSCRIPTION.token)
})

test('연결한 적이 없으면 마지막 연결을 적지 않는다', () => {
    renderReady({ lastAccessedAt: null })
    expect(screen.queryByText(/마지막 연결/)).toBeNull()
})

test('구독이 꺼져 있으면 알리고 두 버튼을 막는다', () => {
    renderReady({ isActive: false })
    expect(screen.getByText('구독이 꺼져 있어 내려받거나 연결할 수 없습니다.')).toBeTruthy()
    expect(getProfileButton().disabled).toBe(true)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '.ics 파일 다운로드' }).disabled).toBe(true)
    expect(screen.queryByRole('link')).toBeNull()
})

test('불러오는 중과 실패에도 구역의 제목이 남고 실패하면 다시 시도한다', async () => {
    const onRetry = mock(async () => undefined)
    const { rerender } = render(<ExportSection state={{ status: 'loading' }} />)
    expect(screen.getByRole('region', { name: '내보내기' })).toBeTruthy()
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeTruthy()

    rerender(<ExportSection state={{ status: 'error', onRetry }} />)
    expect(screen.getByRole('region', { name: '내보내기' })).toBeTruthy()
    expect(screen.getByText('구독 정보를 불러오지 못했습니다.')).toBeTruthy()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })))
    expect(onRetry).toHaveBeenCalledTimes(1)
})
