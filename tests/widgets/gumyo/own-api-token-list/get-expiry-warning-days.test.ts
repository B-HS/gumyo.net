import { expect, test } from 'bun:test'
import { getExpiryWarningDays } from '@widgets/gumyo/own-api-token-list/get-expiry-warning-days'

const NOW = Date.parse('2026-01-10T00:00:00.000Z')

test('만료는 14일 안부터 알린다', () => {
    const inDays = (days: number) => getExpiryWarningDays(new Date(NOW + days * 86_400_000).toISOString(), NOW)
    expect([inDays(-1), inDays(0), inDays(0.5), inDays(14), inDays(14.1)]).toEqual([0, 0, 1, 14, null])
    expect(getExpiryWarningDays(null, NOW)).toBeNull()
})
