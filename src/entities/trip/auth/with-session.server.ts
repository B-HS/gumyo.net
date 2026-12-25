import 'server-only'
import { getServerSession } from '@entities/trip/auth/session.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { errorResponse } from '@shared/server/route-handler'
import { createWithSession } from '@shared/server/with-session'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'

export const withSession = createWithSession({
    getSession: getServerSession,
    onUnauthorized: () => errorResponse('UNAUTHORIZED', ERROR_MESSAGE.UNAUTHORIZED, HTTP_STATUS.UNAUTHORIZED),
})
