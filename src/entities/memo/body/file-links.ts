import type * as Y from 'yjs'
import { FILE_PATH } from '@shared/memo/constants/site'

type TextPart = { insert?: unknown; attributes?: { link?: { href?: unknown } } }
type FileLink = { index: number; length: number; link: object; href: string; fileId: string }

const FILE_LINK = new RegExp(`${FILE_PATH}([\\w-]+)`)

/** The links to files in a text, with where they are in it. */
export const listFileLinks = (text: Y.XmlText): readonly FileLink[] => {
    const parts: readonly TextPart[] = text.toDelta()
    return parts.reduce<{ links: FileLink[]; index: number }>(
        ({ links, index }, { insert, attributes }) => {
            const length = typeof insert === 'string' ? insert.length : 1
            const link = attributes?.link
            const href = typeof link?.href === 'string' ? link.href : ''
            const fileId = FILE_LINK.exec(href)?.[1]
            const isFound = link !== undefined && fileId !== undefined
            return { links: isFound ? [...links, { index, length, link, href, fileId }] : links, index: index + length }
        },
        { links: [], index: 0 },
    ).links
}
