import { ImageLoadError } from '@shared/scan-cropper/lib/errors'

const HEIC_CONVERSION_QUALITY = 0.95

export const convertHeicToJpeg = async (file: File) => {
    try {
        const { default: heic2any } = await import('heic2any')
        const converted = await heic2any({
            blob: file,
            toType: 'image/jpeg',
            quality: HEIC_CONVERSION_QUALITY,
        })
        const blob = Array.isArray(converted) ? converted[0] : converted

        if (!blob) {
            throw new ImageLoadError('heic-failed')
        }

        return blob
    } catch {
        throw new ImageLoadError('heic-failed')
    }
}
