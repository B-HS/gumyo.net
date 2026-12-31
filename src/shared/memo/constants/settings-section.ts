/** The parts of the settings page, in its order. Each has an address of its own. */
export const SETTINGS_SECTIONS = [
    'general',
    'writing',
    'calendar',
    'notifications',
    'lock',
    'offline',
    'ai',
    'connect',
    'transfer',
    'webhooks',
    'app',
    'developer',
] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]
