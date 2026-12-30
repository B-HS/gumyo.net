import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { listFileLinks } from '@entities/memo/body/file-links'

/** The attributes of blocks that name a file. */
const FILE_ATTRIBUTES = ['fileId', 'sourceFileId'] as const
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
        onText: (text) => listFileLinks(text).forEach(({ fileId }) => ids.add(fileId)),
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
                listFileLinks(text).forEach(({ index, length, link, href, fileId }) => {
                    const next = newIds.get(fileId)
                    if (next !== undefined) text.format(index, length, { link: { ...link, href: href.replace(fileId, next) } })
                }),
        }),
    )
