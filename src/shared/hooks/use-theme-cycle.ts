'use client'

import { useTheme } from 'next-themes'
import type { SiteTheme } from '@shared/constants/site-theme'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'

export type ThemeMode = SiteTheme['defaultTheme']

export const useThemeCycle = (modes: readonly ThemeMode[]) => {
    const { theme, resolvedTheme, setTheme } = useTheme()
    const isHydrated = useIsHydrated()

    const currentMode = modes.find((mode) => mode === theme) ?? modes.find((mode) => mode === resolvedTheme) ?? modes[0]
    const nextMode = modes[(modes.indexOf(currentMode) + 1) % modes.length]

    const cycleTheme = () => setTheme(nextMode)

    return { isHydrated, currentMode, nextMode, cycleTheme }
}
