import 'server-only'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'
import { admin, username } from 'better-auth/plugins'
import { genericOAuth } from 'better-auth/plugins/generic-oauth'
import { z } from 'zod'
import { acceptPendingInvitesForUser } from '@entities/trip/auth/accept-invites'
import { getSocialCredentials } from '@entities/trip/auth/auth-capabilities'
import { getAuthOrigins } from '@entities/trip/auth/auth-origins.server'
import { recordSocialConsents } from '@entities/trip/auth/auth.consent'
import { isEmailVerificationEnabled } from '@entities/trip/auth/email-verification'
import { toLoggableError } from '@shared/api/api-error'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, USER_ROLE } from '@shared/constants/auth'
import { AUTH_COOKIE_PREFIX, USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '@shared/trip/constants/auth'
import { getDb } from '@shared/trip/server/db/client'
import { account, session, user, verification } from '@shared/trip/server/db/schema/auth'
import { sendVerificationEmail } from '@shared/trip/server/email'
import { getEnv } from '@shared/trip/server/env'

const DISABLED_AUTH_PATHS = ['/update-user', '/sign-up/email']
const SOCIAL_CALLBACK_PATH_PREFIX = '/callback/'

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30
const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24
const VERIFICATION_MAX_AGE_SECONDS = 60 * 60

const NAVER_PROFILE_URL = 'https://openapi.naver.com/v1/nid/me'
const NAVER_TIMEOUT_MS = 10_000

const naverProfileSchema = z.object({
    response: z.object({
        id: z.string().min(1),
        email: z.string().min(1),
        nickname: z.string().optional(),
        profile_image: z.string().optional(),
    }),
})

const readNaverUser = async (accessToken: string | undefined) => {
    const response = await fetch(NAVER_PROFILE_URL, {
        headers: { authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(NAVER_TIMEOUT_MS),
    })
    if (!response.ok) return null

    const profile = naverProfileSchema.safeParse(await response.json()).data?.response
    if (!profile) return null
    return { id: profile.id, email: profile.email, name: profile.nickname ?? profile.email, image: profile.profile_image, emailVerified: false }
}

const createNaverPlugin = (credentials: { clientId: string; clientSecret: string }) =>
    genericOAuth({
        config: [
            {
                ...credentials,
                providerId: 'naver',
                authorizationUrl: 'https://nid.naver.com/oauth2.0/authorize',
                tokenUrl: 'https://nid.naver.com/oauth2.0/token',
                userInfoUrl: NAVER_PROFILE_URL,
                scopes: ['name', 'email', 'profile_image'],
                getUserInfo: ({ accessToken }) => readNaverUser(accessToken),
            },
        ],
    })

const acceptInvites = async (userId: string) => {
    try {
        await acceptPendingInvitesForUser(userId)
    } catch (error) {
        console.error('[trip] 초대를 수락하지 못했다. 다음에 로그인할 때 다시 한다', toLoggableError(error))
    }
}

const saveSocialConsents = async (userId: string) => {
    try {
        await recordSocialConsents(userId)
    } catch (error) {
        console.error('[trip] 약관 동의를 저장하지 못했다. 다음에 소셜 계정으로 로그인할 때 다시 한다', toLoggableError(error))
    }
}

const completeSignIn = async ({ userId }: { userId: string }, context: { path?: string } | null) => {
    if (context?.path?.startsWith(SOCIAL_CALLBACK_PATH_PREFIX)) await saveSocialConsents(userId)
    await acceptInvites(userId)
}

const createAuth = () => {
    const env = getEnv()
    const { github, naver } = getSocialCredentials(env)
    const canVerifyEmail = isEmailVerificationEnabled(env)

    return betterAuth({
        appName: 'trip',
        baseURL: env.BETTER_AUTH_URL,
        secret: env.BETTER_AUTH_SECRET,
        trustedOrigins: getAuthOrigins(),
        database: drizzleAdapter(getDb(), { provider: 'mysql', schema: { user, session, account, verification } }),
        emailAndPassword: {
            enabled: true,
            requireEmailVerification: canVerifyEmail,
            minPasswordLength: PASSWORD_MIN_LENGTH,
            maxPasswordLength: PASSWORD_MAX_LENGTH,
        },
        emailVerification: canVerifyEmail
            ? {
                  sendOnSignUp: true,
                  sendOnSignIn: true,
                  expiresIn: VERIFICATION_MAX_AGE_SECONDS,
                  sendVerificationEmail,
                  afterEmailVerification: ({ id }) => acceptInvites(id),
              }
            : undefined,
        socialProviders: { ...(github && { github }) },
        session: { expiresIn: SESSION_MAX_AGE_SECONDS, updateAge: SESSION_UPDATE_AGE_SECONDS },
        databaseHooks: { session: { create: { after: completeSignIn } } },
        advanced: { cookiePrefix: AUTH_COOKIE_PREFIX },
        disabledPaths: DISABLED_AUTH_PATHS,
        plugins: [
            username({ minUsernameLength: USERNAME_MIN_LENGTH, maxUsernameLength: USERNAME_MAX_LENGTH }),
            admin({ defaultRole: USER_ROLE.USER, adminRoles: [USER_ROLE.ADMIN] }),
            ...(naver ? [createNaverPlugin(naver)] : []),
            nextCookies(),
        ],
        onAPIError: { throw: true },
        logger: { log: (level, message, ...details) => console.error(`[better-auth] ${level}: ${message}`, ...details.map(toLoggableError)) },
    })
}

let auth: ReturnType<typeof createAuth> | null = null

export const getAuth = () => (auth ??= createAuth())
