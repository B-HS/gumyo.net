'use client'

import { create } from 'zustand'
import type { DriveAsset, DriveItem, DriveKind, DriveSortField, DriveSortOrder } from '@entities/drive/drive.type'
import { getItemId } from '@entities/drive/drive.util'

export type ViewMode = 'grid' | 'list'

export type SelectMode = 'single' | 'toggle' | 'range'

export type UploadItem = { id: string; fileName: string; progress: number; status: 'pending' | 'uploading' | 'done' | 'error' }

export type DeleteProgress = { id: string; current: number; total: number; failed: number }

/** Where a menu or a dialog was opened, so the focus can go back there. */
export type DrivePlace = 'content' | 'tree'

export type StorageDialog = { place?: DrivePlace } & (
    | { kind: 'create-folder'; parentId: string | null }
    | { kind: 'rename'; item: DriveItem }
    | { kind: 'move'; items: readonly DriveItem[] }
    | { kind: 'delete'; items: readonly DriveItem[] }
    | { kind: 'preview'; asset: DriveAsset }
    | { kind: 'memo'; asset: DriveAsset }
)

type FolderView = { page: number; selectedItems: readonly DriveItem[]; detailItem: DriveItem | null }

type StorageState = {
    viewMode: ViewMode
    sortField: DriveSortField
    sortOrder: DriveSortOrder
    kindFilter: DriveKind | null
    folderView: { folderId: string | null } & FolderView
    expandedFolderIds: readonly string[]
    isTreeSheetOpen: boolean
    dialog: StorageDialog | null
    uploads: readonly UploadItem[]
    deleteProgress: DeleteProgress | null
}

type StorageActions = {
    setViewMode: (viewMode: ViewMode) => void
    setSort: (sortField: DriveSortField, sortOrder: DriveSortOrder) => void
    setKindFilter: (kindFilter: DriveKind | null) => void
    updateFolderView: (folderId: string | null, patch: Partial<FolderView>) => void
    replaceItem: (item: DriveItem) => void
    /** Drops the items from the selection, the detail and the open folders, with everything directly in `deletedFolderIds`. */
    forgetItems: (ids: readonly string[], deletedFolderIds?: readonly string[]) => void
    setFolderExpanded: (folderId: string, isExpanded: boolean) => void
    setTreeSheetOpen: (isOpen: boolean) => void
    openDialog: (dialog: StorageDialog) => void
    closeDialog: () => void
    addUploads: (items: readonly UploadItem[]) => void
    updateUpload: (id: string, patch: Partial<Omit<UploadItem, 'id'>>) => void
    removeUpload: (id: string) => void
    clearDoneUploads: () => void
    setDeleteProgress: (deleteProgress: DeleteProgress | null) => void
    reset: () => void
}

const FIRST_PAGE = 1

const EMPTY_FOLDER_VIEW: FolderView = { page: FIRST_PAGE, selectedItems: [], detailItem: null }

const FIRST_PAGE_VIEW = { page: EMPTY_FOLDER_VIEW.page, selectedItems: EMPTY_FOLDER_VIEW.selectedItems }

const INITIAL_STATE: StorageState = {
    viewMode: 'grid',
    sortField: 'created',
    sortOrder: 'desc',
    kindFilter: null,
    folderView: { folderId: null, ...EMPTY_FOLDER_VIEW },
    expandedFolderIds: [],
    isTreeSheetOpen: false,
    dialog: null,
    uploads: [],
    deleteProgress: null,
}

const isSameItem = (left: DriveItem, right: DriveItem) => left.kind === right.kind && left.data.id === right.data.id

/**
 * Reads the page, the selection and the detail of one folder. A folder that is not the stored one gets the same empty view every time,
 * because zustand renders again whenever a selector returns a new object.
 */
export const selectFolderView =
    (folderId: string | null) =>
    ({ folderView }: Pick<StorageState, 'folderView'>): FolderView =>
        folderView.folderId === folderId ? folderView : EMPTY_FOLDER_VIEW

export const useStorageStore = create<StorageState & StorageActions>((set) => ({
    ...INITIAL_STATE,
    setViewMode: (viewMode) => set({ viewMode }),
    setSort: (sortField, sortOrder) => set(({ folderView }) => ({ sortField, sortOrder, folderView: { ...folderView, ...FIRST_PAGE_VIEW } })),
    setKindFilter: (kindFilter) => set(({ folderView }) => ({ kindFilter, folderView: { ...folderView, ...FIRST_PAGE_VIEW } })),
    updateFolderView: (folderId, patch) =>
        set((state) => {
            const view = selectFolderView(folderId)(state)
            const isPageChanged = patch.page !== undefined && patch.page !== view.page
            const selectedItems = isPageChanged ? EMPTY_FOLDER_VIEW.selectedItems : view.selectedItems

            return { folderView: { ...view, selectedItems, ...patch, folderId } }
        }),
    replaceItem: (item) =>
        set(({ folderView }) => {
            const { selectedItems, detailItem } = folderView
            const isSelected = selectedItems.some((selected) => isSameItem(selected, item))

            return {
                folderView: {
                    ...folderView,
                    selectedItems: isSelected ? selectedItems.map((selected) => (isSameItem(selected, item) ? item : selected)) : selectedItems,
                    detailItem: detailItem !== null && isSameItem(detailItem, item) ? item : detailItem,
                },
            }
        }),
    forgetItems: (ids, deletedFolderIds = []) =>
        set(({ folderView, expandedFolderIds }) => {
            const { selectedItems, detailItem } = folderView
            const isForgotten = (item: DriveItem) => {
                const parentId = item.kind === 'folder' ? item.data.parentId : item.data.folderId
                return ids.includes(getItemId(item)) || (parentId !== null && deletedFolderIds.includes(parentId))
            }

            return {
                folderView: {
                    ...folderView,
                    selectedItems: selectedItems.some(isForgotten) ? selectedItems.filter((item) => !isForgotten(item)) : selectedItems,
                    detailItem: detailItem !== null && isForgotten(detailItem) ? null : detailItem,
                },
                expandedFolderIds: expandedFolderIds.filter((id) => !ids.includes(id)),
            }
        }),
    setFolderExpanded: (folderId, isExpanded) =>
        set(({ expandedFolderIds }) => {
            const otherIds = expandedFolderIds.filter((id) => id !== folderId)
            return { expandedFolderIds: isExpanded ? [...otherIds, folderId] : otherIds }
        }),
    setTreeSheetOpen: (isTreeSheetOpen) => set({ isTreeSheetOpen }),
    openDialog: (dialog) => set({ dialog }),
    closeDialog: () => set({ dialog: null }),
    addUploads: (items) => set(({ uploads }) => ({ uploads: [...uploads, ...items] })),
    updateUpload: (id, patch) => set(({ uploads }) => ({ uploads: uploads.map((upload) => (upload.id === id ? { ...upload, ...patch } : upload)) })),
    removeUpload: (id) => set(({ uploads }) => ({ uploads: uploads.filter((upload) => upload.id !== id) })),
    clearDoneUploads: () => set(({ uploads }) => ({ uploads: uploads.filter(({ status }) => status !== 'done') })),
    setDeleteProgress: (deleteProgress) => set({ deleteProgress }),
    reset: () => set(INITIAL_STATE),
}))
