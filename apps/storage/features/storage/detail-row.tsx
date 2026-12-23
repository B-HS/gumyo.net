import type { FC } from 'react'
import { cn } from '@shared/util/utils'

type DetailRowProps = {
    label: string
    value: string
    valueClassName?: string
}

const DetailRow: FC<DetailRowProps> = ({ label, value, valueClassName }) => {
    return (
        <div className='grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 border-b border-border px-3 py-2 last:border-b-0'>
            <dt className='text-2xs font-medium text-muted-foreground'>{label}</dt>
            <dd className={cn('text-xs wrap-anywhere', valueClassName)}>{value}</dd>
        </div>
    )
}

export { DetailRow }
