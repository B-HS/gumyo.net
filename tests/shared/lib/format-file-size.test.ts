import { describe, expect, test } from 'bun:test'
import { BYTES_PER_GIGABYTE, BYTES_PER_KILOBYTE, BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { formatFileSize } from '@shared/lib/format-file-size'

const BYTES_PER_TERABYTE = BYTES_PER_GIGABYTE * BYTES_PER_KILOBYTE

describe('formatFileSize', () => {
    test.each([
        [0, '0 B'],
        [-100, '0 B'],
        [512, '512 B'],
        [1023, '1023 B'],
        [BYTES_PER_KILOBYTE, '1.0 KB'],
        [1536, '1.5 KB'],
        [1_040_000, '1015.6 KB'],
        [BYTES_PER_MEGABYTE, '1.0 MB'],
        [1.5 * BYTES_PER_MEGABYTE, '1.5 MB'],
        [2_097_151, '2.0 MB'],
        [2_097_152, '2.0 MB'],
        [52_000_000, '49.6 MB'],
        [BYTES_PER_GIGABYTE, '1.0 GB'],
        [5_368_709_120, '5.0 GB'],
        [BYTES_PER_TERABYTE, '1.0 TB'],
        [2048 * BYTES_PER_TERABYTE, '2048.0 TB'],
    ])('%d 바이트는 %s 다', (bytes, label) => {
        expect(formatFileSize(bytes)).toBe(label)
    })

    test('반올림해서 1024 가 되면 다음 단위로 적는다', () => {
        expect(formatFileSize(BYTES_PER_MEGABYTE - 1)).toBe('1.0 MB')
        expect(formatFileSize(BYTES_PER_GIGABYTE - 1)).toBe('1.0 GB')
        expect(formatFileSize(BYTES_PER_TERABYTE - 1)).toBe('1.0 TB')
    })
})
