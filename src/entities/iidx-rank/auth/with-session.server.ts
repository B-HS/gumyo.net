import 'server-only'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { errorResponse } from '@shared/server/route-handler'

export const createAuthRequiredResponse = () => errorResponse('AUTH_REQUIRED', '로그인 후 이용해 주세요.', HTTP_STATUS.UNAUTHORIZED)
