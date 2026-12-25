const encoder = new TextEncoder()

export const bytesOf = (...parts: Array<string | Uint8Array | number[]>) =>
    Uint8Array.from(parts.flatMap((part) => (typeof part === 'string' ? [...encoder.encode(part)] : [...part])))
