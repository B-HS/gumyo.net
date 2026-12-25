const SVG_START_PATTERN = /^\s*(?:<\?[\s\S]*?\?>\s*|<!--[\s\S]*?-->\s*|<!DOCTYPE[^[>]*(?:\[[\s\S]*?\]\s*)?>\s*)*<(?:[\w-]+:)?svg[\s/>]/i
const METADATA_PATTERN = /<((?:[\w-]+:)?metadata)(?:\s[^>]*?)?(?:\/>|>[\s\S]*?<\/\1\s*>)/gi
const METADATA_START_PATTERN = /<(?:[\w-]+:)?metadata[\s/>]/i

/**
 * Drops the `metadata` elements of an SVG. Returns `null` when the text is not an SVG or when such an element cannot be taken out.
 */
export const removeSvgMetadata = (bytes: Uint8Array<ArrayBuffer>) => {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    if (!SVG_START_PATTERN.test(text)) return null

    const cleaned = text.replace(METADATA_PATTERN, '')
    return METADATA_START_PATTERN.test(cleaned) ? null : new TextEncoder().encode(cleaned)
}
