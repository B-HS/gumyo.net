import 'server-only'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { checkRequestViewer } from '@entities/iidx-rank/auth/check-request-viewer.server'
import { createAuthRequiredResponse } from '@entities/iidx-rank/auth/with-session.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { isSiteRequestOrigin } from '@shared/iidx-rank/server/request-origin'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { errorResponse } from '@shared/server/route-handler'

type RequireWriterOptions = { shouldBeAdmin?: boolean }

/**
 * Checks the origin, the session, the role and the viewer of a write request, and returns the session or the response to send.
 * A failed session read is thrown, so call it inside the `try` of the route, which knows the code of its own failure.
 */
export const requireWriter = async (request: Request, { shouldBeAdmin = false }: RequireWriterOptions = {}) => {
    if (!isSiteRequestOrigin(request.headers.get('origin'))) {
        return { response: errorResponse('ORIGIN_NOT_ALLOWED', '허용되지 않은 출처의 요청입니다.', HTTP_STATUS.FORBIDDEN) }
    }

    const session = await getSession()
    if (session === null) return { response: createAuthRequiredResponse() }
    if (shouldBeAdmin && !isAdminRole(session.user.role)) {
        return { response: errorResponse('ADMIN_REQUIRED', '관리자만 할 수 있습니다.', HTTP_STATUS.FORBIDDEN) }
    }

    const viewerFailure = checkRequestViewer(request, session.user.id)
    return viewerFailure === null ? { session } : { response: viewerFailure }
}
