import { isAPIError } from 'better-auth/api'
import { z } from 'zod'
import { getAuthCapabilities } from '@entities/trip/auth/auth-capabilities'
import { getAuthOrigins } from '@entities/trip/auth/auth-origins.server'
import { recordUserConsents, validateConsentVersions } from '@entities/trip/auth/auth.consent'
import { getAuth } from '@entities/trip/auth/auth.server'
import { countSignUp } from '@entities/trip/auth/sign-up-limit.server'
import { isApiError, toLoggableError } from '@shared/api/api-error'
import { USER_ROLE } from '@shared/constants/auth'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createAuthRoute } from '@shared/server/create-auth-route'
import { readJsonBody } from '@shared/server/read-json-body'
import { assertTrustedOrigin } from '@shared/server/trusted-origin'
import { getEnv } from '@shared/trip/server/env'

const SIGN_UP_MAX_BYTES = 16 * 1024

const signUpSchema = z.object({
    email: z.email(),
    password: z.string().min(1),
    username: z.string().trim().min(1),
    displayUsername: z.string().trim().min(1),
    callbackURL: z.url().optional(),
    termsVersion: z.string().min(1),
    privacyVersion: z.string().min(1),
})

const signUpPayloadSchema = z.looseObject({ user: z.looseObject({ id: z.string().min(1) }) })

const createFailure = (code: string, status: number, message?: string) => Response.json({ code, message }, { status })

const createRateLimitedFailure = (retryAfterSeconds: number) =>
    Response.json({ code: 'RATE_LIMITED' }, { status: HTTP_STATUS.TOO_MANY_REQUESTS, headers: { 'Retry-After': String(retryAfterSeconds) } })

const readSignUpInput = async (request: Request) => {
    try {
        assertTrustedOrigin(request, getAuthOrigins())
        return { payload: await readJsonBody(request, SIGN_UP_MAX_BYTES) }
    } catch (error) {
        if (!isApiError(error)) throw error
        return { failure: createFailure(error.code === 'MALFORMED_JSON' ? 'VALIDATION_ERROR' : error.code, error.status) }
    }
}

const createAccount = async (body: Omit<z.output<typeof signUpSchema>, 'termsVersion' | 'privacyVersion'>, headers: Headers) => {
    try {
        return await getAuth().api.signUpEmail({ body: { ...body, name: body.username }, headers, asResponse: true })
    } catch (error) {
        if (!isAPIError(error) || error.statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR) throw error
        return createFailure(error.body?.code ?? 'FAILED_TO_CREATE_USER', error.statusCode, error.body?.message)
    }
}

const saveConsents = async (userId: string, versions: Parameters<typeof recordUserConsents>[1]) => {
    try {
        await recordUserConsents(userId, versions)
        return true
    } catch (error) {
        console.error('[trip] 약관 동의를 저장하지 못했다', toLoggableError(error))
        return false
    }
}

const hasCurrentVersions = (versions: Parameters<typeof validateConsentVersions>[0]) => {
    try {
        validateConsentVersions(versions)
        return true
    } catch {
        return false
    }
}

const handleSignUp = async (request: Request) => {
    const { payload, failure } = await readSignUpInput(request)
    if (failure) return failure

    const input = signUpSchema.safeParse(payload)
    if (!input.success) return createFailure('VALIDATION_ERROR', HTTP_STATUS.BAD_REQUEST, input.error.issues[0]?.message)

    const { termsVersion, privacyVersion, ...body } = input.data
    const versions = { terms: termsVersion, privacy: privacyVersion }
    if (!hasCurrentVersions(versions)) return createFailure('CONSENT_VERSION_MISMATCH', HTTP_STATUS.BAD_REQUEST)

    const retryAfterSeconds = countSignUp(request.headers)
    if (retryAfterSeconds !== null) return createRateLimitedFailure(retryAfterSeconds)

    const authResponse = await createAccount(body, request.headers)
    if (!authResponse.ok) return authResponse

    const created = signUpPayloadSchema.safeParse(await authResponse.json())
    if (!created.success) return createFailure('FAILED_TO_CREATE_USER', HTTP_STATUS.UNPROCESSABLE_ENTITY)
    if (!(await saveConsents(created.data.user.id, versions))) return createFailure('CONSENT_SAVE_FAILED', HTTP_STATUS.INTERNAL_SERVER_ERROR)

    const headers = new Headers()
    authResponse.headers.getSetCookie().forEach((cookie) => headers.append('set-cookie', cookie))
    return Response.json(
        {
            ...created.data,
            user: { ...created.data.user, role: USER_ROLE.USER },
            verificationRequired: getAuthCapabilities(getEnv()).emailVerification,
        },
        { status: authResponse.status, headers },
    )
}

export const { POST } = createAuthRoute(() => ({ handler: handleSignUp }))
