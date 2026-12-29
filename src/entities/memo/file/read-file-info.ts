import type { MemoFileInfo, MemoFileKind } from '@entities/memo/file/file.schema'

const NAME_MAX_LENGTH = 255
const EXTENSION_PATTERN = /\.[^.]{1,16}$/
const PDF_TYPE = 'application/pdf'
const MEDIA_TIMEOUT_MS = 3000
const MS_PER_SECOND = 1000
const NO_MEASURES = { width: null, height: null, durationMs: null }

const readKind = (mimeType: string): MemoFileKind => {
    const [group] = mimeType.split('/')
    if (group === 'image' || group === 'video' || group === 'audio') return group
    return mimeType === PDF_TYPE ? 'pdf' : 'file'
}

const shortenName = (name: string) => {
    if (name.length <= NAME_MAX_LENGTH) return name
    const extension = EXTENSION_PATTERN.exec(name)?.[0] ?? ''
    return `${name.slice(0, NAME_MAX_LENGTH - extension.length)}${extension}`
}

const measureImage = async (blob: Blob) => {
    try {
        const bitmap = await createImageBitmap(blob)
        const { width, height } = bitmap
        bitmap.close()
        return { ...NO_MEASURES, width, height }
    } catch {
        return NO_MEASURES
    }
}

const toCount = (value: number) => (Number.isFinite(value) && value > 0 ? Math.round(value) : null)

const measureMedia = (blob: Blob, kind: 'video' | 'audio') =>
    new Promise<typeof NO_MEASURES | Pick<MemoFileInfo, 'width' | 'height' | 'durationMs'>>((resolve) => {
        const url = URL.createObjectURL(blob)
        const media = document.createElement(kind)
        const finish = (measures: Pick<MemoFileInfo, 'width' | 'height' | 'durationMs'>) => {
            clearTimeout(timer)
            URL.revokeObjectURL(url)
            resolve(measures)
        }
        const timer = setTimeout(() => finish(NO_MEASURES), MEDIA_TIMEOUT_MS)
        media.preload = 'metadata'
        media.onerror = () => finish(NO_MEASURES)
        media.onloadedmetadata = () =>
            finish({
                width: media instanceof HTMLVideoElement ? toCount(media.videoWidth) : null,
                height: media instanceof HTMLVideoElement ? toCount(media.videoHeight) : null,
                durationMs: toCount(media.duration * MS_PER_SECOND),
            })
        media.src = url
    })

const measure = (blob: Blob, kind: MemoFileKind) => {
    if (blob.type.startsWith('image/')) return measureImage(blob)
    /** Workers cannot open sounds and videos. */
    const canMeasure = (kind === 'video' || kind === 'audio') && typeof document !== 'undefined'
    return canMeasure ? measureMedia(blob, kind) : NO_MEASURES
}

/** What a file is, as far as this browser can tell. A picture that it cannot open has no size. */
export const readFileInfo = async (file: File, kind: MemoFileKind = readKind(file.type)): Promise<MemoFileInfo> => ({
    kind,
    name: shortenName(file.name),
    mimeType: file.type || null,
    sizeBytes: file.size,
    ...(await measure(file, kind)),
})
