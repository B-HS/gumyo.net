import { beforeEach, expect, test } from 'bun:test'
import { getLuckEnv } from '@shared/luck/server/env'

beforeEach(() => {
    delete process.env.LUCK_ALLOWED_ORIGIN
})

test('틀린 값의 이름을 알리고, 고치면 기본값을 채워 읽는다', () => {
    process.env.LUCK_ALLOWED_ORIGIN = 'ftp://luck.test'
    expect(getLuckEnv).toThrow('LUCK_ALLOWED_ORIGIN')

    delete process.env.LUCK_ALLOWED_ORIGIN
    expect(getLuckEnv()).toEqual({ ALLOWED_ORIGIN: 'https://luck.gumyo.net' })
})
