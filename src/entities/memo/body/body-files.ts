import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'

/** The attributes of blocks that name a file. */
const FILE_ATTRIBUTES = ['fileId', 'sourceFileId'] as const
/** Links to a file in the text have this path before its id. */
const FILE_LINK = /\/app\/f\/([\w-]+)/

type Visit = {
    onElement: (element: Y.XmlElement) => void
    onText: (text: Y.XmlText) => void
}

const walk = (nodes: ReturnType<Y.XmlFragment['toArray']>, visit: Visit): void =>
    nodes.forEach((node) => {
        if (node instanceof Y.XmlText) visit.onText(node)
        else if (node instanceof Y.XmlElement) {
            visit.onElement(node)
            walk(node.toArray(), visit)
        }
    })

type TextPart = { insert?: unknown; attributes?: { link?: { href?: unknown } } }

const listLinks = (text: Y.XmlText) => {
    const parts: readonly TextPart[] = text.toDelta()
    return parts.reduce<{ links: { index: number; length: number; link: object; href: string; fileId: string }[]; index: number }>(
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

const readFileId = (element: Y.XmlElement, name: string) => {
    const id: unknown = element.getAttribute(name)
    return typeof id === 'string' && id !== '' ? id : null
}

/** The files that a text shows or links to, each of them once. */
export const listBodyFileIds = (document: Y.Doc): readonly string[] => {
    const ids = new Set<string>()
    walk(document.getXmlFragment(BODY_FIELD).toArray(), {
        onElement: (element) =>
            FILE_ATTRIBUTES.forEach((name) => {
                const id = readFileId(element, name)
                if (id !== null) ids.add(id)
            }),
        onText: (text) => listLinks(text).forEach(({ fileId }) => ids.add(fileId)),
    })
    return [...ids]
}

/** Lets a text show other files in the place of its own. */
export const replaceBodyFiles = (document: Y.Doc, newIds: ReadonlyMap<string, string>) =>
    document.transact(() =>
        walk(document.getXmlFragment(BODY_FIELD).toArray(), {
            onElement: (element) =>
                FILE_ATTRIBUTES.forEach((name) => {
                    const next = newIds.get(readFileId(element, name) ?? '')
                    if (next !== undefined) element.setAttribute(name, next)
                }),
            onText: (text) =>
                listLinks(text).forEach(({ index, length, link, href, fileId }) => {
                    const next = newIds.get(fileId)
                    if (next !== undefined) text.format(index, length, { link: { ...link, href: href.replace(fileId, next) } })
                }),
        }),
    )
