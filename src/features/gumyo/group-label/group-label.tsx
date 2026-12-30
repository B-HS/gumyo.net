import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { isEventColor, resolveGroupColor } from '@shared/constants/event-color'
import { normalizeHexColor } from '@shared/lib/hex-color'
import { ColorSwatch } from '@shared/ui/color-swatch'

export type GroupLabelProps = { name: string | null; color: string | null; className?: string }

/**
 * Color and name of an event group. `null` for the name means that the event has no group.
 * A color outside the nine of the calendar is drawn when it is a hex value, and its value is written next to the name.
 */
export const GroupLabel: FC<GroupLabelProps> = ({ name, color, className }) => {
    if (name === null) return <span className={cn('text-muted-foreground', className)}>그룹 없음</span>

    const customColor = color && !isEventColor(color) ? color : null
    const isHexColor = customColor !== null && normalizeHexColor(customColor) !== null

    return (
        <span className={cn('flex min-w-0 items-center gap-1.5', className)}>
            {isHexColor ? <ColorSwatch style={{ backgroundColor: customColor }} /> : <ColorSwatch className={resolveGroupColor(color)} />}
            <span title={name} className='min-w-0 truncate leading-normal'>
                {name}
            </span>
            {customColor ? <span className='shrink-0 font-mono text-2xs text-muted-foreground'>{customColor}</span> : null}
        </span>
    )
}
