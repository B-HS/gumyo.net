'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { useThemeCycle } from '@shared/hooks/use-theme-cycle'
import { THEME_MODES } from '@shared/ui/theme-mode.constant'

const MODE_ICON = { system: Monitor, light: Sun, dark: Moon } as const

export type ThemeCellProps = { className?: string }

/** Header cell that switches between the light, dark and system themes. Until hydration it is a disabled cell without an icon. */
export const ThemeCell: FC<ThemeCellProps> = ({ className }) => {
    const t = useTranslations('mail.theme')
    const { isHydrated, currentMode, nextMode, cycleTheme } = useThemeCycle(THEME_MODES)

    if (!isHydrated) return <Button type='button' variant='ghost' size='bar-icon' disabled aria-label={t('title')} className={className} />

    const Icon = MODE_ICON[currentMode]
    const label = t('cycleLabel', { current: t(currentMode), next: t(nextMode) })

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button type='button' variant='ghost' size='bar-icon' aria-label={label} onClick={cycleTheme} className={className}>
                    <Icon aria-hidden='true' />
                </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    )
}
