'use client'

import type { FC } from 'react'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useThemeCycle } from '@shared/hooks/use-theme-cycle'
import { THEME_MODES } from '@shared/ui/theme-mode.constant'

const THEME_HOTKEY = 'd'

export const ThemeHotkey: FC = () => {
    const { cycleTheme } = useThemeCycle(THEME_MODES)

    useKeyboardShortcut([{ key: THEME_HOTKEY, onTrigger: cycleTheme }])

    return null
}
