'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { listPinnedProperties } from '@entities/memo/database/page-layout'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { PropertyTalk } from '@features/memo/comment/property-talk.type'
import { PropertyTalkButton } from '@features/memo/comment/property-talk-button'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { RowPropertyValue } from '@features/memo/database/row-property-value'
import { useSeenRow } from '@features/memo/database/use-seen-source'

type PinnedPropertiesProps = { page: MemoPage; source: MemoSource; isEditable: boolean; isLocked: boolean; talk: PropertyTalk | null }

const WIDE_COLUMNS = ['sm:grid-cols-1', 'sm:grid-cols-2', 'sm:grid-cols-3', 'sm:grid-cols-4'] as const

/** The few properties that stand below the title of a row, larger than the others. */
export const PinnedProperties: FC<PinnedPropertiesProps> = ({ page: stored, source: storedSource, isEditable, isLocked, talk }) => {
    const t = useTranslations('memo')
    const { page, source } = useSeenRow(storedSource, stored)

    const pinned = listPinnedProperties(source)
    if (pinned.length === 0) return null

    return (
        <dl
            aria-label={t('database.pinned')}
            data-slot='pinned-properties'
            className={cn('grid border-s border-t border-border', pinned.length > 1 && 'grid-cols-2', WIDE_COLUMNS[pinned.length - 1])}>
            {pinned.map((property) => (
                <div key={property.id} className='group/property flex min-w-0 flex-col border-e border-b border-border bg-card'>
                    <dt className='flex min-w-0 items-center gap-1.5 px-2.5 pt-2.5 text-2xs text-muted-foreground'>
                        <PropertyIcon type={property.madeBy ?? property.type} />
                        <span className='truncate leading-normal'>{property.name}</span>
                    </dt>
                    <dd className='relative flex min-h-11 min-w-0 flex-1 items-stretch [&>button:first-child]:text-sm [&>div]:text-sm'>
                        <RowPropertyValue
                            page={page}
                            property={property}
                            stored={{ page: stored, source: storedSource }}
                            isEditable={isEditable}
                            isLocked={isLocked}
                        />
                        {talk === null ? null : <PropertyTalkButton property={property} talk={talk} />}
                    </dd>
                </div>
            ))}
        </dl>
    )
}
