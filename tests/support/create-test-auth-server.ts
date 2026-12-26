import { Database } from 'bun:sqlite'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { getTableColumns, getTableName, sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
import { toLoggableError } from '@shared/api/api-error'

const AUTH_URL = 'https://site.example/api/auth'
const PASSWORD = 'password1'
const PASSWORD_HASH = 'PASSWORD-HASH'

export const AUTH_USER = { email: 'member@example.com', password: PASSWORD, name: '홍길동' }
export const NEW_AUTH_USER = { email: 'visitor@example.com', password: PASSWORD, name: '김철수' }
export const AUTH_SESSION_TOKEN = 'SESSION-TOKEN'

/** Texts that show up in a log only when it holds the values of a query. */
export const AUTH_QUERY_VALUES = [AUTH_USER.email, NEW_AUTH_USER.email, PASSWORD_HASH, AUTH_SESSION_TOKEN, 'codeVerifier']

const time = () => integer({ mode: 'timestamp_ms' })

const schema = {
    user: sqliteTable('user', {
        id: text().primaryKey(),
        name: text(),
        email: text(),
        emailVerified: integer({ mode: 'boolean' }),
        image: text(),
        createdAt: time(),
        updatedAt: time(),
    }),
    session: sqliteTable('session', {
        id: text().primaryKey(),
        userId: text(),
        token: text(),
        expiresAt: time(),
        ipAddress: text(),
        userAgent: text(),
        createdAt: time(),
        updatedAt: time(),
    }),
    account: sqliteTable('account', {
        id: text().primaryKey(),
        userId: text(),
        accountId: text(),
        providerId: text(),
        password: text(),
        accessToken: text(),
        refreshToken: text(),
        idToken: text(),
        accessTokenExpiresAt: time(),
        refreshTokenExpiresAt: time(),
        scope: text(),
        createdAt: time(),
        updatedAt: time(),
    }),
    verification: sqliteTable('verification', {
        id: text().primaryKey(),
        identifier: text(),
        value: text(),
        expiresAt: time(),
        createdAt: time(),
        updatedAt: time(),
    }),
}

export type AuthTableName = keyof typeof schema

export const createAuthRequest = (path: string, body: object) =>
    new Request(`${AUTH_URL}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Origin': new URL(AUTH_URL).origin },
        body: JSON.stringify(body),
    })

/**
 * Starts better-auth on a database in memory, with the options that keep the values of a failed query out of the log.
 * `dropTable` makes every later query on the table fail. Import this file after `withoutDom()`.
 */
export const createTestAuthServer = async () => {
    const database = new Database(':memory:')
    const db = drizzle(
        async (query, parameters, method) => {
            const rows = database.query(query).values(...parameters)
            return { rows: method === 'get' ? rows[0] : rows }
        },
        { schema },
    )
    for (const table of Object.values(schema)) {
        const columns = Object.values(getTableColumns(table)).map(({ name }) => name)
        await db.run(sql.raw(`create table ${getTableName(table)} (${columns.join(', ')})`))
    }

    const auth = betterAuth({
        baseURL: AUTH_URL,
        secret: 'x'.repeat(32),
        database: drizzleAdapter(db, { provider: 'sqlite', schema }),
        emailAndPassword: {
            enabled: true,
            password: { hash: async () => PASSWORD_HASH, verify: async ({ password }) => password === PASSWORD },
        },
        socialProviders: { github: { clientId: 'client-id', clientSecret: 'client-secret' } },
        databaseHooks: { session: { create: { before: async (session) => ({ data: { ...session, token: AUTH_SESSION_TOKEN } }) } } },
        rateLimit: { enabled: false },
        onAPIError: { throw: true },
        logger: { log: (level, message, ...details) => console.error(`[better-auth] ${level}: ${message}`, ...details.map(toLoggableError)) },
    })

    return { auth, dropTable: (name: AuthTableName) => db.run(sql.raw(`drop table ${name}`)) }
}
