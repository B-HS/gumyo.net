import type { Element, ElementContent, Root, RootContent } from 'hast'
import { toString } from 'hast-util-to-string'

type CodeBlock = { block: Element; ancestors: Element[] }

const FRAME_TAG_NAMES = ['div', 'figure', 'section']
const FRAMELESS_TAG_NAMES = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img', 'table', 'video']
const MAX_LABEL_LENGTH = 120

const LANGUAGE_CLASS_PATTERN = /^(?:language|lang|highlight-source|highlight-text)-(.+)$/
const BRUSH_CLASS_NAME = 'brush:'
const LANGUAGE_PATTERN = /^[a-z][\w+#.-]{0,30}$/
const NATURAL_LANGUAGE_PATTERN = /^(?:en|ja|ko|zh)(?:-|$)/
const LANGUAGE_ALIASES = new Map([
    ...['console', 'shell', 'shell-session', 'shellsession', 'terminal'].map((name) => [name, 'bash'] as const),
    ...['default', 'no-highlight', 'nohighlight', 'none', 'plain', 'plaintext', 'txt', 'undefined'].map((name) => [name, 'text'] as const),
    ['html-basic', 'html'],
    ['python3', 'python'],
])

const TOOL_LABEL_PATTERN = /use a different browser|copy to clipboard|copy code|copied!?|copy|loading|코드 복사|복사|コピー/gi
const FILENAME_PATTERN = /^(?:[\w@.-]+\/)*(?:[\w@-][\w@.-]*\.(\w{1,10})|Dockerfile|Makefile)$/
const LANGUAGE_EXTENSIONS = /^(?:c|cpp|cs|css|go|html|java|js|json|jsx|kt|lua|md|php|py|rb|rs|scss|sh|sql|swift|tf|toml|ts|tsx|vue|xml|yaml|yml)$/

const findCodeBlocks = (nodes: RootContent[], ancestors: Element[] = []): CodeBlock[] =>
    nodes.flatMap((node) => {
        if (node.type !== 'element') return []
        return node.tagName === 'pre' ? [{ block: node, ancestors }] : findCodeBlocks(node.children, [node, ...ancestors])
    })

const hasElement = (node: Element, isMatch: (element: Element) => boolean): boolean =>
    node.children.some((child) => child.type === 'element' && (isMatch(child) || hasElement(child, isMatch)))

const readTextAround = (node: ElementContent, block: Element): string => {
    if (node === block) return ' '
    return node.type === 'element' ? node.children.map((child) => readTextAround(child, block)).join(' ') : toString(node)
}

const readLabel = (frame: Element, block: Element) => readTextAround(frame, block).replace(/\s+/g, ' ').trim()

const findFrames = ({ block, ancestors }: CodeBlock) => {
    const outside = ancestors.findIndex(
        (parent) =>
            !FRAME_TAG_NAMES.includes(parent.tagName) ||
            readLabel(parent, block).length > MAX_LABEL_LENGTH ||
            hasElement(parent, (element) => FRAMELESS_TAG_NAMES.includes(element.tagName) || (element.tagName === 'pre' && element !== block)),
    )
    return outside < 0 ? ancestors : ancestors.slice(0, outside)
}

const readClassLanguages = (classNames: string[]) => {
    const brushIndex = classNames.indexOf(BRUSH_CLASS_NAME)
    const brush = brushIndex < 0 ? undefined : classNames[brushIndex + 1]?.replace(/;$/, '')
    return [...classNames.map((name) => name.match(LANGUAGE_CLASS_PATTERN)?.[1]), brush]
}

const readLanguages = ({ tagName, properties: { className, dataLang, dataLanguage, lang } }: Element) => {
    const isNatural = tagName !== 'pre' || NATURAL_LANGUAGE_PATTERN.test(String(lang))
    return [...readClassLanguages(Array.isArray(className) ? className.map(String) : []), dataLang, dataLanguage, isNatural ? undefined : lang]
}

const findLanguage = (elements: Element[]) => {
    const names = elements.flatMap(readLanguages).flatMap((name) => (typeof name === 'string' ? [name.toLowerCase()] : []))
    const language = names.find((name) => LANGUAGE_PATTERN.test(name))
    return language && (LANGUAGE_ALIASES.get(language) ?? language)
}

const wrapCode = (block: Element): Element => {
    const [code, ...others] = block.children.filter((child) => child.type === 'element' && child.tagName === 'code')
    if (code?.type === 'element' && others.length === 0) return code

    const children = block.children.map((child) => (child.type === 'element' && child.tagName === 'code' ? { ...child, tagName: 'div' } : child))
    return { type: 'element', tagName: 'code', properties: {}, children }
}

const removeLanguage = (label: string, names: (string | undefined)[]) =>
    names.some((name) => name?.toLowerCase() === label.toLowerCase()) ? '' : label

const normalizeBlock = (codeBlock: CodeBlock) => {
    const { block } = codeBlock
    const frames = findFrames(codeBlock)
    const code = wrapCode(block)
    const elements = [code, block, ...frames]
    const language = findLanguage(elements)

    const frame = frames.at(-1)
    const label = frame ? readLabel(frame, block).replace(TOOL_LABEL_PATTERN, ' ').trim() : ''
    const languageNames = [language, ...elements.flatMap(readLanguages).map((name) => (typeof name === 'string' ? name : undefined))]
    const filename = removeLanguage(label, languageNames)
    const extension = filename.match(FILENAME_PATTERN)
    if (frame && (!filename || extension)) frame.children = [block]
    if (extension) code.data = { position: {}, meta: `filename="${filename}"` }

    const fileLanguage = extension?.[1]?.toLowerCase()
    const shownLanguage = language ?? (fileLanguage && LANGUAGE_EXTENSIONS.test(fileLanguage) ? fileLanguage : undefined)
    code.properties = shownLanguage ? { className: [`language-${shownLanguage}`] } : {}
    block.children = [code]
}

/**
 * Reads the language and the file name of code from wherever other sites write them: class names and attributes of the block or of its frame, or a label above it.
 * The label goes into the head of the block, together with the texts of copy buttons, which would be left as a paragraph.
 */
export const rehypeNormalizeCode = () => (tree: Root) => findCodeBlocks(tree.children).forEach(normalizeBlock)
