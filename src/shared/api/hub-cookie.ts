/** Name of a session cookie, such as `iidx.session`. The part before the dot is shared by every login cookie of the site. */
export type SessionCookieName = `${string}.${string}`

/** Session cookie of the hub login, which most sites share. */
export const HUB_SESSION_COOKIE_NAME = 'better-auth.session_token'

const HOST_BOUND_PREFIX = /^__(?:Secure|Host)-/

const removeHostBoundPrefix = (name: string) => name.replace(HOST_BOUND_PREFIX, '')

const readCookie = (pair: string) => {
    const [name = '', ...values] = pair.split('=')
    return { name: removeHostBoundPrefix(name.trim()), hasValue: values.join('=').trim() !== '' }
}

/**
 * Picks the login cookies of one site from a `Cookie` header and leaves them as the browser sent them. They are the session cookie and the cookies whose name starts the same way.
 * A browser can send several cookies with the same name, set for different domains. All of them stay in order, because only the hub can tell which one is valid.
 * `cookies()` of Next keeps just the last one, so read the header.
 * @param sessionCookieName - `__Secure-` and `__Host-` make no difference, neither here nor in the header.
 */
export const pickLoginCookies = (cookieHeader: string | null, sessionCookieName: SessionCookieName) => {
    const baseName = removeHostBoundPrefix(sessionCookieName)
    const loginCookieStart = baseName.slice(0, baseName.indexOf('.') + 1)

    return (cookieHeader ?? '')
        .split(';')
        .map((pair) => pair.trim())
        .filter((pair) => readCookie(pair).name.startsWith(loginCookieStart))
}

/** Tells whether the header has a session cookie with a value. Only the hub can tell whether that value is valid. */
export const hasSessionCookie = (cookieHeader: string | null, sessionCookieName: SessionCookieName) =>
    pickLoginCookies(cookieHeader, sessionCookieName)
        .map(readCookie)
        .some(({ name, hasValue }) => hasValue && name === removeHostBoundPrefix(sessionCookieName))
