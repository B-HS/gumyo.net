import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'

export type XmlElement = { name: string; attributes: Readonly<Record<string, string>>; children: readonly XmlNode[] }
export type XmlNode = XmlElement | string

type OpenElement = { name: string; attributes: Readonly<Record<string, string>>; children: XmlNode[] }

const TOKEN =
    /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![A-Z][^>]*>|<!\[CDATA\[(?<data>[\s\S]*?)\]\]>|<\/(?<closed>[^\s>]+)\s*>|<(?<opened>[^\s/>!?]+)(?<attributes>(?:[^>"']|"[^"]*"|'[^']*')*?)(?<isEmpty>\/?)>|(?<text>[^<]+)/g
const ATTRIBUTE = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g

const readAttributes = (text: string) =>
    Object.fromEntries(Array.from(text.matchAll(ATTRIBUTE), ([, name = '', double, single]) => [name, decodeHtmlEntities(double ?? single ?? '')]))

export const isXmlElement = (node: XmlNode | undefined): node is XmlElement => typeof node === 'object'

/** Reads the outermost element of an XML file, where a worker has no parser. Names keep their prefix. Entities of the file itself stay unread. */
export const readXml = (xml: string): XmlElement | null => {
    const root: OpenElement = { name: '', attributes: {}, children: [] }
    const open = [root]
    for (const { groups = {} } of xml.matchAll(TOKEN)) {
        const parent = open.at(-1) ?? root
        const { data, closed, opened, attributes = '', isEmpty, text } = groups
        if (text !== undefined) parent.children.push(decodeHtmlEntities(text))
        else if (data !== undefined) parent.children.push(data)
        else if (closed !== undefined) {
            if (open.length > 1 && parent.name === closed) open.pop()
        } else if (opened !== undefined) {
            const element: OpenElement = { name: opened, attributes: readAttributes(attributes), children: [] }
            parent.children.push(element)
            if (isEmpty !== '/') open.push(element)
        }
    }
    return root.children.find(isXmlElement) ?? null
}

export const listXmlElements = (element: XmlElement | null | undefined, name?: string) =>
    (element?.children ?? []).filter(isXmlElement).filter((child) => name === undefined || child.name === name)

/** The element that the names lead to, one below the other. */
export const getXmlElement = (element: XmlElement | null | undefined, ...names: readonly string[]) =>
    names.reduce<XmlElement | undefined>((parent, name) => listXmlElements(parent, name)[0], element ?? undefined)

/** Finds all elements with the name, however deep, but none inside another of them. */
export const findXmlElements = (element: XmlElement, name: string): readonly XmlElement[] =>
    listXmlElements(element).flatMap((child) => (child.name === name ? [child] : findXmlElements(child, name)))

export const readXmlText = (node: XmlNode): string => (typeof node === 'string' ? node : node.children.map(readXmlText).join(''))
