/** Sentences for the `error` that the hub puts in the address when connecting an account fails. */
export const SPOTIFY_CONNECT_ERROR_MESSAGE = {
    SPOTIFY_OAUTH_STATE_INVALID: '연결 요청이 만료됐습니다. 다시 연결하세요.',
    SPOTIFY_OAUTH_EXCHANGE_FAILED: 'Spotify 가 연결을 거절했습니다.',
    SPOTIFY_OAUTH_ACCOUNT_TAKEN: '이미 다른 사용자가 연결한 Spotify 계정입니다.',
} as const
