import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'

const MAX_SNIPPET_INPUT_LENGTH = 2000

export const sanitizeSnippet = (raw: string) => {
    let text = raw.slice(0, MAX_SNIPPET_INPUT_LENGTH)
    text = text.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    text = text.replace(/<[^>]*>/g, '')
    text = text.replace(/(?:[\w.#@:,\s>+~*-]+\{[^}]*\})+\s*(?:[.#@][\w-]*)*/g, '')
    text = text.replace(/(?:[a-zA-Z-]+\s*:[^;}{]+;\s*){2,}/g, '')
    text = text.replace(/[.#][a-zA-Z][a-zA-Z0-9]*-[a-zA-Z0-9_-]*/g, '')
    text = decodeHtmlEntities(text)
    text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    text = text.replace(/\[https?:\/\/[^\]]*\]?/g, '')
    text = text.replace(/<https?:\/\/[^>]*>?/g, '')
    text = text.replace(/https?:\/\/\S+/g, '')
    text = text.replace(/\[\s*\]/g, '')
    text = text.replace(/<\s*>/g, '')
    text = text.replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    text = text.replace(/_{1,3}([^_]+)_{1,3}/g, '$1')
    text = text.replace(/^#{1,6}\s+/gm, '')
    text = text.replace(/^>\s+/gm, '')
    text = text.replace(/```\s*([\s\S]*?)\s*```/g, '$1')
    text = text.replace(/`([^`]+)`/g, '$1')
    text = text.replace(/\s+/g, ' ').trim()
    return text
}
