'use client'

import { useQuery } from '@tanstack/react-query'
import { tableSnapshotQueryOptions } from '@entities/rbms/table-snapshot/table-snapshot.query-options'
import { FOLDER_TABLE_ID, FOLDER_TABLE_STALE_TIME_MS } from '@widgets/rbms/folder/folder-table.constant'

/** Reads the table that a folder takes charts from. It is large, so nothing is requested before `isNeeded`. A table that was read once stays. */
export const useFolderTable = (isNeeded: boolean) =>
    useQuery({ ...tableSnapshotQueryOptions(FOLDER_TABLE_ID), enabled: isNeeded, staleTime: FOLDER_TABLE_STALE_TIME_MS })
