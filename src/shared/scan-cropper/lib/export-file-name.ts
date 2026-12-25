import type { ExportFormat } from '@shared/scan-cropper/constants/scanner'

const DEFAULT_BASE_NAME = 'scan'
const MAX_SOURCE_NAME_LENGTH = 72
const MAX_BASE_NAME_LENGTH = 80

const FILE_EXTENSION: Record<ExportFormat, string> = {
    png: 'png',
    jpeg: 'jpg',
}

export const buildDefaultExportBase = (fileName: string) => {
    const base = fileName
        .replace(/\.[^./\\]+$/, '')
        .trim()
        .slice(0, MAX_SOURCE_NAME_LENGTH)

    return `${base || DEFAULT_BASE_NAME}-scan`
}

export const buildExportFileName = (baseName: string, format: ExportFormat) => {
    const sanitized = baseName
        .replace(/[\\/:*?"<>|]/g, '-')
        .trim()
        .slice(0, MAX_BASE_NAME_LENGTH)

    return `${sanitized || DEFAULT_BASE_NAME}.${FILE_EXTENSION[format]}`
}
