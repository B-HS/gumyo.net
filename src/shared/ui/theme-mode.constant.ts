import type { ThemeMode } from '@shared/hooks/use-theme-cycle'

export const THEME_MODES = ['system', 'light', 'dark'] as const satisfies readonly ThemeMode[]
