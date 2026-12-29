import type { Nodes, Properties } from 'hast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { escapeMarkup } from '@shared/lib/escape-markup'

const VOID_TAGS: readonly string[] = ['area', 'br', 'col', 'hr', 'img', 'input', 'wbr']
/** Tags that the hub writes. Any other tag in a text is something that somebody has typed. */
const KNOWN_TAG = /^<(\/?)(details|summary|columns|column|tabs|tab|synced|u|mark|br)(?:\s[^<>]*)?\/?>$/
const HTML_NAME = new Map([
    ['columns', 'div'],
    ['column', 'div'],
    ['tabs', 'div'],
    ['tab', 'section'],
    ['synced', 'div'],
])
const ATTRIBUTE_NAME = new Map([
    ['className', 'class'],
    ['colSpan', 'colspan'],
])
const UNSAFE_ADDRESS = /^\s*(?:javascript|vbscript|data:text)/i
const STYLE = [
    'body{max-width:42rem;margin:0 auto;padding:2rem 1rem;font:16px/1.7 system-ui,sans-serif;color:#18181b;background:#fff}',
    'img{max-width:100%}',
    'pre{overflow-x:auto;padding:1rem;background:#f4f4f5}',
    'code{font-family:ui-monospace,monospace;font-size:.9em}',
    'blockquote{margin:1rem 0;padding-left:1rem;border-left:2px solid #d4d4d8}',
    'table{border-collapse:collapse}',
    'th,td{border:1px solid #d4d4d8;padding:.25rem .5rem;text-align:left}',
    '.columns{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:1rem}',
    '@media(max-width:40rem){.columns{display:block}}',
].join('')

const converter = unified().use(remarkParse).use(remarkGfm).use(remarkRehype, { allowDangerousHtml: true })

const writeTag = (tag: string) => {
    const [, end, name = ''] = KNOWN_TAG.exec(tag) ?? []
    if (name === '') return escapeMarkup(tag)
    const htmlName = HTML_NAME.get(name) ?? name
    if (end === '/') return `</${htmlName}>`
    const title = /\stitle="([^"]*)"/.exec(tag)?.[1]
    const heading = name === 'tab' && title !== undefined ? `<h3>${title}</h3>` : ''
    return `<${htmlName}${htmlName === name ? '' : ` class="${name}"`}>${heading}`
}

const writeRaw = (html: string) =>
    html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^<>]*>|[^<]+|</g, (part) => (part.startsWith('<') ? writeTag(part) : part))

const writeAttributes = (properties: Properties) =>
    Object.entries(properties)
        .filter(([, value]) => value !== undefined && value !== null && value !== false)
        .filter(([, value]) => typeof value !== 'string' || !UNSAFE_ADDRESS.test(value))
        .map(([name, value]) => {
            const text = Array.isArray(value) ? value.join(' ') : String(value)
            return value === true ? ` ${name}` : ` ${ATTRIBUTE_NAME.get(name) ?? name}="${escapeMarkup(text)}"`
        })
        .join('')

const writeNode = (node: Nodes): string => {
    if (node.type === 'text') return escapeMarkup(node.value)
    if (node.type === 'raw') return writeRaw(node.value)
    if (node.type === 'root') return node.children.map(writeNode).join('')
    if (node.type !== 'element') return ''
    const start = `<${node.tagName}${writeAttributes(node.properties)}>`
    return VOID_TAGS.includes(node.tagName) ? start : `${start}${node.children.map(writeNode).join('')}</${node.tagName}>`
}

/** Makes a page that any browser shows without the app. Nothing in it can run. */
export const writeHtmlPage = (title: string, markdown: string, language: string) => {
    const body = writeNode(converter.runSync(converter.parse(markdown)))
    const name = escapeMarkup(title)
    return [
        `<!doctype html>\n<html lang="${escapeMarkup(language)}">\n<head>\n<meta charset="utf-8">`,
        '<meta name="viewport" content="width=device-width">',
        `<title>${name}</title>\n<style>${STYLE}</style>\n</head>`,
        `<body>\n<h1>${name}</h1>\n${body}\n</body>\n</html>\n`,
    ].join('\n')
}
