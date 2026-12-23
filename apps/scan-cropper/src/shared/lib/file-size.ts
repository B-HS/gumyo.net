const BYTES_IN_KB = 1024
const BYTES_IN_MB = BYTES_IN_KB * 1024

export const formatFileSize = (bytes: number, locale: string) => {
    const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })

    if (bytes < BYTES_IN_KB) {
        return `${bytes} B`
    }

    if (bytes < BYTES_IN_MB) {
        return `${formatter.format(bytes / BYTES_IN_KB)} KB`
    }

    return `${formatter.format(bytes / BYTES_IN_MB)} MB`
}
