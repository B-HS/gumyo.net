'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useThemeCycle } from '@shared/hooks/use-theme-cycle'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { THEME_MODES } from '@shared/ui/theme-mode.constant'

const MODE_ICON = { system: Monitor, light: Sun, dark: Moon } as const

export type ThemeCellProps = { className?: string }

/** Header cell that switches between the light, dark and system themes. Until hydration it is a disabled cell without an icon. */
export const ThemeCell: FC<ThemeCellProps> = ({ className }) => {
    const t = useTranslations('mail.theme')
    const { isHydrated, currentMode, nextMode, cycleTheme } = useThemeCycle(THEME_MODES)

    const Icon = isHydrated ? MODE_ICON[currentMode] : null
    const label = isHydrated ? t('cycleLabel', { current: t(currentMode), next: t(nextMode) }) : t('title')

    return (
        <BarIconButton label={label} disabled={!isHydrated} onClick={cycleTheme} className={className}>
            {Icon ? <Icon aria-hidden='true' /> : null}
        </BarIconButton>
    )
}
