'use client'

import type { FC } from 'react'
import { Kbd } from '@sharpening/core/components/kbd'
import { cn } from '@sharpening/core/lib/cn'
import { useIsMacPlatform } from '@shared/hooks/use-is-mac-platform'

export type ShortcutKbdProps = { shortcutKey: string; hasShiftModifier?: boolean; className?: string }

export const ShortcutKbd: FC<ShortcutKbdProps> = ({ shortcutKey, hasShiftModifier = false, className }) => {
    const isMac = useIsMacPlatform()

    const macShortcut = `${hasShiftModifier ? '⇧' : ''}⌘${shortcutKey}`
    const otherShortcut = `Ctrl+${hasShiftModifier ? 'Shift+' : ''}${shortcutKey}`

    return (
        <Kbd data-slot='shortcut-kbd' aria-hidden='true' className={cn('pointer-coarse:hidden', className)}>
            {isMac ? macShortcut : otherShortcut}
        </Kbd>
    )
}
