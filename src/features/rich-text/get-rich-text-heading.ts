import { getRichTextHeadingTag, type RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import { RICH_TEXT_HEADING_LEVELS } from '@shared/lib/rich-text/rich-text.constant'

/**
 * Maps a stored heading level to the tag and the `data-level` it is displayed with. An unknown level falls back to the first allowed one.
 * @param level - `level` attribute of a heading node
 */
export const getRichTextHeading = (headingTags: RichTextPolicy['headingTags'], level: unknown) => ({
    tag: getRichTextHeadingTag(headingTags, level),
    level: RICH_TEXT_HEADING_LEVELS.find((allowedLevel) => allowedLevel === level) ?? RICH_TEXT_HEADING_LEVELS[0],
})
