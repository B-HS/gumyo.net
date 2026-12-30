import { FILE_PATH } from '@shared/memo/constants/site'

/** A file that a comment has with it. The text of the comment holds it as a link. */
export type CommentFile = { id: string; name: string }

const FILE_LINK = /!?\[((?:\\.|[^\]\\])*)\]\(\/app\/f\/([^)\s]+)\)/g
const SPECIAL = /[[\]\\]/g
const ESCAPED = /\\(.)/g
const LINE_BREAKS = /\s*[\r\n]+\s*/g
const EMPTY_LINES = /\n{3,}/g

/** Takes the files out of a comment, so that they show below its words. */
export const splitCommentFiles = (text: string): { text: string; files: readonly CommentFile[] } => {
    const files = [...text.matchAll(FILE_LINK)].map(([, name = '', id = '']) => ({ id, name: name.replaceAll(ESCAPED, '$1') }))
    if (files.length === 0) return { text, files }
    return { text: text.replaceAll(FILE_LINK, '').replaceAll(EMPTY_LINES, '\n\n').trim(), files }
}

/** Puts the files behind the words, each on a line of its own. */
export const joinCommentFiles = (text: string, files: readonly CommentFile[]) => {
    const links = files.map(({ id, name }) => `[${name.replaceAll(LINE_BREAKS, ' ').replaceAll(SPECIAL, '\\$&')}](${FILE_PATH}${id})`)
    return [text, links.join('\n')].filter((part) => part !== '').join('\n\n')
}
