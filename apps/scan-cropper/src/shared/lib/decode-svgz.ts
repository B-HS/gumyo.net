import { ImageLoadError } from '@shared/lib/errors'

const MAX_SVG_BYTES = 8 * 1024 * 1024

export const decompressSvgz = async (file: Blob): Promise<Blob> => {
    if (typeof DecompressionStream === 'undefined') {
        throw new ImageLoadError('svgz-failed')
    }

    try {
        const stream = file.stream().pipeThrough(new DecompressionStream('gzip'))
        const buffer = await new Response(stream).arrayBuffer()

        if (buffer.byteLength > MAX_SVG_BYTES) {
            throw new ImageLoadError('svgz-failed')
        }

        return new Blob([buffer], { type: 'image/svg+xml' })
    } catch (error) {
        if (error instanceof ImageLoadError) {
            throw error
        }

        throw new ImageLoadError('svgz-failed')
    }
}
