import { describe, expect, test } from 'bun:test'
import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

const PREFIX = 'CREATE_ENV_TEST_'

const readError = (getEnv: () => unknown) => {
    try {
        return getEnv()
    } catch (error) {
        return error
    }
}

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

test('입력 검사의 오류와 구분된다', () => {
    const error = readError(createEnv(PREFIX, { MISSING: z.string() }))

    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(z.ZodError)
})

test('목록 안의 값이 틀려도 이름을 알리고 값은 알리지 않는다', () => {
    process.env[`${PREFIX}EMAILS`] = 'a@example.com,hidden-value'
    const emails = z
        .string()
        .transform((value) => value.split(','))
        .pipe(z.array(z.email()))
    const getEnv = createEnv(PREFIX, { EMAILS: emails })

    expect(getEnv).toThrow(`${PREFIX}EMAILS.1`)
    expect(getEnv).not.toThrow('hidden-value')
})

describe('스키마의 transform 이 던질 때', () => {
    test('입력 검사의 오류로 새지 않고 다른 변수의 이유와 함께 알린다', () => {
        process.env[`${PREFIX}ADMINS`] = 'a@example.com,hidden-value'
        const admins = z.string().transform((value) => z.array(z.email()).parse(value.split(',')))
        const error = readError(createEnv(PREFIX, { ADMINS: admins, MISSING: z.string() }))

        expect(error).not.toBeInstanceOf(z.ZodError)
        expect(String(error)).toStartWith('EnvError: ')
        expect(String(error)).toContain(`${PREFIX}ADMINS.1 (`)
        expect(String(error)).toContain(`${PREFIX}MISSING (`)
        expect(String(error)).not.toContain('hidden-value')
    })

    test('Zod 가 아닌 오류도 이름만 알리고 값이 든 문구는 옮기지 않는다', () => {
        process.env[`${PREFIX}JSON`] = 'hidden-value'
        const error = readError(createEnv(PREFIX, { JSON: z.string().transform((value): unknown => JSON.parse(value)) }))

        expect(String(error)).toStartWith('EnvError: ')
        expect(String(error)).toContain(`${PREFIX}JSON (SyntaxError)`)
        expect(String(error)).not.toContain('hidden')
    })
})
