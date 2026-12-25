import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type RecentDrawCellProps = {
    isWinning: boolean
    isBonus: boolean
    isCurrentDraw: boolean
    isFocused: boolean
    isMine: boolean
}

const BONUS_CLASS = 'bg-[repeating-linear-gradient(135deg,color-mix(in_oklch,var(--sp-foreground)_26%,transparent)_0_2px,transparent_2px_5px)]'

const getCellName = ({ isWinning, isBonus, isMine }: Pick<RecentDrawCellProps, 'isWinning' | 'isBonus' | 'isMine'>) => {
    if (!isWinning && !isBonus) return null

    const name = isWinning ? '당첨' : '보너스'
    return isMine ? `${name}, 내 번호` : name
}

export const RecentDrawCell: FC<RecentDrawCellProps> = ({ isWinning, isBonus, isCurrentDraw, isFocused, isMine }) => {
    const name = getCellName({ isWinning, isBonus, isMine })

    return (
        <td
            className={cn(
                'h-6 border-e border-b border-e-border/55 border-b-border p-0',
                isFocused && 'bg-muted',
                isBonus && BONUS_CLASS,
                isWinning && 'bg-foreground/26',
                isWinning && (isCurrentDraw || isFocused) && 'bg-foreground',
                isMine && 'inset-ring inset-ring-foreground',
            )}>
            {name ? <span className='sr-only'>{name}</span> : null}
        </td>
    )
}
