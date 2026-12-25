import { withRouteErrorHandling } from '@entities/trip/auth/route-handler.server'
import { getServerSession } from '@entities/trip/auth/session.server'
import { findComments } from '@entities/trip/community/comment.repository'
import { successResponse } from '@shared/server/route-handler'

type Context = { params: Promise<{ postId: string }> }

export const GET = withRouteErrorHandling(async (_request, { params }: Context) => {
    const [{ postId }, session] = await Promise.all([params, getServerSession()])
    return successResponse(await findComments(postId, session?.user.id ?? null))
})
