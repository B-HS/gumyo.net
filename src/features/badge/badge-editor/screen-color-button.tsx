'use client'

import { Pipette } from 'lucide-react'
import type { FC } from 'react'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { normalizeHexColor } from '@shared/lib/hex-color'
import { BarIconButton } from '@shared/ui/bar-icon-button'

declare global {
    interface Window {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> }
    }
}

type ScreenColorButtonProps = {
    label: string
    onPick: (hex: string) => void
}

export const ScreenColorButton: FC<ScreenColorButtonProps> = ({ label, onPick }) => {
    const isHydrated = useIsHydrated()
    const EyeDropper = isHydrated ? window.EyeDropper : undefined
    if (!EyeDropper) return null

    const handleClick = async () => {
        const picked = await new EyeDropper().open().catch(() => null)
        const color = picked && normalizeHexColor(picked.sRGBHex)
        if (color) onPick(color)
    }

    return (
        <BarIconButton
            label={label}
            line='none'
            className='size-8 shrink-0 rounded-[var(--sp-radius-control)] border border-input'
            onClick={handleClick}>
            <Pipette />
        </BarIconButton>
    )
}
