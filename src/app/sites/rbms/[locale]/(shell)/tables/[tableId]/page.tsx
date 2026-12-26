import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { tableSnapshotQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'
import { tableQueryOptions } from '@entities/rbms/table/table.query-options'
import { PageFrame } from '@features/app-shell/page-frame'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createPageMetadata, NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsCatalog } from '@shared/rbms/api/rbms-server-request'
import { getTablePath } from '@shared/rbms/constants/route'
import { getSiteOrigin } from '@shared/server/site-origin'
import { RegisteredTableDetail } from '@widgets/rbms/table/registered-table-detail'
import { TableSnapshotPage } from '@widgets/rbms/table/table-snapshot-page'

type TablePageProps = Pick<PageProps<'/sites/rbms/[locale]/tables/[tableId]'>, 'params'>

const INSANE_TABLE_ID = 'insane1'
const SNAPSHOT_TABLE_IDS = [INSANE_TABLE_ID, 'stella-sl', 'stella-st', 'blocked']
const GAME_META_NAME = 'bmstable'

const isSnapshotTable = (tableId: string) => SNAPSHOT_TABLE_IDS.includes(tableId)

const readTableId = async (params: TablePageProps['params']) => {
    const { tableId } = await params
    try {
        return decodeURIComponent(tableId)
    } catch {
        return tableId
    }
}

const toNullIfNotFound = (error: unknown) => {
    if (isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND) return null
    throw error
}

const readSnapshot = (tableId: string) => getQueryClient().fetchQuery(tableSnapshotQueryOptions(tableId, fetchRbmsCatalog)).catch(toNullIfNotFound)
const readRegisteredTable = (tableId: string) => getQueryClient().fetchQuery(tableQueryOptions(tableId, fetchRbmsCatalog)).catch(toNullIfNotFound)

const createSnapshotMetadata = async (tableId: string) => {
    const [locale, t, detail] = await Promise.all([getLocale(), getTranslations('pages.route'), readSnapshot(tableId)])
    if (!detail) return { title: t('tableDetail.title'), robots: NO_INDEX_FOLLOW_ROBOTS }

    const { name, standard_paths: paths } = detail.table
    const description = tableId === INSANE_TABLE_ID ? t('insane1.metaDescription') : t('tableSnapshot.metaDescription', { name })

    return {
        ...createPageMetadata('rbms', { locale, path: getTablePath(tableId), title: name, description, robots: NO_INDEX_FOLLOW_ROBOTS }),
        other: { [GAME_META_NAME]: paths.header },
    }
}

export const generateMetadata = async ({ params }: TablePageProps) => {
    const tableId = await readTableId(params)
    if (isSnapshotTable(tableId)) return createSnapshotMetadata(tableId)

    const [locale, t, table] = await Promise.all([getLocale(), getTranslations('pages.route.tableDetail'), readRegisteredTable(tableId)])
    if (!table) return { title: t('title'), robots: NO_INDEX_FOLLOW_ROBOTS }

    return createPageMetadata('rbms', {
        locale,
        path: getTablePath(table.id),
        title: table.name,
        description: t('metaDescription', { name: table.name }),
    })
}

const TablePage: FC<TablePageProps> = async ({ params }) => {
    const tableId = await readTableId(params)

    if (isSnapshotTable(tableId)) {
        const detail = await readSnapshot(tableId)
        if (!detail) notFound()

        return <TableSnapshotPage key={tableId} detail={detail} origin={getSiteOrigin('rbms')} />
    }

    const [t, table] = await Promise.all([getTranslations('browse.table.detail'), readRegisteredTable(tableId)])
    if (!table) notFound()

    return (
        <PageFrame title={table.name} description={t('summary', { folders: table.folders.length, courses: table.courses.length })}>
            <RegisteredTableDetail table={table} />
        </PageFrame>
    )
}

export default TablePage
