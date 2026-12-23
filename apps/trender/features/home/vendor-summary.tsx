import Link from 'next/link'
import type { FC } from 'react'
import { VENDOR_LABEL, VENDOR_ORDER } from '@lib/constants'
import { cn } from '@lib/utils'

type VendorSummaryProps = { counts: Map<string | null, number> }

export const VendorSummary: FC<VendorSummaryProps> = ({ counts }) => (
    <ul className='grid grid-cols-2 overflow-x-clip sm:grid-cols-5'>
        {VENDOR_ORDER.map((vendor) => {
            const count = counts.get(vendor) ?? 0
            return (
                <li key={vendor} className='-me-px border-e border-b border-border'>
                    <Link href={`/vendor/${vendor}`} className='flex flex-col gap-4 p-3 transition-colors hover:bg-muted/50'>
                        <span className='text-xs font-semibold'>{VENDOR_LABEL[vendor]}</span>
                        <span className={cn('text-2xl leading-none font-medium tabular-nums', count === 0 && 'text-muted-foreground')}>{count}</span>
                    </Link>
                </li>
            )
        })}
    </ul>
)
