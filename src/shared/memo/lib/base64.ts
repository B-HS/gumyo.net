const CHUNK_BYTES = 0x8000

/** Writes bytes as base64. It goes by pieces, because a call cannot take as many arguments as a long memo has bytes. */
export const toBase64 = (bytes: Uint8Array) => {
    const chunks = Array.from({ length: Math.ceil(bytes.length / CHUNK_BYTES) }, (_, index) =>
        String.fromCharCode(...bytes.subarray(index * CHUNK_BYTES, (index + 1) * CHUNK_BYTES)),
    )
    return btoa(chunks.join(''))
}

/** Writes bytes as the base64 that may stand in an address. */
export const toBase64Url = (bytes: Uint8Array) => toBase64(bytes).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0))
