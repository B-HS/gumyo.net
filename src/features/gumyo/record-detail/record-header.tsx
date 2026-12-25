import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { FactTiles, type FactTile } from '@shared/ui/fact-tiles'

export type RecordHeaderProps = {
    title: string
    media?: ReactNode
    badges?: ReactNode
    description?: ReactNode
    facts?: readonly FactTile[]
}

const PAIR_COUNT = 2

const getLastTileClass = (count: number) => {
    if (count === 1) return 'col-span-full'
    return count % PAIR_COUNT === 0 ? undefined : 'col-span-2'
}

/**
 * Identity of the record and up to four facts in one strip. The last fact fills the rest of the strip.
 */
export const RecordHeader: FC<RecordHeaderProps> = ({ title, media, badges, description, facts = [] }) => (
    <header data-slot='record-header' className='flex shrink-0 flex-col'>
        <div className='flex items-center gap-3 border-b border-border bg-card p-3.5'>
            {media ? <div className='flex shrink-0 items-center'>{media}</div> : null}
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
                <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
                    <h1 className='min-w-0 text-lg leading-6 font-semibold wrap-anywhere text-foreground'>{title}</h1>
                    {badges ? <div className='flex min-w-0 flex-wrap items-center gap-1'>{badges}</div> : null}
                </div>
                {description ? <div className='min-w-0 text-xs leading-4 wrap-anywhere text-muted-foreground'>{description}</div> : null}
            </div>
        </div>
        {facts.length > 0 ? (
            <FactTiles
                items={facts.map((fact, index) =>
                    index === facts.length - 1 ? { ...fact, className: cn(getLastTileClass(facts.length), fact.className) } : fact,
                )}
                className={cn('grid-cols-2 border-b [&_dd]:text-sm [&_dd]:leading-5', facts.length !== PAIR_COUNT && 'md:grid-cols-4')}
            />
        ) : null}
    </header>
)
