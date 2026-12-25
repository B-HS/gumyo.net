'use client'

import { useSearchParams } from 'next/navigation'
import { FOLDER_PARAM } from '@shared/storage/constants/site'
import { createFolderHref, parseFolderParam } from '@widgets/storage/workspace-data/folder-href'

type OpenFolderOptions = { isReplaced?: boolean }

const openFolder = (folderId: string | null, { isReplaced = false }: OpenFolderOptions = {}) => {
    const openFolderId = parseFolderParam(new URLSearchParams(window.location.search).get(FOLDER_PARAM))
    if (folderId === openFolderId) return

    window.history[isReplaced ? 'replaceState' : 'pushState'](null, '', createFolderHref(folderId))
}

/** Keeps the open folder in the address. Opening a folder changes only the address and asks the server for nothing. */
export const useFolderNavigation = () => ({ folderId: parseFolderParam(useSearchParams().get(FOLDER_PARAM)), openFolder })
