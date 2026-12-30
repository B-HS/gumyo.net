type CspSource = 'script' | 'style' | 'img' | 'connect' | 'font' | 'media' | 'worker' | 'child' | 'frame' | 'manifest'

const createFixedDirectives = (isEmbeddable: boolean) => [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${isEmbeddable ? '*' : "'none'"}`,
    "object-src 'none'",
]

const HSTS_MAX_AGE_SECONDS = 31_536_000

export const CONTENT_SECURITY_POLICY_HEADER = 'Content-Security-Policy'

export const COMMON_SECURITY_HEADERS = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-DNS-Prefetch-Control': 'on',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
} as const satisfies Record<string, string>

/** For a page that takes photos and records sound itself. The browser still asks the user first. */
export const CAPTURING_PERMISSIONS_POLICY = 'camera=(self), microphone=(self), geolocation=()'

export const createStrictTransportSecurity = ({ shouldIncludeSubDomains }: { shouldIncludeSubDomains: boolean }) =>
    `max-age=${HSTS_MAX_AGE_SECONDS}${shouldIncludeSubDomains ? '; includeSubDomains' : ''}`

/** @param options.isEmbeddable - whether other sites may show the page in a frame. Leave out `X-Frame-Options` then, which some browsers still follow. */
export const createContentSecurityPolicy = (
    sources: Partial<Record<CspSource, readonly string[]>>,
    { shouldUpgradeInsecureRequests = false, isEmbeddable = false }: { shouldUpgradeInsecureRequests?: boolean; isEmbeddable?: boolean } = {},
) =>
    [
        ...createFixedDirectives(isEmbeddable),
        ...Object.entries(sources).map(([name, values]) => [`${name}-src 'self'`, ...values].join(' ')),
        ...(shouldUpgradeInsecureRequests ? ['upgrade-insecure-requests'] : []),
    ].join('; ')
