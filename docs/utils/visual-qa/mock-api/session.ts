import { z } from 'zod'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { createScopedState } from './mock-route'

export const COOKIE_PREFIX = 'better-auth.'

const SESSION_COOKIE = 'session_token'
const DEFAULT_SCOPE = 'default'
const SESSION_DAYS = 30
const MS_PER_DAY = 24 * 60 * 60 * 1000
const DEFAULT_STREAM_DELAY_MS = 12
const LIST_SEPARATOR = /[,|]/

const splitList = (value: string) =>
    value
        .split(LIST_SEPARATOR)
        .map((item) => item.trim())
        .filter(Boolean)

const listSchema = z.string().default('').transform(splitList)

const switchesSchema = z
    .object({
        [SESSION_COOKIE]: z.string().optional(),
        mock_scope: z.string().default(DEFAULT_SCOPE),
        mock_delay: z.coerce.number().default(0),
        mock_delay_on: listSchema,
        mock_fail: listSchema,
        mock_unauth: listSchema,
        mock_empty: listSchema,
        mock_ai_status: z.enum(['active', 'reauth_required', 'disabled']).default('active'),
        mock_ai_reply: z.enum(['markdown', 'html']).default('markdown'),
        mock_stream_delay: z.coerce.number().default(DEFAULT_STREAM_DELAY_MS),
        mock_subscription: z.enum(['active', 'inactive']).default('active'),
        mock_quota: z.coerce.number().optional(),
    })
    .transform((cookies) => ({
        isSignedIn: Boolean(cookies[SESSION_COOKIE]),
        scope: cookies.mock_scope,
        delay: cookies.mock_delay,
        delayed: cookies.mock_delay_on,
        failed: cookies.mock_fail,
        unauthorized: cookies.mock_unauth,
        empty: cookies.mock_empty,
        aiStatus: cookies.mock_ai_status,
        aiReply: cookies.mock_ai_reply,
        streamDelay: cookies.mock_stream_delay,
        isSubscriptionActive: cookies.mock_subscription === 'active',
        quotaPercent: cookies.mock_quota ?? null,
    }))

export type MockSwitches = z.output<typeof switchesSchema>

/**
 * Reads the login and the switches of a request from its cookies. All of them start with `better-auth.`, because the app forwards only such cookies to the hub.
 */
export const readSwitches = (request: Request) =>
    switchesSchema.parse(
        Object.fromEntries(
            [...new Bun.CookieMap(request.headers.get('cookie') ?? '')]
                .filter(([name]) => name.startsWith(COOKIE_PREFIX))
                .map(([name, value]) => [name.slice(COOKIE_PREFIX.length), value]),
        ),
    )

const updateUserSchema = z.object({ name: z.string().min(1) })

export const accountStates = createScopedState(() => ({ name: '홍길동' }))

const createSessionBody = (scope: string) => ({
    session: {
        id: 'mock-session',
        userId: 'mock-user',
        token: 'mock-token',
        expiresAt: new Date(Date.now() + SESSION_DAYS * MS_PER_DAY).toISOString(),
    },
    user: { id: 'mock-user', name: accountStates.get(scope).name, email: 'user@example.com', emailVerified: true, image: null, role: 'user' },
    timezone: KST_TIME_ZONE,
    permissions: {},
})

/** Answers the login paths. A social login goes nowhere, so the button can be pressed without leaving the page. */
export const answerSession = (path: string, { isSignedIn, scope }: MockSwitches, body: unknown) => {
    if (path === '/api/auth/get-session') return Response.json(isSignedIn ? createSessionBody(scope) : null)
    if (path === '/api/auth/update-user') {
        const { data: changes } = updateUserSchema.safeParse(body)
        if (!isSignedIn || changes === undefined) return Response.json({ code: 'UNAUTHORIZED', message: 'mock failure' }, { status: 401 })
        accountStates.get(scope).name = changes.name
        return Response.json({ status: true })
    }
    if (path === '/api/auth/sign-out')
        return Response.json({ success: true }, { headers: { 'Set-Cookie': `${COOKIE_PREFIX}${SESSION_COOKIE}=; Path=/; Max-Age=0` } })
    return path.startsWith('/api/auth/') ? Response.json({ url: '', redirect: false }) : null
}
