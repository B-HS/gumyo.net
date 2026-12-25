'use client'

import type { FC, ReactNode } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { SectionBar } from '@shared/ui/section-bar'

type ReadmePreviewProps = {
    items: readonly { id: string; label: string; picture: ReactNode }[]
    selectedId: string | null
    description: string
    isReady: boolean
    onSelect: (id: string) => void
}

const BADGE_CLASS = [
    'flex min-h-6 min-w-6 max-w-full items-center justify-center',
    'aria-pressed:ring-1 aria-pressed:ring-signal aria-pressed:ring-offset-3 aria-pressed:ring-offset-card',
].join(' ')

export const ReadmePreview: FC<ReadmePreviewProps> = ({ items, selectedId, description, isReady, onSelect }) => (
    <section aria-label='README.md' className='@container flex-1 bg-card'>
        <SectionBar title='README.md' description={description} isDescriptionKept />
        <div className='px-[clamp(1rem,5cqw,3.5rem)] pt-7 pb-8'>
            <div aria-hidden='true'>
                <p className='border-b border-border pb-2 text-xl font-semibold'>Tech stack</p>
                <div className='mt-3 h-2 w-[72%] bg-muted' />
                <div className='mt-3 h-2 w-[54%] bg-muted' />
                <p className='mt-6 text-sm font-semibold'>Languages and frameworks</p>
            </div>
            <div className='mt-3 flex flex-wrap items-center gap-2'>
                {items.map(({ id, label, picture }) =>
                    isReady ? (
                        <button
                            key={id}
                            type='button'
                            aria-label={`Edit ${label}`}
                            aria-pressed={id === selectedId}
                            className={BADGE_CLASS}
                            onClick={() => onSelect(id)}>
                            {picture}
                        </button>
                    ) : (
                        <Skeleton key={id} className='h-6 w-24' />
                    ),
                )}
                {isReady && items.length === 0 ? (
                    <p className='flex min-h-6 items-center border border-dashed border-ring px-2.5 text-2xs text-muted-foreground'>
                        Pick an icon to add your first badge
                    </p>
                ) : null}
            </div>
        </div>
    </section>
)
