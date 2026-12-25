import { expect, test } from 'bun:test'
import { formatDrawDate, formatHundredMillion, formatMoney, formatPeople } from '@shared/luck/lib/format'

test('금액과 인원을 세 자리마다 끊는다', () => {
    expect(formatMoney(1_102_298_407)).toBe('1,102,298,407원')
    expect(formatMoney(0)).toBe('0원')
    expect(formatPeople(24)).toBe('24명')
    expect(formatPeople(3_139_766)).toBe('3,139,766명')
})

test('추첨일을 점으로 끊는다', () => {
    expect(formatDrawDate('20261219')).toBe('2026.12.19')
    expect(formatDrawDate('20021207')).toBe('2002.12.07')
})

test.each([
    [3_883_861_218, 1, '38.8억원'],
    [110_500_000_000, 0, '1,105억원'],
    [0, 1, '0원'],
])('%d 을 억 단위로 쓴다', (amount, fractionDigits, expected) => {
    expect(formatHundredMillion(amount, fractionDigits)).toBe(expected)
})
