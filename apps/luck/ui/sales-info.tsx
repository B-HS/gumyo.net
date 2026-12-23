import type { FC } from 'react'
import { formatCount, formatMoney } from '@lib/format'
import { cn } from '@lib/utils'

const WIN_TYPES = [
    { label: '자동', barClassName: 'bg-foreground' },
    { label: '수동', barClassName: 'bg-foreground/50' },
    { label: '반자동', barClassName: 'bg-foreground/25' },
] as const

type SalesInfoProps = { totalSales: number; winTypeCounts: (number | null)[] }

export const SalesInfo: FC<SalesInfoProps> = ({ totalSales, winTypeCounts }) => {
    const hasWinTypes = winTypeCounts.some((count) => count !== null)
    const winTypes = WIN_TYPES.map((winType, index) => ({ ...winType, count: winTypeCounts[index] ?? 0 }))

    return (
        <>
            <div className='p-3'>
                <p className='text-muted-foreground'>총 판매금액</p>
                <p className='text-2xl font-medium tracking-tight tabular-nums'>{formatMoney(totalSales)}</p>
            </div>
            {hasWinTypes && (
                <div className='border-t border-border'>
                    <div aria-hidden className='mx-3 mt-3 mb-2 flex h-2 gap-px'>
                        {winTypes
                            .filter(({ count }) => count > 0)
                            .map(({ label, barClassName, count }) => (
                                <span key={label} className={barClassName} style={{ flexGrow: count }} />
                            ))}
                    </div>
                    <dl>
                        {winTypes.map(({ label, count }) => (
                            <div key={label} className='flex h-9 items-center justify-between border-b border-border px-3 last:border-b-0'>
                                <dt className='text-muted-foreground'>1등 {label}</dt>
                                <dd className={cn('font-mono tabular-nums', count === 0 && 'text-muted-foreground')}>{formatCount(count)}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            )}
        </>
    )
}
