import type { DriveItem } from '@entities/drive/drive.type'
import { formatFileSize } from '@shared/lib/format-file-size'

type FileStatusMessageKey = 'uploadingStatus' | 'uploadFailedStatus'

/**
 * Returns what stands in the size place of a file: its size, or how the upload goes. A folder has none.
 * @param getMessage - returns the sentence of the site for a message key
 */
export const getFileStatus = (item: DriveItem, getMessage: (key: FileStatusMessageKey) => string) => {
    if (item.kind === 'folder') return null

    const { uploadStatus, sizeBytes } = item.data
    if (uploadStatus === 'preparing' || uploadStatus === 'uploading') return { text: getMessage('uploadingStatus'), isUploading: true }
    if (uploadStatus === 'failed') return { text: getMessage('uploadFailedStatus'), isUploading: false, className: 'text-destructive' }
    return { text: formatFileSize(sizeBytes), isUploading: false, className: 'font-mono tabular-nums' }
}
