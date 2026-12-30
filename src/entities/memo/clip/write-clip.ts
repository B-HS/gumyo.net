import type { CollectedPage } from '@entities/memo/clip/collect-page'
import { createText } from '@entities/memo/transfer/body-node'
import { parseHtml, readHtml } from '@entities/memo/transfer/read-html'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'

export const CLIP_PARTS = ['selection', 'article', 'address'] as const
export type ClipPart = (typeof CLIP_PARTS)[number]

const SAFE_ADDRESS = /^(?:https?|mailto|tel):/i

const resolve = (address: string) => (SAFE_ADDRESS.test(address) ? address : null)

const getHtml = ({ selection, article }: CollectedPage, part: ClipPart) => {
    if (part === 'address') return ''
    return part === 'selection' ? selection : article
}

/** Writes what is kept of a page as the text of a memo. `note` is what the user says to it and comes first. */
export const writeClip = (page: CollectedPage, part: ClipPart, note: string) => {
    const said = note.trim().split(/\n+/).filter(Boolean)
    const nodes = readHtml(parseHtml(getHtml(page, part)), { resolve })
    return writeMarkdown([...said.map((line) => ({ type: 'paragraph', content: [createText(line)] })), ...nodes])
}

/** The line that says where a memo comes from. A quick note gets one from the hub. */
export const writeOrigin = ({ title, url }: Pick<CollectedPage, 'title' | 'url'>) =>
    writeMarkdown([{ type: 'paragraph', content: [createText(title || url, [{ type: 'link', href: url }])] }])
