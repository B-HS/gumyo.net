'use client'

import { useTheme } from 'next-themes'
import type { FC } from 'react'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'

const THEME_HOTKEY = 'd'

export const ThemeHotkey: FC = () => {
    const { resolvedTheme, setTheme } = useTheme()

    useKeyboardShortcut([{ key: THEME_HOTKEY, onTrigger: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark') }])

    return null
}
