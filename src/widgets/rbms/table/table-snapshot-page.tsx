import { useTranslations } from 'next-intl'
import { type FC, Suspense } from 'react'
import type { TableSnapshot } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { TableLevelSkeleton } from '@features/rbms/table/table-level-skeleton'
import { TableSourceAttribution } from '@features/rbms/table/table-source-attribution'
import { TableSnapshotSession } from '@widgets/rbms/table/table-snapshot-session'
import { TableUrlBarButton } from '@widgets/rbms/table/table-url-bar-button'

export type TableSnapshotPageProps = {
    detail: TableSnapshot
    /** Origin of the address that the game registers. It has no locale. */
    origin: string
}

/** Shows the table at once. What needs the player follows, so that a slow session holds back neither the page nor its status. */
export const TableSnapshotPage: FC<TableSnapshotPageProps> = ({ detail, origin }) => {
    const t = useTranslations('browse.table')

    const { table, levels } = detail
    const tableUrl = `${origin}${table.standard_paths.page}`
    const firstLevel = levels[0]?.level
    const lastLevel = levels.at(-1)?.level
    const levelRange = firstLevel === undefined || lastLevel === undefined ? '' : `${table.symbol}${firstLevel} ~ ${table.symbol}${lastLevel}`

    return (
        <PageFrame
            title={table.name}
            description={t('snapshotDescription', { levels: levelRange, count: table.entry_count, updated: table.last_update })}
            end={<TableUrlBarButton tableUrl={tableUrl} />}
            contentClassName='scroll-pt-(--rbms-level-header-height)'>
            {table.source ? <TableSourceAttribution source={table.source} /> : null}
            <Suspense
                fallback={
                    <TableLevelSkeleton levels={levels.map(({ level, entries }) => ({ label: `${table.symbol}${level}`, count: entries.length }))} />
                }>
                <TableSnapshotSession detail={detail} tableUrl={tableUrl} />
            </Suspense>
        </PageFrame>
    )
}
