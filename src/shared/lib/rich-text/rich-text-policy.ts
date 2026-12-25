import { type Extensions, getSchema } from '@tiptap/core'
import type { Schema } from '@tiptap/pm/model'
import { z } from 'zod'
import { RICH_TEXT_HEADING_LEVELS, type RichTextHeadingLevel } from '@shared/lib/rich-text/rich-text.constant'

export type RichTextPolicy = {
    extensions: Extensions
    schema: Schema
    headingTags: Record<RichTextHeadingLevel, 'h2' | 'h3' | 'h4'>
    resolveImageSource: (src: string) => string | null
    maxBytes: number
    maxImages?: number
}

const headingLevelSchema = z.literal(RICH_TEXT_HEADING_LEVELS).catch(RICH_TEXT_HEADING_LEVELS[0])

/**
 * Creates the rich text rules of one site. Call it once per site, because the ProseMirror schema is built here.
 * @param options.resolveImageSource - returns the image source to store, or null when the source is not allowed. It also runs on the server.
 */
export const createRichTextPolicy = (options: Omit<RichTextPolicy, 'schema'>): RichTextPolicy => ({
    ...options,
    schema: getSchema(options.extensions),
})

/**
 * Maps a stored heading level to the tag it is displayed with. An unknown level falls back to the first allowed one.
 * @param level - `level` attribute of a heading node
 */
export const getRichTextHeadingTag = (headingTags: RichTextPolicy['headingTags'], level: unknown) => headingTags[headingLevelSchema.parse(level)]
