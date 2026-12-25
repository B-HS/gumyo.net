'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { SITE_TRACK } from '@shared/constants/site-track'
import { useThemeCycle } from '@shared/hooks/use-theme-cycle'
import { BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { BarIconButton, type BarIconButtonProps } from '@shared/ui/bar-icon-button'
import { THEME_MODES } from '@shared/ui/theme-mode.constant'

export type ThemeButtonLabels = { system: string; light: string; dark: string; action: string }
export type ThemeButtonProps = Pick<BarIconButtonProps, 'line' | 'isWide' | 'tooltipSide' | 'className'> & { labels: ThemeButtonLabels }

const MODE_ICON = { system: Monitor, light: Sun, dark: Moon } as const

export const ThemeButton: FC<ThemeButtonProps> = ({ labels, line = 'start', isWide = false, className, ...props }) => {
    const { isHydrated, currentMode, nextMode, cycleTheme } = useThemeCycle(THEME_MODES)
    const Icon = MODE_ICON[currentMode]

    if (!isHydrated)
        return (
            <span
                data-slot='theme-button'
                data-theme-mode='loading'
                aria-hidden='true'
                className={cn('block h-full w-10 shrink-0', BAR_LINE_CLASS[line], isWide && SITE_TRACK.ICON, className)}
            />
        )

    return (
        <BarIconButton
            data-slot='theme-button'
            data-theme-mode={currentMode}
            label={formatLabel(labels.action, { current: labels[currentMode], next: labels[nextMode] })}
            line={line}
            isWide={isWide}
            className={className}
            onClick={cycleTheme}
            {...props}>
            <Icon aria-hidden='true' />
        </BarIconButton>
    )
}
