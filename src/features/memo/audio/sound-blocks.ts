import * as Y from 'yjs'

const AUDIO = 'audio'
const PARAGRAPH = 'paragraph'
const FILE_ID = 'fileId'

const listElements = (parent: Y.XmlFragment | Y.XmlElement): Y.XmlElement[] =>
    parent.toArray().flatMap((child) => (child instanceof Y.XmlElement ? [child, ...listElements(child)] : []))

const findSound = (body: Y.XmlFragment, fileId: string) =>
    listElements(body).find((element) => element.nodeName === AUDIO && element.getAttribute(FILE_ID) === fileId)

/** Gives a sound in a text its new file, wherever the text is open. Returns whether the sound is still there. */
export const changeSoundFile = (body: Y.XmlFragment, fileId: string, nextId: string) => {
    const element = findSound(body, fileId)
    element?.setAttribute(FILE_ID, nextId)
    return element !== undefined
}

/** Puts a sound at the end of a text. */
export const addSound = (body: Y.XmlFragment, fileId: string, caption: string) => {
    const element = new Y.XmlElement(AUDIO)
    element.setAttribute(FILE_ID, fileId)
    element.setAttribute('caption', caption)
    body.push([element, new Y.XmlElement(PARAGRAPH)])
}

export const removeSound = (body: Y.XmlFragment, fileId: string) => {
    const element = findSound(body, fileId)
    const parent = element?.parent
    if (element === undefined || !(parent instanceof Y.XmlFragment)) return
    parent.delete(parent.toArray().indexOf(element), 1)
}
