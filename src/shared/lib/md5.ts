const BLOCK_BYTES = 64
const LENGTH_BYTES = 8
const HEX_RADIX = 16
const SHIFTS = [
    [7, 12, 17, 22],
    [5, 9, 14, 20],
    [4, 11, 16, 23],
    [6, 10, 15, 21],
] as const
const START = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476] as const
const CONSTANTS = Int32Array.from({ length: BLOCK_BYTES }, (_, step) => Math.floor(Math.abs(Math.sin(step + 1)) * 2 ** 32))

const rotate = (value: number, count: number) => (value << count) | (value >>> (32 - count))

const mix = (step: number, b: number, c: number, d: number) => {
    if (step < 16) return { value: (b & c) | (~b & d), word: step }
    if (step < 32) return { value: (d & b) | (~d & c), word: (5 * step + 1) % 16 }
    if (step < 48) return { value: b ^ c ^ d, word: (3 * step + 5) % 16 }
    return { value: c ^ (b | ~d), word: (7 * step) % 16 }
}

/** Only for archives that name their files after it. It protects nothing. */
export const md5 = (bytes: Uint8Array) => {
    const padded = new Uint8Array(Math.ceil((bytes.length + 1 + LENGTH_BYTES) / BLOCK_BYTES) * BLOCK_BYTES)
    padded.set(bytes)
    padded[bytes.length] = 0x80
    const view = new DataView(padded.buffer)
    view.setBigUint64(padded.length - LENGTH_BYTES, BigInt(bytes.length) * 8n, true)

    const state = Int32Array.from(START)
    for (let block = 0; block < padded.length; block += BLOCK_BYTES) {
        let [a = 0, b = 0, c = 0, d = 0] = state
        for (let step = 0; step < BLOCK_BYTES; step += 1) {
            const { value, word } = mix(step, b, c, d)
            const sum = (a + value + (CONSTANTS[step] ?? 0) + view.getInt32(block + word * 4, true)) | 0
            const next = (b + rotate(sum, SHIFTS[step >> 4]?.[step % 4] ?? 0)) | 0
            ;[a, b, c, d] = [d, next, b, c]
        }
        ;[a, b, c, d].forEach((value, index) => (state[index] = ((state[index] ?? 0) + value) | 0))
    }
    return Array.from(new Uint8Array(state.buffer), (byte) => byte.toString(HEX_RADIX).padStart(2, '0')).join('')
}
