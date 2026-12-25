import { describe, expect, test } from 'bun:test'
import { tmpdir } from 'node:os'
import { z } from 'zod'

const ENV_FILE = Bun.resolveSync('@shared/iidx-rank/server/env', import.meta.dir)
const SECRET = 'x'.repeat(32)
const READ_ENV = `const { getDatabaseEnv, getEnv } = await import(${JSON.stringify(ENV_FILE)})
const read = (get) => { try { return get() } catch (error) { return String(error) } }
console.log(JSON.stringify([read(getDatabaseEnv), read(getEnv)]))`

const readEnv = (env: Record<string, string>): unknown => {
    const { stdout } = Bun.spawnSync([process.execPath, '--no-env-file', '-e', READ_ENV], { cwd: tmpdir(), env })
    return JSON.parse(stdout.toString())
}

describe('값이 빠졌을 때', () => {
    test.each<Record<string, string>>([{}, { NODE_ENV: 'production' }, { NODE_ENV: 'test' }])('%p 에서는 이름을 알리고 던진다', (env) => {
        expect(readEnv(env)).toEqual([
            expect.stringContaining('IIDX_DATABASE_URL'),
            expect.stringMatching(/IIDX_BETTER_AUTH_URL.*IIDX_BETTER_AUTH_SECRET/),
        ])
    })

    test('개발에서만 DB 와 인증 주소의 기본값을 쓴다', () => {
        expect(readEnv({ NODE_ENV: 'development', IIDX_BETTER_AUTH_SECRET: SECRET })).toMatchObject([
            { DATABASE_URL: 'file:./data/iidx.db' },
            { BETTER_AUTH_URL: 'http://iidx-rank.localhost:3000', ADMIN_BOOTSTRAP_EMAILS: [], EXTENSION_ORIGINS: [] },
        ])
    })

    test('개발에서도 인증 비밀 값은 기본값이 없다', () => {
        expect(readEnv({ NODE_ENV: 'development' })).toMatchObject([{}, expect.stringContaining('IIDX_BETTER_AUTH_SECRET')])
    })
})

test('DB 값은 인증 값 없이 읽는다', () => {
    expect(readEnv({ IIDX_DATABASE_URL: 'file:./other.db' })).toMatchObject([{ DATABASE_URL: 'file:./other.db' }, expect.any(String)])
})

describe('목록', () => {
    const required = { IIDX_BETTER_AUTH_URL: 'https://iidx.hyns.dev', IIDX_BETTER_AUTH_SECRET: SECRET }

    test('쉼표로 나누고 공백을 지우며 메일은 소문자로 바꾼다', () => {
        const origin = `chrome-extension://${'a'.repeat(32)}`

        expect(
            readEnv({ ...required, IIDX_ADMIN_BOOTSTRAP_EMAILS: ' Admin@Example.com, b@example.com,', IIDX_EXTENSION_ORIGINS: ` ${origin} ,` }),
        ).toMatchObject([expect.any(String), { ADMIN_BOOTSTRAP_EMAILS: ['admin@example.com', 'b@example.com'], EXTENSION_ORIGINS: [origin] }])
    })

    test('형식이 틀리면 이름만 알리고 값은 알리지 않는다', () => {
        const [, message] = z.tuple([z.string(), z.string()]).parse(readEnv({ ...required, IIDX_EXTENSION_ORIGINS: 'https://hidden.example' }))

        expect(message).toContain('IIDX_EXTENSION_ORIGINS')
        expect(message).not.toContain('hidden')
    })
})
