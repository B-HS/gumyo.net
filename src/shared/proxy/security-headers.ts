type CspSource = 'script' | 'style' | 'img' | 'connect' | 'font' | 'media' | 'worker' | 'child' | 'frame' | 'manifest'

const FIXED_DIRECTIVES = ["default-src 'self'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "object-src 'none'"]

const HSTS_MAX_AGE_SECONDS = 31_536_000

export const CONTENT_SECURITY_POLICY_HEADER = 'Content-Security-Policy'

export const COMMON_SECURITY_HEADERS = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-DNS-Prefetch-Control': 'on',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
} as const satisfies Record<string, string>

export const createStrictTransportSecurity = ({ shouldIncludeSubDomains }: { shouldIncludeSubDomains: boolean }) =>
    `max-age=${HSTS_MAX_AGE_SECONDS}${shouldIncludeSubDomains ? '; includeSubDomains' : ''}`

export const createContentSecurityPolicy = (
    sources: Partial<Record<CspSource, readonly string[]>>,
    { shouldUpgradeInsecureRequests = false }: { shouldUpgradeInsecureRequests?: boolean } = {},
) =>
    [
        ...FIXED_DIRECTIVES,
        ...Object.entries(sources).map(([name, values]) => [`${name}-src 'self'`, ...values].join(' ')),
        ...(shouldUpgradeInsecureRequests ? ['upgrade-insecure-requests'] : []),
    ].join('; ')
