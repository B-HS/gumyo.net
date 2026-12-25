export type SiteTheme = { storageKey: string; defaultTheme: 'system' | 'light' | 'dark'; hasHotkey?: boolean }

export const DEFAULT_SITE_THEME = { storageKey: 'theme', defaultTheme: 'system' } as const satisfies SiteTheme
