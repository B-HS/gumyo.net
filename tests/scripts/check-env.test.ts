import { expect, test } from 'bun:test'
import { findEnvIssues } from '@scripts/check-env'

test('실패한 사이트를 모두 모아 알린다', async () => {
    const fail = (message: string) => () => {
        throw new Error(message)
    }

    expect(
        await findEnvIssues([
            { site: 'luck', read: fail('LUCK_URL') },
            { site: 'badge', read: () => ({}) },
            { site: 'trip', read: async () => fail('TRIP_URL')() },
        ]),
    ).toEqual(['luck: LUCK_URL', 'trip: TRIP_URL'])
})
