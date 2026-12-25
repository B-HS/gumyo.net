import { CheckCheck } from 'lucide-react'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type ReadMarkProps = { className?: string }

export const ReadMark: FC<ReadMarkProps> = ({ className }) => (
    <span className={cn('flex shrink-0 items-center gap-1 text-2xs text-muted-foreground', className)}>
        <CheckCheck aria-hidden='true' className='size-3 shrink-0' />
        <span className='self-baseline'>읽음</span>
    </span>
)
