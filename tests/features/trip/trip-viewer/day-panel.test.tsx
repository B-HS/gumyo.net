import { describe, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { TripDayDetail, TripScheduleKind } from '@entities/trip/trip/trip.type'
import type { DayMemo } from '@features/trip/trip-viewer/use-day-memo'
import koMessages from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(koMessages)

const { DayPanel } = await import('@features/trip/trip-viewer/day-panel')
const { DayReference } = await import('@features/trip/trip-viewer/day-reference')

const MEMO: DayMemo = { content: '', status: 'idle', isReady: true }

const SCHEDULE_KINDS: TripScheduleKind[] = [
    {
        id: 'kind-1',
        tripId: 'trip-1',
        key: 'planned',
        label: '계획',
        legendLabel: '계획 일정',
        colorToken: 'muted',
        bufferLabel: '마지막 10분 여유',
        sortOrder: 0,
    },
]

const DAY: TripDayDetail = {
    id: 'day-1',
    tripId: 'trip-1',
    dayIndex: 0,
    date: '2026-10-02',
    shortLabel: '히메지·코베',
    title: '히메지 · 키린 · 코베',
    subtitle: '10/2 금 · 산다역 14:30 셔틀',
    overview: '히메지성으로 이동합니다.',
    planHeadline: '14:15까지 산다역 도착',
    planNote: '점심은 산다역 근처에서 먹습니다.',
    closingHeadline: '숙소 도착은 22:00 전후',
    closingNote: '지연 가능성이 있습니다.',
    morningSummary: '히메지성',
    afternoonSummary: '키린 코베공장',
    eveningSummary: '포트타워',
    facts: [{ id: 'fact-1', dayId: 'day-1', sortOrder: 0, label: '출발 공항', value: 'ICN' }],
    routes: [
        {
            id: 'route-1',
            dayId: 'day-1',
            sortOrder: 0,
            origin: '숙소',
            destination: '히메지성',
            minutes: 110,
            pathText: 'JR 신쾌속',
            formula: '승차 70분 + 도보 30분',
        },
    ],
    scheduleItems: [
        {
            id: 'item-1',
            dayId: 'day-1',
            sortOrder: 0,
            timeLabel: '09:00~11:00',
            title: '히메지성',
            kindId: 'kind-1',
            note: null,
            bufferNote: null,
            mapQuery: 'Himeji Castle',
        },
    ],
    notes: [
        {
            id: 'note-1',
            dayId: 'day-1',
            sortOrder: 0,
            leading: '공식 안내',
            linkLabel: '히메지성',
            linkUrl: 'https://example.com',
            trailing: ': 확인',
        },
    ],
}

describe('DayPanel', () => {
    test('날짜 패널을 렌더한다', () => {
        render(
            <DayPanel
                day={DAY}
                scheduleKinds={SCHEDULE_KINDS}
                dayIndex={0}
                panelId='panel'
                checkedItemIds={['item-1']}
                isHideCompleted={false}
                isCheckable
                memo={MEMO}
            />,
        )

        expect(screen.getByRole('heading', { name: '히메지 · 키린 · 코베' })).toBeDefined()
        expect(screen.getByText('01')).toBeDefined()
        expect(screen.getByLabelText('이날 메모')).toBeDefined()
    })

    test('완료 숨기기 상태면 완료된 행을 숨긴다', () => {
        render(
            <DayPanel
                day={DAY}
                scheduleKinds={SCHEDULE_KINDS}
                dayIndex={0}
                panelId='panel'
                checkedItemIds={['item-1']}
                isHideCompleted
                isCheckable
                memo={MEMO}
            />,
        )

        expect(screen.queryByRole('checkbox')).toBeNull()
    })

    test('체크할 수 없으면 메모와 체크박스를 감춘다', () => {
        render(
            <DayPanel
                day={DAY}
                scheduleKinds={SCHEDULE_KINDS}
                dayIndex={0}
                panelId='panel'
                checkedItemIds={[]}
                isHideCompleted={false}
                isCheckable={false}
                memo={MEMO}
            />,
        )
        expect(screen.queryByRole('checkbox')).toBeNull()
        expect(screen.queryByLabelText('이날 메모')).toBeNull()
        expect(screen.getByRole('heading', { level: 3, name: '히메지성' })).toBeDefined()
    })

    test('저장된 메모를 받기 전에는 입력을 막고 실패는 상태로 알린다', () => {
        const renderPanel = (memo: DayMemo) => (
            <DayPanel
                day={DAY}
                scheduleKinds={SCHEDULE_KINDS}
                dayIndex={0}
                panelId='panel'
                checkedItemIds={[]}
                isHideCompleted={false}
                isCheckable
                memo={memo}
            />
        )
        const { rerender } = render(renderPanel({ ...MEMO, isReady: false }))
        expect(screen.getByLabelText('이날 메모').hasAttribute('disabled')).toBe(true)

        rerender(renderPanel({ content: '예약 A1', status: 'failed', isReady: true }))
        expect(screen.getByDisplayValue('예약 A1').hasAttribute('disabled')).toBe(false)
        expect(screen.getByText(koMessages.tripViewer.memoFailed)).toBeDefined()
    })

    test('안전하지 않은 주소는 링크로 만들지 않는다', () => {
        const [note] = DAY.notes
        const day = {
            ...DAY,
            scheduleItems: [],
            notes: note ? [note, { ...note, id: 'note-2', linkLabel: '위험', linkUrl: 'javascript:alert(1)' }] : [],
        }
        render(
            <DayPanel
                day={day}
                scheduleKinds={SCHEDULE_KINDS}
                dayIndex={0}
                panelId='panel'
                checkedItemIds={[]}
                isHideCompleted={false}
                isCheckable={false}
            />,
        )

        expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['https://example.com'])
        expect(screen.getByRole('link').textContent).toContain(koMessages.common.newTab)
        expect(screen.getByText(/위험/)).toBeDefined()
    })
})

describe('DayReference', () => {
    test('확인된 내용과 이동시간 합계를 보여준다', () => {
        render(<DayReference day={DAY} />)
        expect(screen.getByRole('heading', { name: '확인된 내용' })).toBeDefined()
        expect(screen.getByText('ICN')).toBeDefined()
        expect(screen.getByRole('heading', { name: '이동시간 계산' })).toBeDefined()
        expect(screen.getAllByText('110분')).toHaveLength(2)
        expect(screen.getByText('승차 70분 + 도보 30분')).toBeDefined()
    })

    test('내용이 없으면 아무것도 그리지 않는다', () => {
        const { container } = render(<DayReference day={{ facts: [], routes: [] }} />)
        expect(container.childElementCount).toBe(0)
    })
})
