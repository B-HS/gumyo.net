import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@/shared/lib/utils'

const CELL_TONE_CLASS = {
    default:
        'bg-background text-foreground hover:bg-muted aria-pressed:bg-card aria-pressed:shadow-[inset_0_-1px_0_0_var(--sp-foreground)] aria-[current=page]:bg-card aria-[current=page]:shadow-[inset_0_-1px_0_0_var(--sp-foreground)]',
    primary: 'bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-muted',
    destructive: 'bg-background text-destructive hover:bg-destructive/10 hover:text-destructive',
} as const

export type CellButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size'> & {
    tone?: keyof typeof CELL_TONE_CLASS
    isIcon?: boolean
}

export const CellButton: FC<CellButtonProps> = ({ tone = 'default', isIcon = false, className, ...props }) => (
    <Button
        variant='ghost'
        size='bar'
        className={cn(
            'h-auto min-h-10 self-stretch disabled:text-muted-foreground/60 disabled:opacity-100',
            CELL_TONE_CLASS[tone],
            isIcon && 'w-11 px-0',
            className,
        )}
        {...props}
    />
)
