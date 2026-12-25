import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import type { EditorSession, ScheduleInput } from '@features/blog/editor/editor.type'
import { EditorPublishFields } from '@features/blog/editor/editor-publish-fields.client'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { createEditorSession } from '@tests/support/create-editor-session'

const SCHEDULED = { mode: 'schedule', date: '2026-12-31', time: '23:55' } as const satisfies ScheduleInput

type SampleProps = Partial<EditorSession> & { initialSchedule?: ScheduleInput; onScheduleChange?: (schedule: ScheduleInput) => void }

const Sample: FC<SampleProps> = ({ initialSchedule = SCHEDULED, onScheduleChange, ...overrides }) => {
    const [schedule, setSchedule] = useState(initialSchedule)
    const changeSchedule = (nextSchedule: ScheduleInput) => {
        setSchedule(nextSchedule)
        onScheduleChange?.(nextSchedule)
    }

    return (
        <EditorSessionContext value={createEditorSession({ ...overrides, schedule, setSchedule: changeSchedule })}>
            <EditorPublishFields />
        </EditorSessionContext>
    )
}

const getDateButton = () => screen.getByRole('button', { name: /^예약 날짜/ })
const getTimeSelects = () => ['예약 시', '예약 분'].map((name) => screen.getByRole('combobox', { name }))

test('예약을 고르면 비어 있던 날짜와 시각이 채워진다', () => {
    const changes: ScheduleInput[] = []
    render(<Sample initialSchedule={{ mode: 'now', date: '', time: '' }} onScheduleChange={(schedule) => changes.push(schedule)} />)
    expect(screen.getByRole('radio', { name: '즉시' }).getAttribute('aria-checked')).toBe('true')

    fireEvent.click(screen.getByRole('radio', { name: '예약' }))

    expect(changes[0].mode).toBe('schedule')
    expect(changes[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(changes[0].time).toMatch(/^\d{2}:\d[05]$/)
    expect(getDateButton()).toBeDefined()
})

test('즉시로 바꿨다가 돌아와도 고른 시각이 남는다', () => {
    render(<Sample />)
    fireEvent.click(screen.getByRole('radio', { name: '즉시' }))
    expect(screen.queryByRole('combobox', { name: '예약 시' })).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: '예약' }))
    expect(getTimeSelects().map((select) => select instanceof HTMLSelectElement && select.value)).toEqual(['23', '55'])
})

test('시각을 바꾸면 날짜는 그대로다', () => {
    const changes: ScheduleInput[] = []
    render(<Sample onScheduleChange={(schedule) => changes.push(schedule)} />)
    fireEvent.change(screen.getByRole('combobox', { name: '예약 시' }), { target: { value: '08' } })

    expect(changes).toEqual([{ mode: 'schedule', date: '2026-12-31', time: '08:55' }])
})

test('오류는 날짜와 시각 칸에 함께 이어진다', () => {
    render(<Sample scheduleError='예약 시각은 지금부터 1분 뒤 이후여야 합니다' />)

    for (const control of [getDateButton(), ...getTimeSelects()]) {
        expect(control.getAttribute('aria-invalid')).toBe('true')
        expect(document.getElementById(control.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
            '예약 시각은 지금부터 1분 뒤 이후여야 합니다',
        )
    }
})

test('처리 중에는 발행 시점과 날짜와 시각이 모두 잠긴다', () => {
    render(<Sample operation='publish' />)

    for (const control of [...screen.getAllByRole('radio'), getDateButton(), ...getTimeSelects()]) {
        expect(control.hasAttribute('disabled')).toBe(true)
    }
})

test('공개된 글에는 발행 시점이 없다', () => {
    const { saved } = createEditorSession()
    render(<Sample saved={{ ...saved, postId: 7, status: 'published', publishedAt: '2026-12-24T15:00:00.000Z' }} />)

    expect(screen.queryByRole('radio')).toBeNull()
    expect(document.querySelector('time')?.textContent).toBe('2026.12.25 00:00')
})
