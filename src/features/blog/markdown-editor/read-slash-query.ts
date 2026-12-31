import { findCodeFence } from '@features/blog/markdown-editor/find-code-fence'
import { getLineRange } from '@features/blog/markdown-editor/get-line-range'
import type { TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'

const SLASH_PATTERN = /(?:^|\s)\/([^\s/]{0,20})$/

/** What the user has typed after a slash, at the beginning of a line or after a space. In code it stays a slash. */
export const readSlashQuery = (text: string, { start, end }: TextSelection) => {
    if (start !== end) return null
    const query = SLASH_PATTERN.exec(text.slice(getLineRange(text, start).start, start))?.[1]
    if (query === undefined || findCodeFence(text, { start, end })) return null

    return { text: query, from: start - query.length - 1, to: start }
}
