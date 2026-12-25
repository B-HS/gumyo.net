import type { StorageDialog } from '@features/storage/store/storage-store'

export type ItemDialogProps<Kind extends StorageDialog['kind']> = {
    userId: string
    open: boolean
    dialog: Extract<StorageDialog, { kind: Kind }>
    onOpenChange: (open: boolean) => void
}
