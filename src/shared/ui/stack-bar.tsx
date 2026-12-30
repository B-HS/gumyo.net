import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatCount } from '@shared/ui/format-count'

export type StackBarPiece = { key: string; label: string; count: number; background: string }
export type StackBarProps = {
    pieces: readonly StackBarPiece[]
    className?: string
    /** Shows the count of a piece while the pointer rests on it. */
    hasPieceTitles?: boolean
}

/** One bar divided by how many items each piece has, in the given order. Its name lists every count. */
export const StackBar: FC<StackBarProps> = ({ pieces, className, hasPieceTitles }) => (
    <div
        data-slot='stack-bar'
        role='img'
        aria-label={pieces.map(({ label, count }) => `${label} ${formatCount(count)}`).join(', ')}
        className={cn('flex min-w-0 gap-px overflow-hidden bg-foreground/40 p-px', className)}>
        {pieces
            .filter(({ count }) => count > 0)
            .map(({ key, label, count, background }) => (
                <span
                    key={key}
                    title={hasPieceTitles ? `${label} ${formatCount(count)}` : undefined}
                    className='min-w-0.5 basis-0'
                    style={{ flexGrow: count, background }}
                />
            ))}
    </div>
)
