'use client'

import { useQuery } from '@tanstack/react-query'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'
import { useTableSnapshotRecords } from '@entities/rbms/table-snapshot/table-snapshot.query'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { type TableViewer, toTableViewer } from '@widgets/rbms/table/table-viewer'

const PENDING_VIEWER: TableViewer = { status: 'pending' }
const UNKNOWN_VIEWER: TableViewer = { status: 'unknown' }

/**
 * Reads the records of whoever is signed in. A session that cannot be read is a failure and does not count as signed out.
 * @param initialViewer - whom the server drew the page for. It counts until the browser has read the session
 */
export const useTableRecords = (tableId: string, initialViewer: TableViewer = PENDING_VIEWER) => {
    const { data: session, errorUpdateCount, refetch: refetchSession } = useQuery(sessionQueryOptions())
    const isHydrated = useIsHydrated()

    const readViewer = () => {
        if (isHydrated && session !== undefined) return toTableViewer(session?.user ?? null)
        if (isHydrated && initialViewer.status === 'pending' && errorUpdateCount > 0) return UNKNOWN_VIEWER
        return initialViewer
    }
    const viewer = readViewer()
    const { data, isPending, isError, refetch } = useTableSnapshotRecords(tableId, viewer.status === 'player' ? viewer.userId : null)

    return {
        viewer,
        records: viewer.status === 'player' ? (data ?? null) : null,
        isRecordPending: viewer.status === 'pending' || (viewer.status === 'player' && isPending),
        hasError: viewer.status === 'unknown' || (viewer.status === 'player' && isError),
        retry: () => (viewer.status === 'unknown' ? refetchSession() : refetch()),
    }
}
