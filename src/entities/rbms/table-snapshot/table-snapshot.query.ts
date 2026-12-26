'use client'

import { useQuery } from '@tanstack/react-query'
import { tableSnapshotRecordsQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'

/** Reads the records of the signed-in player for one table. Nothing is requested while `userId` is `null`. */
export const useTableSnapshotRecords = (tableId: string, userId: string | null) =>
    useQuery({ ...tableSnapshotRecordsQueryOptions(tableId, userId ?? ''), enabled: userId !== null })
