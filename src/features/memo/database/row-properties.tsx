'use client'

import { ChevronDown, ChevronUp, LayoutPanelTop, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, MemoSource } from '@entities/memo/database/database.schema'
import { getPageLayout, listPageProperties } from '@entities/memo/database/page-layout'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { PropertyTalk } from '@features/memo/comment/property-talk.type'
import { PropertyTalkButton } from '@features/memo/comment/property-talk-button'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { RowPropertyValue } from '@features/memo/database/row-property-value'
import { useSeenRow } from '@features/memo/database/use-seen-source'

type RowPropertiesProps = {
    page: MemoPage
    source: MemoSource
    isEditable: boolean
    /** Nobody changes how the database is made. */
    isLocked: boolean
    onPropertyOpen: (property: MemoProperty | null) => void
    onLayoutOpen: () => void
    /** `null` where nobody can say anything. */
    talk: PropertyTalk | null
    className?: string
}

/** What a row has in the properties of its source. Those that stand below the title are not here, and hidden ones come after a press. */
export const RowProperties: FC<RowPropertiesProps> = ({
    page: stored,
    source: storedSource,
    isEditable,
    isLocked,
    onPropertyOpen,
    onLayoutOpen,
    talk,
    className,
}) => {
    const [showsAll, setShowsAll] = useState(false)

    const t = useTranslations('memo')
    const { page, source } = useSeenRow(storedSource, stored)

    const { pinned } = getPageLayout(source)
    const properties = listPageProperties(source).filter(({ id }) => !pinned.includes(id))
    const isShown = (property: MemoProperty) => {
        const visibility = source.settings.layout[property.id] ?? 'shown'
        return visibility === 'shown' || (visibility === 'hidden_when_empty' && readRowValue(page, property) !== null)
    }
    const shown = showsAll ? properties : properties.filter(isShown)
    const hiddenCount = properties.filter((property) => !isShown(property)).length

    return (
        <section aria-label={t('database.properties')} data-slot='row-properties' className={cn('flex flex-col border-y border-border', className)}>
            <dl className='flex flex-col'>
                {shown.map((property) => (
                    <div key={property.id} className='group/property flex min-w-0 border-b border-border last:border-b-0'>
                        <dt className='flex w-32 shrink-0 border-e border-border md:w-40'>
                            <button
                                type='button'
                                disabled={isLocked}
                                onClick={() => onPropertyOpen(property)}
                                className={cn(
                                    'flex min-w-0 flex-1 items-center gap-2 px-1 text-start text-xs text-muted-foreground transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                    !isLocked && 'hover:text-foreground',
                                )}>
                                <PropertyIcon type={property.madeBy ?? property.type} />
                                <span className='truncate leading-normal'>{property.name}</span>
                            </button>
                        </dt>
                        <dd className='relative flex min-w-0 flex-1 items-stretch'>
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
            {hiddenCount > 0 || !isLocked ? (
                <div className='flex flex-wrap items-center gap-1 border-t border-border py-1 first:border-t-0'>
                    {isLocked ? null : (
                        <>
                            <Button type='button' variant='ghost' size='xs' onClick={() => onPropertyOpen(null)} className='text-muted-foreground'>
                                <Plus aria-hidden='true' />
                                {t('database.propertyAdd')}
                            </Button>
                            <Button type='button' variant='ghost' size='xs' onClick={onLayoutOpen} className='text-muted-foreground'>
                                <LayoutPanelTop aria-hidden='true' />
                                {t('database.pageLayout')}
                            </Button>
                        </>
                    )}
                    {hiddenCount > 0 ? (
                        <Button type='button' variant='ghost' size='xs' onClick={() => setShowsAll(!showsAll)} className='text-muted-foreground'>
                            {showsAll ? <ChevronUp aria-hidden='true' /> : <ChevronDown aria-hidden='true' />}
                            {showsAll ? t('database.propertiesFold') : t('database.propertiesHidden', { count: hiddenCount })}
                        </Button>
                    ) : null}
                </div>
            ) : null}
        </section>
    )
}
