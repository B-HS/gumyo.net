import { expect, test } from 'bun:test'
import { createHourRange } from '@features/gumyo/hourly-chart/create-hour-range'

const NOW = Date.parse('2026-12-25T03:20:00.000Z')

test('빈 시간을 0 으로 채워 지금 시각까지 24칸을 만들고 범위 밖은 뺀다', () => {
    const hours = createHourRange(
        [
            { hour: '2026-12-24T03:00:00.000Z', count: 9, errorCount: 9 },
            { hour: '2026-12-24T04:00:00.000Z', count: 5, errorCount: 1 },
            { hour: '2026-12-25T03:00:00.000Z', count: 2, errorCount: 0 },
        ],
        NOW,
    )

    expect(hours).toHaveLength(24)
    expect(hours[0]).toEqual({ hour: '2026-12-24T04:00:00.000Z', count: 5, errorCount: 1 })
    expect(hours[1]).toEqual({ hour: '2026-12-24T05:00:00.000Z', count: 0, errorCount: 0 })
    expect(hours[23]).toEqual({ hour: '2026-12-25T03:00:00.000Z', count: 2, errorCount: 0 })
})
