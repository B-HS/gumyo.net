import { FileText } from 'lucide-react'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'

/** A row that a relation leads to. */
export const RowChip: FC<{ name: string; className?: string }> = ({ name, className }) => (
    <span className={cn(badgeVariants({ variant: 'outline' }), 'max-w-48 shrink-0 gap-1.5', className)}>
        <FileText aria-hidden='true' className='size-3 text-muted-foreground' />
        <span className='truncate leading-normal'>{name}</span>
    </span>
)
