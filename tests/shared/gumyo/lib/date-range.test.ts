import { expect, test } from 'bun:test'
import { toKstRange } from '@shared/gumyo/lib/date-range'

test('한국 시각 00:30 과 23:59 의 기록이 그날에 든다', () => {
    const { from = '', to = '' } = toKstRange({ from: '2026-12-25', to: '2026-12-25' })
    const isWithin = (iso: string) => Date.parse(from) <= Date.parse(iso) && Date.parse(iso) <= Date.parse(to)

    expect({ from, to }).toEqual({ from: '2026-12-25T00:00:00+09:00', to: '2026-12-25T23:59:59.999+09:00' })
    expect(isWithin('2026-12-24T15:30:00Z')).toBe(true)
    expect(isWithin('2026-12-25T14:59:59Z')).toBe(true)
    expect(isWithin('2026-12-24T14:59:59Z')).toBe(false)
    expect(isWithin('2026-12-25T15:00:00Z')).toBe(false)
})

test('고르지 않은 쪽은 비워 둔다', () => {
    expect(toKstRange({ to: '2026-12-25' })).toEqual({ from: undefined, to: '2026-12-25T23:59:59.999+09:00' })
})
