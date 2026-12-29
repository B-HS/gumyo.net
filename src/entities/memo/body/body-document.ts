import * as Y from 'yjs'

/** The version of `contract/memo/schema.json` of the hub that the editor knows. A body of a later one is only read, because the editor would drop what it does not know. */
export const BODY_SCHEMA_VERSION = 2

/** The fragment of the document that holds the body. */
export const BODY_FIELD = 'body'

const SNIPPET_MAX_LENGTH = 200
/** A block has at least one character or is skipped, so that more blocks than this rarely change the snippet. */
const SNIPPET_BLOCK_COUNT = 100

const readWords = (node: ReturnType<Y.XmlFragment['toArray']>[number]): readonly string[] => {
    if (node instanceof Y.XmlText) {
        const parts: readonly { insert?: unknown }[] = node.toDelta()
        const text = parts.map(({ insert }) => (typeof insert === 'string' ? insert : '')).join('')
        return text.split(/\s+/).filter(Boolean)
    }
    if (!(node instanceof Y.XmlElement)) return []

    const name: unknown = node.getAttribute('name')
    const tag = node.nodeName === 'tag' && typeof name === 'string' ? [`#${name}`] : []
    return [...tag, ...node.toArray().flatMap((child) => (child instanceof Y.XmlHook ? [] : readWords(child)))]
}

/** The beginning of the text, as the hub shows it in its lists. */
export const readBodySnippet = (document: Y.Doc) => {
    const words = document.getXmlFragment(BODY_FIELD).toArray().slice(0, SNIPPET_BLOCK_COUNT).flatMap(readWords)
    const [firstWord = ''] = words
    if (firstWord.length > SNIPPET_MAX_LENGTH) return firstWord.slice(0, SNIPPET_MAX_LENGTH)

    return words.reduce(
        ({ snippet, isFull }, word) => {
            const next = snippet === '' ? word : `${snippet} ${word}`
            return isFull || next.length > SNIPPET_MAX_LENGTH ? { snippet, isFull: true } : { snippet: next, isFull }
        },
        { snippet: '', isFull: false },
    ).snippet
}

/** The names of the tags in the text, each of them once. */
export const readBodyTags = (document: Y.Doc): readonly string[] => {
    const names = new Map<string, string>()
    const read = (node: ReturnType<Y.XmlFragment['toArray']>[number]) => {
        if (!(node instanceof Y.XmlElement)) return
        const name: unknown = node.getAttribute('name')
        if (node.nodeName === 'tag' && typeof name === 'string' && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name)
        node.toArray().forEach((child) => !(child instanceof Y.XmlHook) && read(child))
    }
    document.getXmlFragment(BODY_FIELD).toArray().forEach(read)
    return [...names.values()]
}

/** Puts what is known of a body into one update without what was deleted. */
export const mergeBody = (updates: readonly Uint8Array[]) => {
    const document = new Y.Doc()
    updates.forEach((update) => Y.applyUpdate(document, update))
    const merged = Y.encodeStateAsUpdate(document)
    document.destroy()
    return merged
}
