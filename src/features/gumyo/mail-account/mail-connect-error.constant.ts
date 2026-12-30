import { MAIL_ERROR_MESSAGE } from '@entities/gumyo/mail-account/mail-account.schema'

/** Why Google sent the visitor back without a connected account. */
export const MAIL_CONNECT_ERROR_MESSAGE = {
    ...MAIL_ERROR_MESSAGE,
    MAIL_OAUTH_STATE_INVALID: '연결 요청이 만료됐습니다.',
    MAIL_OAUTH_EXCHANGE_FAILED: 'Google 이 연결을 거절했습니다.',
    MAIL_OAUTH_ACCOUNT_TAKEN: '이미 다른 사용자가 연결한 메일 계정입니다.',
} as const
