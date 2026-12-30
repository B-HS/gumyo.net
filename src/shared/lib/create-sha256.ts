import { toHex } from '@shared/lib/to-hex'

/** The SHA-256 of some bytes in hexadecimal digits, as the hub writes it. */
export const createSha256 = async (content: BufferSource) => toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', content)))
