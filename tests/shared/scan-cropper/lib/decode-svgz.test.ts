import { describe, expect, test } from 'bun:test'
import { gzipSync } from 'node:zlib'
import { BYTES_PER_KILOBYTE, BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { decompressSvgz } from '@shared/scan-cropper/lib/decode-svgz'
import { bytesOf } from '@tests/support/scan-cropper/bytes-of'

describe('decompressSvgz', () => {
    test('gzip 을 풀어 SVG Blob 을 만든다', async () => {
        const svg = await decompressSvgz(new Blob([gzipSync('<svg/>')]))

        expect(svg.type).toBe('image/svg+xml')
        expect(await svg.text()).toBe('<svg/>')
    })

    test('풀린 크기가 8MB 를 넘으면 끝까지 읽지 않고 그만둔다', async () => {
        const compressed = gzipSync(new Uint8Array(200 * BYTES_PER_MEGABYTE))
        const file = new Blob([compressed])
        let readBytes = 0
        let isCancelled = false

        file.stream = () =>
            new ReadableStream({
                pull: (controller) => {
                    const chunk = Uint8Array.from(compressed.subarray(readBytes, readBytes + BYTES_PER_KILOBYTE))
                    readBytes += chunk.length
                    controller.enqueue(chunk)
                    if (readBytes >= compressed.length) controller.close()
                },
                cancel: () => {
                    isCancelled = true
                },
            })

        await expect(decompressSvgz(file)).rejects.toMatchObject({ code: 'decode-too-large' })
        expect(isCancelled).toBe(true)
        expect(readBytes).toBeLessThan(compressed.length / 10)
    })

    test('gzip 이 아니면 svgz 오류로 처리한다', async () => {
        await expect(decompressSvgz(new Blob([bytesOf('<svg/>')]))).rejects.toMatchObject({ code: 'svgz-failed' })
    })
})
