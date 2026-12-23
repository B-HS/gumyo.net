import { useStorageStore } from '@shared/store/storage-store'

export const canOpenDeferredDetail = (selectionAtClick: Set<string> | null) => {
    const { selectedIds, deleteTarget, renameTarget, previewAsset } = useStorageStore.getState()
    return selectedIds === selectionAtClick && deleteTarget === null && renameTarget === null && previewAsset === null
}
