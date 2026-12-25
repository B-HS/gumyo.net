import { Image } from '@tiptap/extension-image'
import { Youtube } from '@tiptap/extension-youtube'
import { StarterKit } from '@tiptap/starter-kit'
import { createRichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import {
    RICH_TEXT_HEADING_LEVELS,
    RICH_TEXT_HTTP_URL_PATTERN,
    RICH_TEXT_LINK_OPTIONS,
    RICH_TEXT_YOUTUBE_OPTIONS,
} from '@shared/lib/rich-text/rich-text.constant'

const FILE_SOURCE_PATTERN = /^\/api\/files\/board\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\.(?:jpg|png|webp|gif)$/
export const FILE_POLICY_MAX_IMAGES = 20

const HEADING = { levels: [...RICH_TEXT_HEADING_LEVELS] }

export const FILE_POLICY = createRichTextPolicy({
    extensions: [StarterKit.configure({ heading: HEADING, link: RICH_TEXT_LINK_OPTIONS }), Image.configure({ allowBase64: false })],
    headingTags: { 2: 'h3', 3: 'h4' },
    resolveImageSource: (src) => (FILE_SOURCE_PATTERN.test(src) ? src : null),
    maxBytes: 204_800,
    maxImages: FILE_POLICY_MAX_IMAGES,
})

export const WEB_POLICY = createRichTextPolicy({
    extensions: [
        StarterKit.configure({ code: false, horizontalRule: false, underline: false, heading: HEADING, link: RICH_TEXT_LINK_OPTIONS }),
        Image,
        Youtube.configure(RICH_TEXT_YOUTUBE_OPTIONS),
    ],
    headingTags: { 2: 'h2', 3: 'h3' },
    resolveImageSource: (src) => (RICH_TEXT_HTTP_URL_PATTERN.test(src) ? src : null),
    maxBytes: 600_000,
})
