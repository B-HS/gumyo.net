import type { CollectedItem } from '@scripts/trender/provider.type'

const MAX_CONTENT_BYTES = 1024 * 1024
const MAX_BATCH_ITEMS = 50
const MAX_BATCH_BYTES = 4 * 1024 * 1024
const SEPARATOR_BYTES = 1

/** Gives an item the shape that the hub takes. A body over 1 MiB is left out, and half emoji are replaced so that the JSON stays readable. */
export const toIngestItem = ({ url, titleOriginal, lang, publishedAt, content }: CollectedItem) => {
    const contentOriginal = content?.toWellFormed() ?? null
    return {
        url: url.toWellFormed(),
        titleOriginal: titleOriginal.toWellFormed(),
        lang,
        publishedAt,
        contentOriginal: contentOriginal !== null && Buffer.byteLength(contentOriginal) > MAX_CONTENT_BYTES ? null : contentOriginal,
    }
}

export type IngestItem = ReturnType<typeof toIngestItem>

/** Splits items into requests of at most 50 items and 4 MiB of JSON. No items give one empty request, which tells the hub that the source still answers. */
export const createBatches = (items: readonly IngestItem[]) => {
    const batches: IngestItem[][] = [[]]
    let size = 0

    for (const item of items) {
        const itemSize = Buffer.byteLength(JSON.stringify(item)) + SEPARATOR_BYTES
        const batch = batches.at(-1)
        if (batch && (batch.length === 0 || (batch.length < MAX_BATCH_ITEMS && size + itemSize <= MAX_BATCH_BYTES))) {
            batch.push(item)
            size += itemSize
        } else {
            batches.push([item])
            size = itemSize
        }
    }

    return batches
}
