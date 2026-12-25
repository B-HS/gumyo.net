import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'

export const MAX_IMAGE_EDGE = 3000
export const MAX_OUTPUT_PIXELS = 12_000_000
export const MAX_DECODED_PIXELS = 40_000_000
export const MAX_UPLOAD_MB = 40
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * BYTES_PER_MEGABYTE
export const MIN_OUTPUT_SIDE = 2
export const INITIAL_INSET_RATIO = 0.06
export const JPEG_QUALITY = 0.92

export const SCAN_MODES = ['color', 'grayscale', 'bw'] as const
export type ScanMode = (typeof SCAN_MODES)[number]

export const EXPORT_FORMATS = ['png', 'jpeg'] as const
export type ExportFormat = (typeof EXPORT_FORMATS)[number]

export const EXPORT_FORMAT_LABEL: Record<ExportFormat, string> = {
    png: 'PNG',
    jpeg: 'JPG',
}

export const EXPORT_FORMAT_OPTIONS = EXPORT_FORMATS.map((value) => ({ value, label: EXPORT_FORMAT_LABEL[value] }))
