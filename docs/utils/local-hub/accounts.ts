import { resolve } from 'node:path'
import type { SiteId } from '@shared/constants/site'
import { type Role, ROLES, type Slot } from './slot'

export const AUTH_SECRET = 'local-hub-only-auth-secret-0123456789'
export const PASSWORD = 'local-hub-password'

export const SIGNED_IN_ROLES = ROLES.filter((role) => role !== 'guest')
export type SignedInRole = (typeof SIGNED_IN_ROLES)[number]

export const ACCOUNTS = {
    admin: { name: '관리자', email: 'admin@example.test', username: 'local_admin' },
    user: { name: '일반 사용자', email: 'user@example.test', username: 'local_user' },
} as const

export const HUB_ONLY_ACCOUNTS = [
    { role: 'editor', name: '편집자', email: 'editor@example.test', githubId: 9100 },
    { role: 'operator', name: '운영자', email: 'operator@example.test', githubId: 9101 },
    { role: 'staff', name: '편집자 겸 운영자', email: 'staff@example.test', githubId: 9102 },
] as const satisfies { role: SignedInRole; name: string; email: string; githubId: number }[]
export type HubOnlyAccount = (typeof HUB_ONLY_ACCOUNTS)[number]

export const HUB_SESSION_COOKIE = 'better-auth.session_token'
const IIDX_SESSION_COOKIE = 'iidx.session'
const TRIP_SESSION_COOKIE = 'trip.session_token'
const TRENDER_SESSION_COOKIE = 'tt_session'
const RBMS_SESSION_COOKIE = 'rbms.session'

export type Cookie = { name: string; value: string; domain: string }

export const getSessionToken = (role: SignedInRole) => `local-hub-session-${role}`

export const signCookie = (value: string) =>
    encodeURIComponent(`${value}.${new Bun.CryptoHasher('sha256', AUTH_SECRET).update(value).digest('base64')}`)

const createHubCookies = (slot: Slot, role: SignedInRole): Cookie[] => [
    { name: HUB_SESSION_COOKIE, value: signCookie(getSessionToken(role)), domain: `.${slot.domain}` },
]

const createOwnCookies = (slot: Slot, name: string, value: string): Cookie[] =>
    [slot.origins.old, slot.origins.new].map((origin) => ({ name, value, domain: new URL(origin).hostname }))

const createSignedOwnCookies = (name: string) => (slot: Slot, role: SignedInRole) =>
    HUB_ONLY_ACCOUNTS.some((account) => account.role === role) ? null : createOwnCookies(slot, name, signCookie(getSessionToken(role)))

const createIidxCookies = (slot: Slot, role: SignedInRole): Cookie[] | null => {
    if (HUB_ONLY_ACCOUNTS.some((account) => account.role === role)) return null
    const token = getSessionToken(role)
    return [
        { name: HUB_SESSION_COOKIE, value: signCookie(token), domain: new URL(slot.origins.old).hostname },
        { name: IIDX_SESSION_COOKIE, value: token, domain: `.${slot.domain}` },
    ]
}

const createTrenderCookies = (slot: Slot, role: SignedInRole): Cookie[] => [
    ...createHubCookies(slot, role),
    { name: TRENDER_SESSION_COOKIE, value: getSessionToken(role), domain: new URL(slot.origins.old).hostname },
]

const createRbmsCookies = (slot: Slot, role: SignedInRole): Cookie[] | null => {
    if (role === 'staff') return null
    const siteCookie = { name: RBMS_SESSION_COOKIE, value: getSessionToken(role), domain: `.${slot.domain}` }
    return role === 'operator' ? [siteCookie] : [...createHubCookies(slot, role), siteCookie]
}

const createTripCookies = (slot: Slot, role: SignedInRole): Cookie[] => [
    ...createHubCookies(slot, role),
    { name: TRIP_SESSION_COOKIE, value: signCookie(getSessionToken(role)), domain: new URL(slot.origins.old).hostname },
]

const COOKIE_FACTORIES: Partial<Record<SiteId, (slot: Slot, role: SignedInRole) => Cookie[] | null>> = {
    'blog': createHubCookies,
    'calendar': createHubCookies,
    'gumyo': createHubCookies,
    'iidx-rank': createIidxCookies,
    'rbms': createRbmsCookies,
    'resume': createHubCookies,
    'rirekisyo': createHubCookies,
    'storage': createHubCookies,
    'trender': createTrenderCookies,
    'trip': createTripCookies,
}

const toStorageState = (cookies: Cookie[]) => ({
    cookies: cookies.map((cookie) => ({ ...cookie, path: '/', expires: -1, httpOnly: true, secure: false, sameSite: 'Lax' })),
    origins: [],
})

export const writeAccounts = async (slot: Slot) => {
    const createCookies = COOKIE_FACTORIES[slot.site]
    const entries = ROLES.flatMap((role) => {
        const cookies = role === 'guest' ? [] : createCookies?.(slot, role)
        return cookies ? [{ role, cookies, path: resolve(slot.accounts, `${role}.json`) }] : []
    })
    await Promise.all(entries.map(({ cookies, path }) => Bun.write(path, JSON.stringify(toStorageState(cookies), null, 4))))
    const accounts: Partial<Record<Role, string>> = Object.fromEntries(entries.map(({ role, path }) => [role, path]))
    return accounts
}
