const POLYNOMIAL = 0xedb88320
const BYTE_VALUES = 256
const BITS = 8
const ALL_BITS = 0xffffffff

const TABLE = Uint32Array.from({ length: BYTE_VALUES }, (_, byte) =>
    Array.from({ length: BITS }).reduce<number>((value) => (value & 1 ? POLYNOMIAL ^ (value >>> 1) : value >>> 1), byte),
)

/** The checksum of a ZIP archive. Give the one of the bytes before to go on with it. */
export const crc32 = (bytes: Uint8Array, before = 0) =>
    (bytes.reduce((value, byte) => (TABLE[(value ^ byte) & (BYTE_VALUES - 1)] ?? 0) ^ (value >>> BITS), before ^ ALL_BITS) ^ ALL_BITS) >>> 0
