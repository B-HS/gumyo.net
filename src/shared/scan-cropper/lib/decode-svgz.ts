import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'

const MAX_SVG_BYTES = 8 * BYTES_PER_MEGABYTE

const readLimited = async (stream: ReadableStream<Uint8Array<ArrayBuffer>>) => {
    const reader = stream.getReader()
    const chunks: Uint8Array<ArrayBuffer>[] = []
    let byteLength = 0

    while (true) {
        const { done, value } = await reader.read()

        if (done) {
            return chunks
        }

        byteLength += value.byteLength

        if (byteLength > MAX_SVG_BYTES) {
            await reader.cancel()
            throw new ImageLoadError('decode-too-large')
        }

        chunks.push(value)
    }
}

export const decompressSvgz = async (file: Blob) => {
    if (typeof DecompressionStream === 'undefined') {
        throw new ImageLoadError('svgz-failed')
    }

    try {
        const chunks = await readLimited(file.stream().pipeThrough(new DecompressionStream('gzip')))

        return new Blob(chunks, { type: 'image/svg+xml' })
    } catch (error) {
        if (error instanceof ImageLoadError) {
            throw error
        }

        throw new ImageLoadError('svgz-failed')
    }
}
