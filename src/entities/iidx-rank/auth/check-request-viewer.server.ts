import 'server-only'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { VIEWER_CHANGED_ERROR_CODE, VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'
import { errorResponse } from '@shared/server/route-handler'

/**
 * Returns a 409 when the screen that sent the request belongs to another account than the session. A request without the header passes.
 * @param userId - the user of the session
 */
export const checkRequestViewer = (request: Request, userId: string) => {
    const viewerId = request.headers.get(VIEWER_ID_HEADER)
    if (viewerId === null || viewerId === userId) return null

    return errorResponse(VIEWER_CHANGED_ERROR_CODE, '다른 계정으로 로그인되어 있어 저장하지 않았습니다.', HTTP_STATUS.CONFLICT)
}
