'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { listProperties } from '@entities/memo/database/database-parts'
import { readRowValue } from '@entities/memo/database/row-value'
import type { PublicRow, PublicSource } from '@entities/memo/publication/public-database.schema'
import { createVisitorPages, listVisitorPeople, toVisitorRow, toVisitorSource } from '@entities/memo/publication/visitor-state'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { ValueView } from '@features/memo/database/value-view'
import { VisitorStoreProvider } from '@features/memo/visitor/visitor-store-provider'

type PublicRowPropertiesProps = { slug: string; row: PublicRow; source: PublicSource }

/** What a published row has in the properties that visitors may see. Empty ones are left out. */
export const PublicRowProperties: FC<PublicRowPropertiesProps> = ({ slug, row, source }) => {
    const t = useTranslations('memo')

    const known = toVisitorSource(source)
    const page = toVisitorRow(row, source.id)
    const filled = listProperties(known).flatMap((property) => {
        const value = property.type === 'title' ? null : readRowValue(page, property)
        return value === null ? [] : [{ property, value }]
    })
    if (filled.length === 0) return null

    return (
        <VisitorStoreProvider
            slug={slug}
            state={{ pages: createVisitorPages([row], source.id), sources: new Map([[source.id, known]]), views: new Map() }}
            people={listVisitorPeople([row])}>
            <dl aria-label={t('database.properties')} className='flex flex-col border-y border-border'>
                {filled.map(({ property, value }) => (
                    <div key={property.id} className='flex min-w-0 border-b border-border last:border-b-0'>
                        <dt className='flex w-32 shrink-0 items-center gap-2 border-e border-border px-1 text-xs text-muted-foreground md:w-40'>
                            <PropertyIcon type={property.type} />
                            <span className='truncate leading-normal'>{property.name}</span>
                        </dt>
                        <dd className='flex min-h-8 min-w-0 flex-1 items-center px-2.5 py-1.5 text-xs'>
                            <ValueView property={property} value={value} isWrapped />
                        </dd>
                    </div>
                ))}
            </dl>
        </VisitorStoreProvider>
    )
}
