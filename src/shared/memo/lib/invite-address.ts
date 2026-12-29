import { INVITE_PATH } from '@shared/memo/constants/site'

const TOKEN_KEY = 'memo-invite'

/** The token stands behind the `#`, so that no server writes it down. */
export const createInviteHref = (token: string) => `${INVITE_PATH}#${encodeURIComponent(token)}`

const readHash = () => decodeURIComponent(window.location.hash.slice(1))

/** The way through a login loses what is behind the `#`. The tab keeps it until the user is back. */
export const keepInviteToken = () => {
    const token = readHash()
    if (token !== '') sessionStorage.setItem(TOKEN_KEY, token)
}

/** `null` for an address without a token. */
export const readInviteToken = () => readHash() || sessionStorage.getItem(TOKEN_KEY)

export const forgetInviteToken = () => sessionStorage.removeItem(TOKEN_KEY)
