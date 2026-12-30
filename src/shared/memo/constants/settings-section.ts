/** The parts of the settings page, in its order. Each has an address of its own. */
export const SETTINGS_SECTIONS = [
    'general',
    'writing',
    'calendar',
    'notifications',
    'lock',
    'offline',
    'ai',
    'transfer',
    'webhooks',
    'developer',
] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]
