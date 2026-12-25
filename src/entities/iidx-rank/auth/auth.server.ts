import 'server-only'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { oAuthProxy } from 'better-auth/plugins'
import type { NaverProfile } from 'better-auth/social-providers'
import { and, eq, inArray } from 'drizzle-orm'
import { getSocialProviderCredentials } from '@entities/iidx-rank/auth/social-providers.server'
import { ensureUserProfile } from '@entities/iidx-rank/profile/user-summary.server'
import { toLoggableError } from '@shared/api/api-error'
import { USER_ROLE } from '@shared/constants/auth'
import { account, session, user, verification } from '@shared/iidx-rank/server/db/auth-schema'
import { getDb } from '@shared/iidx-rank/server/db/get-db'
import { getEnv } from '@shared/iidx-rank/server/env'
import { getSiteRequestOrigins } from '@shared/iidx-rank/server/request-origin'
import { createSessionReader } from '@shared/server/create-session-reader'

const EMAIL_LOCAL_PART_SEPARATOR = '@'

const mapNaverProfile = ({ response }: NaverProfile) => ({
    name: response.name || response.nickname || response.email?.split(EMAIL_LOCAL_PART_SEPARATOR, 1)[0] || '',
})

const createSocialProviders = () => {
    const { github, naver } = getSocialProviderCredentials()
    return { ...(github && { github }), ...(naver && { naver: { ...naver, mapProfileToUser: mapNaverProfile } }) }
}

const createUserProfile = async (userId: string) => {
    try {
        await ensureUserProfile(userId)
    } catch (error) {
        console.error('[iidx-rank] 가입한 계정의 프로필을 만들지 못했다', toLoggableError(error))
    }
}

const promoteBootstrapAdmin = async (userId: string) => {
    const { ADMIN_BOOTSTRAP_EMAILS } = getEnv()
    if (ADMIN_BOOTSTRAP_EMAILS.length === 0) return
    try {
        await getDb()
            .update(user)
            .set({ role: USER_ROLE.ADMIN })
            .where(and(eq(user.id, userId), eq(user.emailVerified, true), inArray(user.email, ADMIN_BOOTSTRAP_EMAILS)))
    } catch (error) {
        console.error('[iidx-rank] 로그인한 계정의 관리자 역할을 맞추지 못했다', toLoggableError(error))
    }
}

const createAuth = () => {
    const { ADMIN_BOOTSTRAP_EMAILS, BETTER_AUTH_SECRET, BETTER_AUTH_URL } = getEnv()

    return betterAuth({
        baseURL: BETTER_AUTH_URL,
        secret: BETTER_AUTH_SECRET,
        trustedOrigins: getSiteRequestOrigins(),
        database: drizzleAdapter(getDb(), { provider: 'sqlite', schema: { user, session, account, verification } }),
        emailAndPassword: { enabled: true },
        account: { encryptOAuthTokens: true },
        socialProviders: createSocialProviders(),
        plugins: [oAuthProxy({ productionURL: BETTER_AUTH_URL })],
        user: {
            additionalFields: { role: { type: [USER_ROLE.USER, USER_ROLE.ADMIN], required: false, defaultValue: USER_ROLE.USER, input: false } },
        },
        databaseHooks: {
            user: {
                create: {
                    before: async (data) => {
                        const isBootstrapAdmin = data.emailVerified && ADMIN_BOOTSTRAP_EMAILS.includes(data.email.toLowerCase())
                        return { data: { ...data, role: isBootstrapAdmin ? USER_ROLE.ADMIN : USER_ROLE.USER } }
                    },
                    after: ({ id }) => createUserProfile(id),
                },
            },
            session: { create: { after: ({ userId }) => promoteBootstrapAdmin(userId) } },
        },
        rateLimit: { enabled: true },
        advanced: { database: { generateId: 'uuid' } },
        onAPIError: { throw: true },
        logger: { log: (level, message, ...details) => console.error(`[better-auth] ${level}: ${message}`, ...details.map(toLoggableError)) },
    })
}

let auth: ReturnType<typeof createAuth> | null = null

export const getAuth = () => (auth ??= createAuth())

export const getSession = createSessionReader({ getAuth })

export type IidxSession = NonNullable<Awaited<ReturnType<typeof getSession>>>
