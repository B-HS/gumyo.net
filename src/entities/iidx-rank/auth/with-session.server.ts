import 'server-only'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { errorResponse } from '@shared/server/route-handler'
import { createWithSession } from '@shared/server/with-session'

export const createAuthRequiredResponse = () => errorResponse('AUTH_REQUIRED', '로그인 후 이용해 주세요.', HTTP_STATUS.UNAUTHORIZED)

export const withSession = createWithSession({ getSession, onUnauthorized: createAuthRequiredResponse })
