'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { tablesQueryOptions } from '@entities/rbms/table/table.query-options'
import type { RegisteredTable } from '@entities/rbms/table/table.schema'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { Link } from '@shared/i18n/navigation'
import { getTablePath } from '@shared/rbms/constants/route'
import { EmptyState } from '@shared/ui/empty-state'
import { LinkPending } from '@shared/ui/link-pending'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RowList } from '@shared/ui/row-list'

const countCharts = ({ folders }: RegisteredTable) => folders.reduce((total, { charts }) => total + charts.length, 0)

/** The tables that an administrator registered on the server. */
export const RegisteredTableList: FC = () => {
    const t = useTranslations('browse.table.list')
    const { data: tables, isError, isFetching, refetch } = useQuery(tablesQueryOptions())

    if (tables === undefined)
        return isError ? (
            <RbmsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={() => refetch()} />
        ) : (
            <ListSkeleton label={t('loading')} count={1} variant='double' hasLeading hasClosingLine={false} />
        )

    if (tables.length === 0) return <EmptyState size='section' title={t('empty')} />

    return (
        <RowList label={t('listLabel')} hasClosingLine={false}>
            {tables.map((table) => (
                <ListRow
                    key={table.id}
                    leading={
                        <span aria-hidden='true' className='flex size-8 items-center justify-center bg-muted text-sm font-semibold'>
                            {table.name.slice(0, 1)}
                        </span>
                    }
                    title={
                        <>
                            {table.name}
                            <LinkPending />
                        </>
                    }
                    linkTitle={table.name}
                    description={t('stats', { charts: countCharts(table), folders: table.folders.length, courses: table.courses.length })}
                    href={getTablePath(table.id)}
                    linkComponent={Link}
                />
            ))}
        </RowList>
    )
}
