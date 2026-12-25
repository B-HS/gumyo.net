import { expect, test } from 'bun:test'
import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

const PREFIX = 'CREATE_ENV_TEST_'

test('접두사를 붙여 읽고 빈 문자열은 없는 값으로 본다', () => {
    Object.assign(process.env, { [`${PREFIX}URL`]: ' value ', [`${PREFIX}EMPTY`]: '' })

    expect(createEnv(PREFIX, { URL: z.string(), EMPTY: z.string().optional() })()).toEqual({ URL: ' value ', EMPTY: undefined })
})

test('처음 부를 때 검사하고 결과를 보관한다', () => {
    const name = `${PREFIX}CACHED`
    const getEnv = createEnv(PREFIX, { CACHED: z.string() })

    process.env[name] = 'first'
    const env = getEnv()
    process.env[name] = 'second'

    expect(getEnv()).toBe(env)
    expect(env.CACHED).toBe('first')
})

test('빠진 이름을 접두사까지 모두 알리고 값은 알리지 않는다', () => {
    process.env[`${PREFIX}SECRET`] = 'hidden-value'
    const getEnv = createEnv(PREFIX, { MISSING: z.string(), SECRET: z.string().min(32) })

    expect(getEnv).toThrow(`${PREFIX}MISSING`)
    expect(getEnv).toThrow(`${PREFIX}SECRET`)
    expect(getEnv).not.toThrow('hidden-value')
})
