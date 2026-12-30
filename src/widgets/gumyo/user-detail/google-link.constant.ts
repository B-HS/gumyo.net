import { createGoogleLinkMessages } from '@entities/auth/create-google-link-messages'

/** Sentences for the codes with which the hub refuses to link a Google account. */
export const GOOGLE_LINK_ERROR_MESSAGE = createGoogleLinkMessages({
    cancelled: '연결을 취소했습니다.',
    expired: '연결 요청이 만료됐습니다.',
    refused: 'Google 이 연결을 거절했습니다.',
    notConfigured: 'Google 로그인이 아직 설정되지 않았습니다.',
    emailMismatch: '로그인한 이메일과 주소가 같은 Google 계정만 연결할 수 있습니다.',
    otherUser: '이미 다른 사용자에게 연결된 Google 계정입니다.',
    unverified: '이메일이 확인되지 않은 Google 계정은 연결할 수 없습니다.',
})
