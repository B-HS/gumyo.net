import { COARSE_POINTER_MEDIA_QUERY } from '@shared/constants/media-query'
import type { ExportFormat } from '@shared/scan-cropper/constants/scanner'
import { EXPORT_MIME_TYPE } from '@shared/scan-cropper/lib/export-image'

export const isFileShareSupported = () => {
    if (typeof navigator === 'undefined' || typeof File === 'undefined') {
        return false
    }

    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
        return false
    }

    try {
        const probe = new File([new Uint8Array([0])], 'scan.png', { type: EXPORT_MIME_TYPE.png })
        return navigator.canShare({ files: [probe] })
    } catch {
        return false
    }
}

export const isMobileShareContext = () => {
    if (typeof window === 'undefined') {
        return false
    }

    const userAgent = navigator.userAgent
    const isIos = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1)

    return isIos || window.matchMedia(COARSE_POINTER_MEDIA_QUERY).matches
}

export const shareImage = async (blob: Blob, fileName: string, format: ExportFormat, title: string) => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
        throw new Error('share-unavailable')
    }

    const file = new File([blob], fileName, { type: EXPORT_MIME_TYPE[format] })
    await navigator.share({ files: [file], title })
}
