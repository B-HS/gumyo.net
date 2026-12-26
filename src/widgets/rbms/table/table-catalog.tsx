import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TableSnapshotSummary } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { RegisteredTableList } from '@widgets/rbms/table/registered-table-list'
import { TableSnapshotListItem } from '@widgets/rbms/table/table-snapshot-list-item'

export type TableCatalogProps = {
    tables: readonly TableSnapshotSummary[]
    /** Origin of the addresses that the game registers. They have no locale. */
    origin: string
}

export const TableCatalog: FC<TableCatalogProps> = ({ tables, origin }) => {
    const t = useTranslations('browse.table.catalog')

    return (
        <>
            <p className='border-b border-border bg-card px-3.5 py-2.5 text-xs leading-5 break-keep text-muted-foreground'>{t('intro')}</p>
            <Section title={t('bundledHeading')}>
                <RowList label={t('bundledHeading')} hasClosingLine={false}>
                    {tables.map((table) => (
                        <TableSnapshotListItem key={table.id} table={table} tableUrl={`${origin}${table.standard_paths.page}`} />
                    ))}
                </RowList>
            </Section>
            <Section title={t('serverHeading')}>
                <RegisteredTableList />
            </Section>
        </>
    )
}
