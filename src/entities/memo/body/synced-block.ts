import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'

export const SYNCED_BLOCK = 'syncedBlock'

type BodyPart = ReturnType<Y.XmlFragment['toArray']>[number]

const isOriginal = (element: Y.XmlElement, blockId: string) =>
    element.nodeName === SYNCED_BLOCK && element.getAttribute('id') === blockId && typeof element.getAttribute('sourceBlockId') !== 'string'

const findIn = (parts: readonly BodyPart[], blockId: string): Y.XmlElement | null => {
    for (const part of parts) {
        if (!(part instanceof Y.XmlElement)) continue
        const found = isOriginal(part, blockId) ? part : findIn(part.toArray(), blockId)
        if (found !== null) return found
    }
    return null
}

/** The block of a body whose content its copies show in other places. */
export const findSyncedBlock = (document: Y.Doc, blockId: string) => findIn(document.getXmlFragment(BODY_FIELD).toArray(), blockId)
