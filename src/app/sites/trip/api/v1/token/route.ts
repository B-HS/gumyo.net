import { withDeveloperApi } from '@entities/trip/developer-api/handler'
import { assertDeveloperApiScope } from '@entities/trip/developer-api/token'

export const GET = (request: Request) =>
    withDeveloperApi(request, async ({ auth }) => {
        assertDeveloperApiScope(auth, 'token:inspect')
        const { token, scopes, userId } = auth
        return {
            token: {
                id: token.id,
                label: token.label,
                scopes,
                prefix: token.tokenPrefix,
                last4: token.tokenLast4,
                createdAt: token.createdAt.toISOString(),
                expiresAt: token.expiresAt?.toISOString() ?? null,
                lastUsedAt: token.lastUsedAt?.toISOString() ?? null,
            },
            capabilities: scopes,
            subject: { userId },
        }
    })
