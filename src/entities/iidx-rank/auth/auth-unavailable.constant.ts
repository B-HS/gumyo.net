import { HTTP_STATUS } from '@shared/constants/http-status'

export const AUTH_UNAVAILABLE_FAILURE = {
    code: 'AUTH_UNAVAILABLE',
    message: '인증 서비스를 사용할 수 없습니다.',
    status: HTTP_STATUS.SERVICE_UNAVAILABLE,
}
