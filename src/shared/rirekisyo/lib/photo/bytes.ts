export const concatBytes = (parts: readonly Uint8Array[]) => {
    const joined = new Uint8Array(parts.reduce((length, part) => length + part.length, 0))
    parts.reduce((offset, part) => {
        joined.set(part, offset)
        return offset + part.length
    }, 0)
    return joined
}

export const readText = (bytes: Uint8Array, offset: number, length: number) => String.fromCharCode(...bytes.subarray(offset, offset + length))

export const createView = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
