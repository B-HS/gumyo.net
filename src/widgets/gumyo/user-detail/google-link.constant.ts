const NOT_CONFIGURED_MESSAGE = 'Google 로그인이 아직 설정되지 않았습니다.'
const REFUSED_MESSAGE = 'Google 이 연결을 거절했습니다.'

/** Sentences for the codes with which the hub refuses to link a Google account. */
export const GOOGLE_LINK_ERROR_MESSAGE = {
    'access_denied': '연결을 취소했습니다.',
    'state_mismatch': '연결 요청이 만료됐습니다.',
    'no_code': REFUSED_MESSAGE,
    'invalid_code': REFUSED_MESSAGE,
    'unable_to_get_user_info': REFUSED_MESSAGE,
    'PROVIDER_NOT_FOUND': NOT_CONFIGURED_MESSAGE,
    'oauth_provider_not_found': NOT_CONFIGURED_MESSAGE,
    "email_doesn't_match": '로그인한 이메일과 주소가 같은 Google 계정만 연결할 수 있습니다.',
    'account_already_linked_to_different_user': '이미 다른 사용자에게 연결된 Google 계정입니다.',
    'unable_to_link_account': '이메일이 확인되지 않은 Google 계정은 연결할 수 없습니다.',
} as const
