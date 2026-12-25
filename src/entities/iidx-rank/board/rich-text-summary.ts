import { getRichTextImageSources, getRichTextPlainText, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'

/**
 * Summarizes a validated rich text document for metadata and structured data.
 * @param document - document returned by `parseRichTextDocument`, or null when validation failed
 */
export const getRichTextSummary = (document: RichTextDocument | null) => ({
    text: document ? getRichTextPlainText(document) : '',
    imageSource: getRichTextImageSources(document).at(0) ?? null,
})
