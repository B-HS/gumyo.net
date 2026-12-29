import * as Y from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'

export type BodyMark = { type: string; href?: string }

/** A part of a text by the names that the editor has for it. Letters have the type `text`. */
export type BodyNode = {
    type: string
    attrs?: Readonly<Record<string, unknown>>
    content?: readonly BodyNode[]
    text?: string
    marks?: readonly BodyMark[]
}

type YNode = ReturnType<Y.XmlFragment['toArray']>[number]
type TextPart = { insert?: unknown; attributes?: Readonly<Record<string, unknown>> }

export const TEXT_NODE = 'text'

export const createText = (text: string, marks: readonly BodyMark[] = []): BodyNode => ({ type: TEXT_NODE, text, marks })

export const readTextAttribute = ({ attrs }: BodyNode, name: string) => {
    const value = attrs?.[name]
    return typeof value === 'string' ? value : ''
}

const readHref = (value: unknown) =>
    typeof value === 'object' && value !== null && 'href' in value && typeof value.href === 'string' ? value.href : undefined

/** The same order as in the hub, so that a mark that goes on stays around the others. */
const MARK_ORDER = ['link', 'bold', 'italic', 'strike', 'underline', 'highlight', 'code']

const readMarks = (attributes: TextPart['attributes'] = {}): readonly BodyMark[] =>
    MARK_ORDER.filter((name) => (attributes[name] ?? null) !== null).map((type) =>
        type === 'link' ? { type, href: readHref(attributes[type]) } : { type },
    )

const readNode = (node: YNode): readonly BodyNode[] => {
    if (node instanceof Y.XmlText) {
        const parts: readonly TextPart[] = node.toDelta()
        return parts.flatMap(({ insert, attributes }) => (typeof insert === 'string' ? [createText(insert, readMarks(attributes))] : []))
    }
    if (!(node instanceof Y.XmlElement)) return []
    return [{ type: node.nodeName, attrs: node.getAttributes(), content: node.toArray().flatMap(readNode) }]
}

/** Reads the blocks of a memo that only this device can open. */
export const readBodyNodes = (document: Y.Doc) => document.getXmlFragment(BODY_FIELD).toArray().flatMap(readNode)
