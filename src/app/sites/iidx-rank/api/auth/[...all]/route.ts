import { getAuth } from '@entities/iidx-rank/auth/auth.server'
import { createAuthRoute } from '@shared/server/create-auth-route'

export const { GET, POST } = createAuthRoute(getAuth)
