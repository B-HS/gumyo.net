import type { ThemeButtonLabels } from '@shared/ui/theme-button'

/** Texts of the theme button on a site that is only in Korean. Kept apart from the shared messages, so that the browser does not load all of them. */
export const KOREAN_THEME_LABELS = {
    system: '시스템',
    light: '라이트',
    dark: '다크',
    action: '테마: {current}, 누르면 {next}',
} as const satisfies ThemeButtonLabels
