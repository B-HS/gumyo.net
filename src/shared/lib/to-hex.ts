const HEX_RADIX = 16
const BYTE_DIGITS = 2

/** Writes each byte as two hexadecimal digits. */
export const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(HEX_RADIX).padStart(BYTE_DIGITS, '0')).join('')
