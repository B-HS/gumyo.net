import { z } from 'zod'
import { getRichTextImageSources, isRichTextEmpty, isRichTextMediaNode, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import type { RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import {
    RICH_TEXT_HEADING_LEVELS,
    RICH_TEXT_HTTP_URL_PATTERN,
    RICH_TEXT_LINK_HTML_ATTRIBUTES,
    RICH_TEXT_NODE_TYPE,
    RICH_TEXT_YOUTUBE_OPTIONS,
    RICH_TEXT_YOUTUBE_URL_PATTERN,
} from '@shared/lib/rich-text/rich-text.constant'

export type RichTextFailureReason = 'TOO_DEEP' | 'TOO_LARGE' | 'INVALID_STRUCTURE' | 'INVALID_ATTRIBUTE' | 'TOO_MANY_IMAGES' | 'EMPTY'

type RichTextMark = NonNullable<RichTextDocument['marks']>[number]
type TypedAttributes = Pick<RichTextDocument, 'type' | 'attrs'>

const MAX_JSON_DEPTH = 100
const CODE_LANGUAGE_PATTERN = /^[\w+#.-]+$/
const ORDERED_LIST_TYPES = ['1', 'a', 'A', 'i', 'I'] as const
const ORDERED_LIST_DEFAULT_START = 1
const YOUTUBE_DEFAULT_START = 0

const noAttributesSchema = z.undefined()
const nullableTextSchema = z.string().nullable().catch(null)
const nullableDimensionSchema = z.number().positive().nullable().catch(null)
const imageSourceSchema = z.string()

const imageAttributesSchema = z.object({
    src: imageSourceSchema,
    alt: nullableTextSchema,
    title: nullableTextSchema,
    width: nullableDimensionSchema,
    height: nullableDimensionSchema,
})

const ATTRIBUTES_SCHEMA_BY_TYPE = new Map<string, z.ZodType<Record<string, unknown> | undefined>>([
    [RICH_TEXT_NODE_TYPE.HEADING, z.object({ level: z.literal(RICH_TEXT_HEADING_LEVELS) })],
    ['codeBlock', z.object({ language: z.string().regex(CODE_LANGUAGE_PATTERN).nullable().catch(null) })],
    [
        'orderedList',
        z.object({
            start: z.number().int().catch(ORDERED_LIST_DEFAULT_START),
            type: z.enum(ORDERED_LIST_TYPES).nullable().catch(null),
        }),
    ],
    [
        RICH_TEXT_NODE_TYPE.YOUTUBE,
        z.object({
            src: z.string().regex(RICH_TEXT_YOUTUBE_URL_PATTERN),
            start: z.number().int().nonnegative().catch(YOUTUBE_DEFAULT_START),
            width: z.number().positive().catch(RICH_TEXT_YOUTUBE_OPTIONS.width),
            height: z.number().positive().catch(RICH_TEXT_YOUTUBE_OPTIONS.height),
        }),
    ],
    [
        'link',
        z
            .object({ href: z.string().regex(RICH_TEXT_HTTP_URL_PATTERN), title: nullableTextSchema })
            .transform((attributes) => ({ ...attributes, ...RICH_TEXT_LINK_HTML_ATTRIBUTES })),
    ],
])

const failure = (reason: RichTextFailureReason) => ({ ok: false as const, reason })

const getNestedValues = (value: unknown): unknown[] => {
    if (Array.isArray(value)) return value
    if (typeof value === 'object' && value !== null) return Object.values(value)

    return []
}

const isWithinDepthLimit = (values: unknown[], depth = 1): boolean => {
    if (values.length === 0) return true
    if (depth > MAX_JSON_DEPTH) return false

    return isWithinDepthLimit(values.flatMap(getNestedValues), depth + 1)
}

const getSerializedBytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).byteLength

const readNormalizedDocument = (input: unknown, { schema }: RichTextPolicy): RichTextDocument => {
    const node = schema.nodeFromJSON(input)

    node.check()

    return node.toJSON()
}

const sanitizeImageAttributes = (attributes: unknown, { resolveImageSource }: RichTextPolicy) => {
    const image = imageAttributesSchema.parse(attributes)

    return { ...image, src: imageSourceSchema.parse(resolveImageSource(image.src)) }
}

const sanitizeAttributes = ({ type, attrs }: TypedAttributes, policy: RichTextPolicy) => {
    if (type === RICH_TEXT_NODE_TYPE.IMAGE) return sanitizeImageAttributes(attrs, policy)
    return (ATTRIBUTES_SCHEMA_BY_TYPE.get(type ?? '') ?? noAttributesSchema).parse(attrs)
}

const sanitizeMark = (mark: RichTextMark, policy: RichTextPolicy) => {
    const attrs = sanitizeAttributes(mark, policy)

    return { type: mark.type, ...(attrs && { attrs }) }
}

const sanitizeNode = (node: RichTextDocument, policy: RichTextPolicy): RichTextDocument => {
    const attrs = sanitizeAttributes(node, policy)

    return {
        ...node,
        ...(attrs && { attrs }),
        ...(node.content && { content: node.content.map((child) => sanitizeNode(child, policy)) }),
        ...(node.marks && { marks: node.marks.map((mark) => sanitizeMark(mark, policy)) }),
    }
}

const parseDocument = (input: unknown, policy: RichTextPolicy) => {
    if (!isWithinDepthLimit([input])) return failure('TOO_DEEP')
    if (getSerializedBytes(input) > policy.maxBytes) return failure('TOO_LARGE')

    const normalized = readNormalizedDocument(input, policy)
    if (normalized.type !== RICH_TEXT_NODE_TYPE.DOCUMENT) return failure('INVALID_STRUCTURE')

    const document = sanitizeNode(normalized, policy)
    if (getSerializedBytes(document) > policy.maxBytes) return failure('TOO_LARGE')
    if (policy.maxImages !== undefined && getRichTextImageSources(document).length > policy.maxImages) return failure('TOO_MANY_IMAGES')
    if (isRichTextEmpty(document)) return failure('EMPTY')

    return { ok: true as const, document }
}

/**
 * Validates untrusted rich text JSON against the rules of a site and returns the normalized document.
 * @param input - JSON produced by the editor, received from an untrusted boundary
 */
export const parseRichTextDocument = (input: unknown, policy: RichTextPolicy) => {
    try {
        return parseDocument(input, policy)
    } catch (error) {
        return failure(error instanceof z.ZodError ? 'INVALID_ATTRIBUTE' : 'INVALID_STRUCTURE')
    }
}

const hasAllowedAttributes = (target: TypedAttributes, policy: RichTextPolicy) => {
    try {
        sanitizeAttributes(target, policy)
        return true
    } catch {
        return false
    }
}

/**
 * Leaves out the images, videos and links that a site no longer allows, so that an older stored document still opens in the editor.
 * The text of a removed link stays, and a heading of an unknown level gets the first allowed one.
 * @param document - stored document whose structure was already validated
 */
export const omitDisallowedRichText = (document: RichTextDocument, policy: RichTextPolicy): RichTextDocument => {
    const hasUnknownHeadingLevel = document.type === RICH_TEXT_NODE_TYPE.HEADING && !hasAllowedAttributes(document, policy)
    const children = document.content ?? []
    const keptChildren = children
        .filter((child) => !isRichTextMediaNode(child) || hasAllowedAttributes(child, policy))
        .map((child) => omitDisallowedRichText(child, policy))
    const content = children.length > 0 && keptChildren.length === 0 ? [{ type: RICH_TEXT_NODE_TYPE.PARAGRAPH }] : keptChildren

    return {
        ...document,
        ...(hasUnknownHeadingLevel && { attrs: { level: RICH_TEXT_HEADING_LEVELS[0] } }),
        ...(document.content && { content }),
        ...(document.marks && { marks: document.marks.filter((mark) => hasAllowedAttributes(mark, policy)) }),
    }
}
