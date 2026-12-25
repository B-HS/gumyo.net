import { beforeEach, expect, test } from 'bun:test'
import { getLuckEnv } from '@shared/luck/server/env'

beforeEach(() => {
    delete process.env.LUCK_TURSO_DATABASE_URL
    delete process.env.LUCK_TURSO_AUTH_TOKEN
    delete process.env.LUCK_ALLOWED_ORIGIN
})

test('빠지거나 틀린 이름을 알리고, 고치면 기본값을 채워 읽는다', () => {
    process.env.LUCK_ALLOWED_ORIGIN = 'ftp://luck.test'
    expect(getLuckEnv).toThrow('LUCK_TURSO_DATABASE_URL')
    expect(getLuckEnv).toThrow('LUCK_ALLOWED_ORIGIN')

    delete process.env.LUCK_ALLOWED_ORIGIN
    process.env.LUCK_TURSO_DATABASE_URL = 'file:luck.db'
    expect(getLuckEnv()).toEqual({
        TURSO_DATABASE_URL: 'file:luck.db',
        TURSO_AUTH_TOKEN: undefined,
        ALLOWED_ORIGIN: 'https://luck.gumyo.net',
    })
})
