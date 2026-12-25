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

export const COMMUNITY_RICH_TEXT_POLICY = createRichTextPolicy({
    extensions: [
        StarterKit.configure({
            code: false,
            horizontalRule: false,
            underline: false,
            heading: { levels: [...RICH_TEXT_HEADING_LEVELS] },
            link: RICH_TEXT_LINK_OPTIONS,
        }),
        Image,
        Youtube.configure(RICH_TEXT_YOUTUBE_OPTIONS),
    ],
    headingTags: { 2: 'h2', 3: 'h3' },
    resolveImageSource: (src) => (RICH_TEXT_HTTP_URL_PATTERN.test(src) ? src : null),
    maxBytes: 600_000,
})
