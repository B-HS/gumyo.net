import 'server-only'
import { getTrustedOrigins } from '@shared/server/site-origin'
import { getEnv } from '@shared/trip/server/env'

export const getAuthOrigins = () => [new URL(getEnv().BETTER_AUTH_URL).origin, ...getTrustedOrigins('trip')]
