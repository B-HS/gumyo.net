import { getAiConversation } from '@entities/trip/ai/ai-conversation.repository'
import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { withSession } from '@entities/trip/auth/with-session.server'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ conversationId: string }> }

export const GET = withRouteErrorHandling(
    withSession<Context>(async (_request, { params }, { user }) => successResponse(await getAiConversation(user.id, (await params).conversationId))),
)
