import { User } from 'lucide-react'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'

type PersonChipProps = { name: string; className?: string }

/** Somebody that a row has. */
export const PersonChip: FC<PersonChipProps> = ({ name, className }) => (
    <Badge data-slot='person-chip' variant='outline' className={cn('min-w-0 shrink-0 gap-1', className)}>
        <User aria-hidden='true' className='text-muted-foreground' />
        <span className='truncate leading-normal'>{name}</span>
    </Badge>
)
