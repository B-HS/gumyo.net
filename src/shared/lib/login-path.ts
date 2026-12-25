import { createSearch } from '@shared/lib/search-params'

export const NEXT_PATH_PARAM = 'next'

const DEFAULT_LOGIN_PATH = '/login'
const DEFAULT_HOME_PATH = '/'
const PLACEHOLDER_ORIGIN = 'http://next-path.invalid'
const PATHNAME_END = /[?#]/

type NextPathOptions = { fallback: string; loginPaths?: readonly string[]; rootPath?: string }

const parseSameOrigin = (value: string, origin: string) => {
    try {
        const url = new URL(value, origin)
        return url.origin === origin ? url : null
    } catch {
        return null
    }
}

const isWithin = (pathname: string, root: string) => pathname === root || pathname.startsWith(`${root}/`)

/**
 * Turns an untrusted `next` value into a path of this site.
 * @param value - raw query value
 * @param options - `fallback` replaces values that leave the site or return to one of `loginPaths`. `rootPath` also rejects paths outside that section
 */
export const resolveNextPath = (value: string | string[] | undefined, { fallback, loginPaths = [DEFAULT_LOGIN_PATH], rootPath }: NextPathOptions) => {
    if (typeof value !== 'string' || !value.startsWith('/')) return fallback

    const url = parseSameOrigin(value, PLACEHOLDER_ORIGIN)
    if (url === null || url.pathname.startsWith('//')) return fallback
    if (loginPaths.some((loginPath) => isWithin(url.pathname, loginPath))) return fallback
    if (rootPath !== undefined && !isWithin(url.pathname, rootPath)) return fallback

    return `${url.pathname}${url.search}${url.hash}`
}

/**
 * Builds the login link that returns to the given page. The home page is the default destination and is left out.
 * @param nextPath - public path with its locale prefix and query
 */
export const createLoginHref = (nextPath: string, { loginPath = DEFAULT_LOGIN_PATH, homePath = DEFAULT_HOME_PATH } = {}) => {
    const [pathname] = nextPath.split(PATHNAME_END)
    return pathname === homePath ? loginPath : `${loginPath}${createSearch({ [NEXT_PATH_PARAM]: nextPath })}`
}

/** Resolves a callback path against the current origin. Browser only. Values that leave the site become the origin itself. */
export const toSameOriginUrl = (path: string) => {
    const { origin } = window.location
    return parseSameOrigin(path, origin)?.href ?? origin
}
