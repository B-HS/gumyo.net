'use client'

import { z } from 'zod'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const STORAGE_KEY = 'memo-open-folders'
const folderIdsSchema = z.array(z.string())

const write = (folderIds: readonly string[]) => void writeStoredValue(STORAGE_KEY, JSON.stringify(folderIds))

/** The folders whose content the tree shows. This browser remembers them. */
export const useOpenFolders = () => {
    const openIds = parseStoredJson(useStoredValue(STORAGE_KEY), folderIdsSchema) ?? []

    const isOpen = (folderId: string) => openIds.includes(folderId)
    const open = (folderId: string) => write([...openIds.filter((id) => id !== folderId), folderId])
    const toggle = (folderId: string) => (isOpen(folderId) ? write(openIds.filter((id) => id !== folderId)) : open(folderId))

    return { isOpen, open, toggle }
}
