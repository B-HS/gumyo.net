import { beforeEach, expect, test } from 'bun:test'
import { checkEnv, getDatabaseEnv, getEnv } from '@shared/trip/server/env'

const REQUIRED = { TRIP_DATABASE_URL: 'mysql://local', TRIP_BETTER_AUTH_SECRET: ' secret ', TRIP_BETTER_AUTH_URL: 'https://trip.test' }

beforeEach(() => {
    Object.keys(process.env)
        .filter((name) => name.startsWith('TRIP_'))
        .forEach((name) => delete process.env[name])
})

test('DB 주소만 있어도 DB 설정을 읽고, 나머지는 빠진 이름을 모두 알린다', () => {
    process.env.TRIP_DATABASE_URL = REQUIRED.TRIP_DATABASE_URL

    expect(getDatabaseEnv()).toEqual({ DATABASE_URL: REQUIRED.TRIP_DATABASE_URL })
    expect(getEnv).toThrow(/TRIP_BETTER_AUTH_SECRET .*TRIP_BETTER_AUTH_URL /)
})

test('운영에서 가짜 AI 제공자를 켜면 검사가 실패한다', () => {
    Object.assign(process.env, REQUIRED, { NODE_ENV: 'production', TRIP_AI_PROVIDER_MOCK: ' 1 ', TRIP_R2_BUCKET: ' files ', TRIP_EMAIL_FROM: '  ' })

    expect(checkEnv).toThrow(/TRIP_AI_PROVIDER_MOCK/)
    expect(getEnv()).toMatchObject({ BETTER_AUTH_SECRET: ' secret ', R2_BUCKET: 'files', EMAIL_FROM: undefined, AI_PROVIDER_MOCK: true })

    delete process.env.TRIP_AI_PROVIDER_MOCK
    expect(checkEnv).not.toThrow()
})
