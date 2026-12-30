export const CREDENTIAL_LIFETIMES = ['30d', '90d', '1y', 'forever'] as const

export type CredentialLifetime = (typeof CREDENTIAL_LIFETIMES)[number]

/** What the hub takes as `expiresInDays`. Without days, a credential never expires. */
export const DAYS_BY_CREDENTIAL_LIFETIME = {
    '30d': 30,
    '90d': 90,
    '1y': 365,
    'forever': undefined,
} as const satisfies Record<CredentialLifetime, number | undefined>
