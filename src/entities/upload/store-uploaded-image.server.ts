import 'server-only'
import sharp from 'sharp'
import { detectImageMime, type ImageFileRule, type ImageMime } from '@shared/lib/image-file'
import type { ObjectStorage } from '@shared/server/object-storage'

type StoredObject = { key: string; mime: ImageMime; size: number }

type StoreUploadedImageInput<Row> = {
    file: File
    rule: ImageFileRule
    storage: ObjectStorage
    cacheControl?: string
    shouldMatchDeclaredType?: boolean
    createKey: (mime: ImageMime) => string
    isRateLimited: () => Promise<boolean>
    insertRecord: (object: StoredObject) => Promise<Row>
}

export type UploadFailureReason =
    'EMPTY' | 'TOO_LARGE' | 'TOO_MANY_PIXELS' | 'UNSUPPORTED_TYPE' | 'CONTENT_MISMATCH' | 'RATE_LIMITED' | 'STORAGE_UNAVAILABLE'

const failure = (reason: UploadFailureReason) => ({ ok: false as const, reason })

const isAllowedMime = ({ mimeTypes }: ImageFileRule, type: string) => mimeTypes.some((mime) => mime === type)

const findPixelIssue = async (body: ArrayBuffer, maxPixels: number) => {
    try {
        const { width, height, pages = 1 } = await sharp(body, { limitInputPixels: false }).metadata()
        return width * height * pages > maxPixels ? 'TOO_MANY_PIXELS' : null
    } catch {
        return 'CONTENT_MISMATCH'
    }
}

const deleteUnrecordedObject = async (storage: ObjectStorage, key: string) => {
    try {
        await storage.delete(key)
    } catch (error) {
        console.error(`[upload] 기록하지 못한 파일을 지우지 못했다: ${key}`, error)
    }
}

/**
 * Checks an uploaded image, stores it and records it. The stored type is read from the bytes, not from the browser.
 * When the record fails, the stored object is deleted and the original error is thrown.
 * @param input - set `shouldMatchDeclaredType` to refuse a file whose bytes differ from the type that the browser declared
 */
export const storeUploadedImage = async <Row>({
    file,
    rule,
    storage,
    cacheControl,
    shouldMatchDeclaredType = false,
    createKey,
    isRateLimited,
    insertRecord,
}: StoreUploadedImageInput<Row>) => {
    if (file.size === 0) return failure('EMPTY')
    if (file.size > rule.maxBytes) return failure('TOO_LARGE')
    if (shouldMatchDeclaredType && !isAllowedMime(rule, file.type)) return failure('UNSUPPORTED_TYPE')

    const body = await file.arrayBuffer()
    const mime = detectImageMime(new Uint8Array(body))
    if (shouldMatchDeclaredType && mime !== file.type) return failure('CONTENT_MISMATCH')
    if (mime === null || !isAllowedMime(rule, mime)) return failure('UNSUPPORTED_TYPE')

    const pixelIssue = rule.maxPixels === undefined ? null : await findPixelIssue(body, rule.maxPixels)
    if (pixelIssue !== null) return failure(pixelIssue)
    if (await isRateLimited()) return failure('RATE_LIMITED')

    const key = createKey(mime)
    try {
        await storage.put(key, body, { contentType: mime, cacheControl })
    } catch {
        return failure('STORAGE_UNAVAILABLE')
    }

    try {
        return { ok: true as const, row: await insertRecord({ key, mime, size: file.size }) }
    } catch (error) {
        await deleteUnrecordedObject(storage, key)
        throw error
    }
}
