import 'server-only'
import { getIP } from 'better-auth/api'

const SIGN_UP_LIMIT = 3
const MILLISECONDS_PER_SECOND = 1000
const WINDOW_MS = 10 * MILLISECONDS_PER_SECOND
const UNKNOWN_VISITOR = 'unknown'

type SignUpWindow = { count: number; endsAt: number }

const signUpWindows = new Map<string, SignUpWindow>()

const deleteEndedWindows = (now: number) =>
    signUpWindows.forEach(({ endsAt }, visitor) => {
        if (endsAt <= now) signUpWindows.delete(visitor)
    })

/**
 * Counts one sign-up of the visitor address and returns the seconds to wait when it is over the limit, otherwise null.
 * It repeats the `/sign-up` rule of better-auth, whose own limit runs only in `auth.handler` and not for `auth.api`.
 * The count lives in the memory of this process. Requests without a usable address share one count.
 */
export const countSignUp = (headers: Headers) => {
    const now = Date.now()
    deleteEndedWindows(now)

    const visitor = getIP(headers, {}) ?? UNKNOWN_VISITOR
    const { count, endsAt } = signUpWindows.get(visitor) ?? { count: 0, endsAt: now + WINDOW_MS }
    if (count >= SIGN_UP_LIMIT) return Math.ceil((endsAt - now) / MILLISECONDS_PER_SECOND)

    signUpWindows.set(visitor, { count: count + 1, endsAt })
    return null
}
