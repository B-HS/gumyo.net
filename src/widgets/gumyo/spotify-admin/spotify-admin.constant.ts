export const SPOTIFY_ADMIN_PATH = {
    ACCOUNTS: '/admin/spotify/accounts',
    KEYS: '/admin/spotify/keys',
    WIDGETS: '/admin/spotify/widget-tokens',
} as const

export const SPOTIFY_ACTIVE_LABEL = { ON: '사용', OFF: '사용 안 함' } as const

export const SPOTIFY_ACTIVE_OPTIONS = [
    { value: 'true', label: SPOTIFY_ACTIVE_LABEL.ON },
    { value: 'false', label: SPOTIFY_ACTIVE_LABEL.OFF },
]
