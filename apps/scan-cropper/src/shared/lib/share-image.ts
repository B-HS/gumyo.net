import type { ExportFormat } from '@shared/constants/scanner'

const SHARE_MIME_TYPE: Record<ExportFormat, string> = {
    png: 'image/png',
    jpeg: 'image/jpeg',
}

export const isFileShareSupported = () => {
    if (typeof navigator === 'undefined' || typeof File === 'undefined') {
        return false
    }

    if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
        return false
    }

    try {
        const probe = new File([new Uint8Array([0])], 'scan.png', { type: SHARE_MIME_TYPE.png })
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

    return isIos || window.matchMedia('(pointer: coarse)').matches
}

export const shareImage = async (blob: Blob, fileName: string, format: ExportFormat, title: string) => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
        throw new Error('share-unavailable')
    }

    const file = new File([blob], fileName, { type: SHARE_MIME_TYPE[format] })
    await navigator.share({ files: [file], title })
}
