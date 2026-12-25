import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatPeople } from '@shared/luck/lib/format'
import { FactList } from '@shared/ui/fact-list'
import { Section } from '@shared/ui/section'

export type WinTypeCounts = { automatic: number | null; manual: number | null; semiAutomatic: number | null; total: number }
export type WinTypeBreakdownProps = { counts: WinTypeCounts }

export const WinTypeBreakdown: FC<WinTypeBreakdownProps> = ({ counts }) => {
    const winTypes = [
        { id: 'automatic', label: '자동', count: counts.automatic, barClassName: 'bg-foreground' },
        { id: 'manual', label: '수동', count: counts.manual, barClassName: 'bg-foreground/50' },
        { id: 'semi-automatic', label: '반자동', count: counts.semiAutomatic, barClassName: 'bg-foreground/25' },
    ]
    if (winTypes.every(({ count }) => count === null)) return null

    const facts = [...winTypes, { id: 'total', label: '합계', count: counts.total }].map(({ id, label, count }) => {
        const people = count ?? 0
        return {
            id,
            label,
            value: <span className={cn(people === 0 && 'text-muted-foreground')}>{formatPeople(people)}</span>,
            isMono: true,
            className: 'min-h-9',
        }
    })

    return (
        <Section title='1등이 고른 방법'>
            <div aria-hidden='true' className='flex h-8 shrink-0 items-center gap-px border-b border-border px-3.5'>
                {winTypes.map(({ id, count, barClassName }) =>
                    count ? <span key={id} className={cn('h-3 basis-0', barClassName)} style={{ flexGrow: count }} /> : null,
                )}
            </div>
            <FactList items={facts} />
        </Section>
    )
}
