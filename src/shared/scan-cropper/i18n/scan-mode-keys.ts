import type { ScanMode } from '@shared/scan-cropper/constants/scanner'
import type { ScanCropperMessageKey } from '@shared/scan-cropper/i18n/message-key'

export const SCAN_MODE_KEY: Record<ScanMode, ScanCropperMessageKey> = {
    color: 'mode.color',
    grayscale: 'mode.grayscale',
    bw: 'mode.bw',
}
