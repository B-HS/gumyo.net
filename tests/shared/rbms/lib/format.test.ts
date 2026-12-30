import { expect, test } from 'bun:test'
import {
    formatChartTitle,
    formatEpochDateTime,
    formatHash,
    formatHoursMinutes,
    formatPercent,
    formatRating,
    formatSignedMs,
    getMaxExScore,
    MISSING_VALUE,
} from '@shared/rbms/lib/format'

const SHA256 = 'b1946ac92492d2347c6235b4d2611184'

test('해시는 8자로 자르고 말줄임표를 붙인다', () => {
    expect(formatHash(SHA256)).toBe('b1946ac9…')
    expect(formatHash('b1946ac9')).toBe('b1946ac9')
})

test('시간은 분 단위로 반올림해 시:분으로 쓴다', () => {
    expect([0, 29_999, 30_000, 2 * 60_000, 65 * 60_000, 125 * 3_600_000 + 7 * 60_000].map(formatHoursMinutes)).toEqual([
        '0:00',
        '0:00',
        '0:01',
        '0:02',
        '1:05',
        '125:07',
    ])
})

test('비율은 분모가 0 이면 0.00% 다', () => {
    expect([formatPercent(3, 0), formatPercent(1, 8)]).toEqual(['0.00%', '12.50%'])
})

test('실력 수치는 소수 둘째 자리까지 쓴다', () => {
    expect([formatRating(0), formatRating(1234.5), formatRating(21.456)]).toEqual(['0.00', '1,234.50', '21.46'])
})

test('EX 만점은 노트마다 2점이다', () => {
    expect(getMaxExScore(2456)).toBe(4912)
})

test('제목이 비면 받은 이름표에 해시를 붙인다', () => {
    expect(formatChartTitle({ title: '  ', sha256: SHA256 }, 'Untitled')).toBe('Untitled b1946ac9…')
    expect(formatChartTitle({ title: ' Song ', sha256: SHA256 }, 'Untitled')).toBe('Song')
})

test('서버의 밀리초를 한국 때로 적고, 읽을 수 없는 값은 줄표로 적는다', () => {
    expect(formatEpochDateTime(Date.UTC(2026, 0, 2, 3, 4))).toContain('12:04')
    expect(formatEpochDateTime(Number.NaN)).toBe(MISSING_VALUE)
})

test('어긋난 때는 부호와 소수 한 자리로 적는다', () => {
    expect([3.24, 0, -1.96].map(formatSignedMs)).toEqual(['+3.2 ms', '0.0 ms', '-2.0 ms'])
})
