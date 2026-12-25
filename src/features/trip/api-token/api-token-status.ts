import type { ApiToken } from '@entities/trip/developer-api/token.validate'

export const getApiTokenStatus = ({ revokedAt, expiresAt }: Pick<ApiToken, 'revokedAt' | 'expiresAt'>, now: number) => {
    if (revokedAt !== null) return 'revoked'
    return expiresAt !== null && Date.parse(expiresAt) <= now ? 'expired' : 'active'
}
