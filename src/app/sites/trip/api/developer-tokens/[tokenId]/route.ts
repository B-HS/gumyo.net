import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { revokeDeveloperApiToken } from '@entities/trip/developer-api/token'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ tokenId: string }> }

export const DELETE = withRouteErrorHandling(
    withSession<Context>(async (_request, { params }, { user }) => {
        await revokeDeveloperApiToken(user.id, (await params).tokenId)
        return successResponse({ revoked: true })
    }),
)
