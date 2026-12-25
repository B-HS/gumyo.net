import { getBadgeImageUrl, type ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { getBadgeLabel } from '@entities/badge/badge-set/get-badge-label'
import { escapeMarkup } from '@shared/lib/escape-markup'

export const OUTPUT_FORMATS = ['markdown', 'html', 'url'] as const

export type OutputFormat = (typeof OUTPUT_FORMATS)[number]

export const DEFAULT_OUTPUT_FORMAT: OutputFormat = 'markdown'

const HTML_DISPLAY_SCALE = 0.5
const LINE_BREAK_PATTERN = /[\r\n]+/g
const MARKDOWN_SPECIAL_PATTERN = /[\\[\]`<]|&(?=#?\w+;)/g

const createAltText = (badge: Badge) => getBadgeLabel(badge).replace(LINE_BREAK_PATTERN, ' ')

const toDisplaySide = (side: number) => Math.round(side * HTML_DISPLAY_SCALE)

const BUILD_LINE = {
    markdown: (badge, url) => `![${createAltText(badge).replace(MARKDOWN_SPECIAL_PATTERN, (character) => `\\${character}`)}](${url})`,
    html: (badge, url) =>
        `<img src="${escapeMarkup(url)}" width="${toDisplaySide(badge.width)}" height="${toDisplaySide(badge.height)}" alt="${escapeMarkup(createAltText(badge))}">`,
    url: (_badge, url) => url,
} as const satisfies Record<OutputFormat, (badge: Badge, url: string) => string>

type BuildOptions = { outputFormat: OutputFormat; imageFormat: ImageFormat }

export const buildBadgeOutput = (badges: readonly Badge[], { outputFormat, imageFormat }: BuildOptions) =>
    badges.map((badge) => BUILD_LINE[outputFormat](badge, getBadgeImageUrl(badge, imageFormat))).join('\n')
