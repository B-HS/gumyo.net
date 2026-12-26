export const DEFAULT_SETTINGS_TAB = 'profile'

const SETTINGS_TABS = [DEFAULT_SETTINGS_TAB, 'tokens', 'sync', 'rivals', 'dans', 'ai'] as const

export type SettingsTab = (typeof SETTINGS_TABS)[number]

/** Other screens link to `dans`, `ai` and `rivals`. An unknown value opens the first tab. */
export const parseSettingsTab = (value: string | undefined) => SETTINGS_TABS.find((tab) => tab === value) ?? DEFAULT_SETTINGS_TAB
