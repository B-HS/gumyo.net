import 'server-only'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { unstable_rethrow } from 'next/navigation'
import type { FC } from 'react'
import { readSession } from '@entities/rbms/auth/session.server'
import { tableSnapshotRecordsQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'
import { TableSnapshotWorkspace, type TableSnapshotWorkspaceProps } from '@widgets/rbms/table/table-snapshot-workspace'
import { type TableViewer, toTableViewer } from '@widgets/rbms/table/table-viewer'

const readTableViewer = async (): Promise<TableViewer> => {
    try {
        const session = await readSession()
        return toTableViewer(session?.user ?? null)
    } catch (error) {
        unstable_rethrow(error)
        return { status: 'pending' }
    }
}

/** Reads the player and the records on the server. When the session cannot be read, the browser tries again. */
export const TableSnapshotSession: FC<Omit<TableSnapshotWorkspaceProps, 'initialViewer'>> = async ({ detail, tableUrl }) => {
    const queryClient = getQueryClient()
    const viewer = await readTableViewer()
    if (viewer.status === 'player')
        await queryClient.prefetchQuery(tableSnapshotRecordsQueryOptions(detail.table.id, viewer.userId, fetchRbmsAsViewer))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <TableSnapshotWorkspace detail={detail} tableUrl={tableUrl} initialViewer={viewer} />
        </HydrationBoundary>
    )
}
