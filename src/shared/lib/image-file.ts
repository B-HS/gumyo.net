export const IMAGE_EXTENSION_BY_MIME = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
} as const

export type ImageMime = keyof typeof IMAGE_EXTENSION_BY_MIME

export type ImageExtension = (typeof IMAGE_EXTENSION_BY_MIME)[ImageMime]

export const IMAGE_MIME_BY_EXTENSION = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
} as const satisfies Record<ImageExtension, ImageMime>

/** `maxPixels` is checked only on the server, because the browser does not know the pixels before it opens the file. */
export type ImageFileRule = { maxBytes: number; mimeTypes: readonly ImageMime[]; maxPixels?: number }

type ImageSignature = { mime: ImageMime; parts: readonly { offset: number; bytes: readonly number[] }[] }

const toBytes = (text: string) => Array.from(text, (character) => character.charCodeAt(0))

const IMAGE_SIGNATURES: readonly ImageSignature[] = [
    { mime: 'image/jpeg', parts: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }] },
    { mime: 'image/png', parts: [{ offset: 0, bytes: [0x89, ...toBytes('PNG\r\n\x1a\n')] }] },
    { mime: 'image/gif', parts: [{ offset: 0, bytes: toBytes('GIF87a') }] },
    { mime: 'image/gif', parts: [{ offset: 0, bytes: toBytes('GIF89a') }] },
    {
        mime: 'image/webp',
        parts: [
            { offset: 0, bytes: toBytes('RIFF') },
            { offset: 8, bytes: toBytes('WEBP') },
        ],
    },
    { mime: 'image/avif', parts: [{ offset: 4, bytes: toBytes('ftypavif') }] },
]

/** Reads the image format from the leading bytes. The declared type of an upload is not trusted. */
export const detectImageMime = (bytes: Uint8Array) =>
    IMAGE_SIGNATURES.find(({ parts }) => parts.every((part) => part.bytes.every((byte, index) => bytes[part.offset + index] === byte)))?.mime ?? null

/** Checks a chosen file before the upload. It only guides the visitor, so the server must check the size and the bytes again. */
export const getImageFileIssue = ({ size, type }: Pick<File, 'size' | 'type'>, { maxBytes, mimeTypes }: ImageFileRule) => {
    if (size <= 0) return 'empty'
    if (!mimeTypes.some((mime) => mime === type)) return 'unsupportedType'
    return size > maxBytes ? 'tooLarge' : null
}
