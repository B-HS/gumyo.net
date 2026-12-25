import { mock } from 'bun:test'
import createDOMPurify from 'dompurify'

const NON_ELEMENT_NODE_NAMES = new Map<number, string>([
    [Node.TEXT_NODE, '#text'],
    [Node.COMMENT_NODE, '#comment'],
    [Node.DOCUMENT_NODE, '#document'],
    [Node.DOCUMENT_FRAGMENT_NODE, '#document-fragment'],
])

Object.defineProperty(Node.prototype, 'nodeName', {
    configurable: true,
    get(this: Node) {
        return this instanceof Element ? this.tagName : (NON_ELEMENT_NODE_NAMES.get(this.nodeType) ?? '')
    },
})

mock.module('dompurify', () => ({ default: createDOMPurify(window) }))
