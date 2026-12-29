import { createPageHref } from '@shared/memo/lib/memo-route'
import { BODY_NODE_ATTRIBUTE, SOURCE_BLOCK_ATTRIBUTE, SOURCE_PAGE_ATTRIBUTE } from '@features/memo/body-schema/body-nodes'
import { SYNCED_BLOCK } from '@entities/memo/body/synced-block'

export type SyncedSource = { pageId: string; blockId: string }

const createHtml = ({ pageId, blockId }: SyncedSource, name: string, href: string) => {
    const block = document.createElement('div')
    block.setAttribute(BODY_NODE_ATTRIBUTE, SYNCED_BLOCK)
    block.setAttribute(SOURCE_PAGE_ATTRIBUTE, pageId)
    block.setAttribute(SOURCE_BLOCK_ATTRIBUTE, blockId)
    const link = document.createElement('a')
    link.href = href
    link.textContent = name
    block.append(link)
    return block.outerHTML
}

/**
 * Puts a copy of a synced block on the clipboard. Pasted into a memo it shows the same content, and elsewhere it is a link to the memo of the original.
 * Safari only copies while something is chosen, so a word is there for that moment.
 */
export const copySyncedBlock = (source: SyncedSource, name: string) => {
    const href = new URL(createPageHref(source.pageId, { type: 'all' }), window.location.origin).href
    const result = { isCopied: false }
    const handleCopy = (event: ClipboardEvent) => {
        if (event.clipboardData === null) return
        event.preventDefault()
        event.stopImmediatePropagation()
        event.clipboardData.setData('text/html', createHtml(source, name, href))
        event.clipboardData.setData('text/plain', href)
        result.isCopied = true
    }
    const chosen = document.createElement('span')
    chosen.textContent = name
    document.body.append(chosen)
    window.getSelection()?.selectAllChildren(chosen)
    document.addEventListener('copy', handleCopy, { capture: true })
    document.execCommand('copy')
    document.removeEventListener('copy', handleCopy, { capture: true })
    chosen.remove()
    return result.isCopied
}
