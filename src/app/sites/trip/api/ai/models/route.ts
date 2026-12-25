import { listAiModels } from '@entities/trip/ai/ai-key.repository'
import { aiProviderSchema } from '@entities/trip/ai/ai.validate'
import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { successResponse } from '@shared/server/route-handler'

const REFRESH_ON = '1'

export const GET = withRouteErrorHandling(
    withSession(async (request, _context, { user }) => {
        const { searchParams } = new URL(request.url)
        const provider = aiProviderSchema.parse(searchParams.get('provider'))
        return successResponse(await listAiModels(user.id, provider, { isRefresh: searchParams.get('refresh') === REFRESH_ON }))
    }),
)
