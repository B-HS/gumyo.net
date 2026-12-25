import { afterEach, expect, test } from 'bun:test'
import { checkImageEnv, findEnvIssues } from '@scripts/check-env'

const { IMAGE_DEV_ORIGIN: originalOrigin } = process.env

afterEach(() => {
    delete process.env.IMAGE_DEV_ORIGIN
    if (originalOrigin !== undefined) process.env.IMAGE_DEV_ORIGIN = originalOrigin
})

test('개발용 그림 주소가 있으면 알린다', async () => {
    const checks = [{ site: '공통', read: checkImageEnv }]

    delete process.env.IMAGE_DEV_ORIGIN
    expect(await findEnvIssues(checks)).toEqual([])

    process.env.IMAGE_DEV_ORIGIN = 'http://localhost:9999'
    expect(await findEnvIssues(checks)).toEqual([expect.stringContaining('IMAGE_DEV_ORIGIN')])
})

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
