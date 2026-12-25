import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type CharacterCountProps = { length: number; maxLength: number; label?: string; className?: string }

export const CharacterCount: FC<CharacterCountProps> = ({ length, maxLength, label, className }) => (
    <span data-slot='character-count' className={cn('shrink-0 font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums', className)}>
        {label ? <span className='sr-only'>{label}</span> : null}
        <span className={cn(length > 0 && 'text-foreground', length > maxLength && 'text-destructive')}>{length}</span> / {maxLength}
    </span>
)
