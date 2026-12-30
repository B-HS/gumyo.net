import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { listFileLinks } from '@entities/memo/body/file-links'
import { createFileBlock } from '@entities/memo/file/create-file-block'
import type { MemoFileInfo } from '@entities/memo/file/file.schema'

/** Blocks that take any other block below their line. The cells of a table do not. */
const HOLDERS: readonly string[] = ['column', 'tab', 'callout', 'detailsContent', 'listItem', 'taskItem', 'blockquote', 'syncedBlock']

const listTexts = (nodes: ReturnType<Y.XmlFragment['toArray']>): readonly Y.XmlText[] =>
    nodes.flatMap((node) => {
        if (node instanceof Y.XmlText) return [node]
        return node instanceof Y.XmlElement ? listTexts(node.toArray()) : []
    })

/** The block that others can stand below, and what it is in. */
const findPlace = (node: Y.XmlText | Y.XmlElement): { block: Y.XmlElement; holder: Y.XmlElement | Y.XmlFragment } | null => {
    const { parent } = node
    if (!(parent instanceof Y.XmlFragment)) return null
    const isHolder = !(parent instanceof Y.XmlElement) || HOLDERS.includes(parent.nodeName)
    if (isHolder && node instanceof Y.XmlElement) return { block: node, holder: parent }
    return parent instanceof Y.XmlElement ? findPlace(parent) : null
}

const createBlock = (fileId: string, info: MemoFileInfo) => {
    const { type, attrs } = createFileBlock(fileId, info)
    const block = new Y.XmlElement(type)
    Object.entries({ id: crypto.randomUUID(), ...attrs }).forEach(([name, value]) => value !== undefined && block.setAttribute(name, value))
    return block
}

/** Markdown can only link to a video, a sound or another file. This puts a block for each of them in the place of its link, or below its line. */
export const placeFileBlocks = (document: Y.Doc, infos: ReadonlyMap<string, MemoFileInfo>) =>
    document.transact(() => {
        const body = document.getXmlFragment(BODY_FIELD)
        listTexts(body.toArray()).forEach((text) => {
            const links = listFileLinks(text).filter(({ fileId }) => infos.has(fileId))
            const place = findPlace(text)
            if (links.length === 0 || place === null) return
            const { block, holder } = place
            const blocks = [...new Set(links.map(({ fileId }) => fileId))].flatMap((fileId) => {
                const info = infos.get(fileId)
                return info === undefined ? [] : [createBlock(fileId, info)]
            })
            const index = holder.toArray().indexOf(block)
            const isAlone = text.parent === block && block.length === 1 && links.length === 1 && links[0]?.length === text.length
            const canReplace = isAlone && block.nodeName === 'paragraph' && (index > 0 || !(holder instanceof Y.XmlElement))
            if (!canReplace) links.forEach(({ index: start, length }) => text.format(start, length, { link: null }))
            holder.insert(index + 1, blocks)
            if (canReplace) holder.delete(index, 1)
        })
    })
