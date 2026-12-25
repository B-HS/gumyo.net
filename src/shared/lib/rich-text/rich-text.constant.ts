export const RICH_TEXT_HEADING_LEVELS = [2, 3] as const

export type RichTextHeadingLevel = (typeof RICH_TEXT_HEADING_LEVELS)[number]

export const RICH_TEXT_NODE_TYPE = {
    DOCUMENT: 'doc',
    PARAGRAPH: 'paragraph',
    HEADING: 'heading',
    TEXT: 'text',
    HARD_BREAK: 'hardBreak',
    IMAGE: 'image',
    YOUTUBE: 'youtube',
} as const

export const RICH_TEXT_MEDIA_NODE_TYPES = [RICH_TEXT_NODE_TYPE.IMAGE, RICH_TEXT_NODE_TYPE.YOUTUBE] as const

export const RICH_TEXT_IMAGE_ALT_MAX_LENGTH = 200

export const RICH_TEXT_HTTP_URL_PATTERN = /^https?:\/\//i

export const RICH_TEXT_LINK_HTML_ATTRIBUTES = { target: '_blank', rel: 'noopener noreferrer nofollow', class: null } as const

export const RICH_TEXT_LINK_OPTIONS = {
    openOnClick: false,
    isAllowedUri: (url: string) => RICH_TEXT_HTTP_URL_PATTERN.test(url),
    HTMLAttributes: RICH_TEXT_LINK_HTML_ATTRIBUTES,
}

export const RICH_TEXT_YOUTUBE_OPTIONS = {
    nocookie: true,
    allowFullscreen: true,
    controls: true,
    modestBranding: true,
    width: 640,
    height: 360,
} as const

export const RICH_TEXT_YOUTUBE_URL_PATTERN = /^(?:(?:https?:)?\/\/)?(?:(?:www|m|music)\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\/[\w-]\S*$/

export const RICH_TEXT_YOUTUBE_EMBED_PREFIXES = ['https://www.youtube.com/embed/', 'https://www.youtube-nocookie.com/embed/'] as const
