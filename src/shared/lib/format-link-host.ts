const MAILTO_PROTOCOL = 'mailto:'
const ROOT_PATH = '/'

/**
 * Shortens a link for display.
 * @param href - absolute URL or `mailto:` address. A relative path throws
 */
export const formatLinkHost = (href: string) => {
    const { protocol, host, pathname } = new URL(href)
    if (protocol === MAILTO_PROTOCOL) return pathname

    return pathname === ROOT_PATH ? host : `${host}${pathname}`
}
