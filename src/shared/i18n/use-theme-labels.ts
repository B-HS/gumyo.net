import { useTranslations } from 'next-intl'
import type { ThemeButtonLabels } from '@shared/ui/theme-button'

/** Texts of the theme button in the language of the page. */
export const useThemeLabels = () => {
    const t = useTranslations('ui')

    return { system: t('themeSystem'), light: t('themeLight'), dark: t('themeDark'), action: t.raw('themeAction') } satisfies ThemeButtonLabels
}
