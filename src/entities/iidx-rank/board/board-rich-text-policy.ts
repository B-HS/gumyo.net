import { Image } from '@tiptap/extension-image'
import { StarterKit } from '@tiptap/starter-kit'
import { RICH_TEXT_MAX_BYTES, RICH_TEXT_MAX_IMAGES } from '@entities/iidx-rank/board/board.dto'
import { FILE_KEY_PATTERN, FILE_URL_PREFIX, type FilePurpose } from '@entities/iidx-rank/file/file.dto'
import { createRichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import { RICH_TEXT_HEADING_LEVELS, RICH_TEXT_LINK_OPTIONS } from '@shared/lib/rich-text/rich-text.constant'

const BOARD_FILE_PURPOSE = 'board' satisfies FilePurpose
const BOARD_IMAGE_SOURCE_PREFIX = `${FILE_URL_PREFIX}${BOARD_FILE_PURPOSE}/`

const isBoardImageSource = (source: string) =>
    source.startsWith(BOARD_IMAGE_SOURCE_PREFIX) && FILE_KEY_PATTERN.test(source.slice(FILE_URL_PREFIX.length))

export const BOARD_RICH_TEXT_POLICY = createRichTextPolicy({
    extensions: [
        StarterKit.configure({ heading: { levels: [...RICH_TEXT_HEADING_LEVELS] }, link: RICH_TEXT_LINK_OPTIONS }),
        Image.configure({ allowBase64: false }),
    ],
    headingTags: { 2: 'h2', 3: 'h3' },
    resolveImageSource: (source) => (isBoardImageSource(source) ? source : null),
    maxBytes: RICH_TEXT_MAX_BYTES,
    maxImages: RICH_TEXT_MAX_IMAGES,
})
