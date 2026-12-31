import type { Element, ElementContent, Nodes, Root, RootContent } from 'hast'
import { toString } from 'hast-util-to-string'
import rehypeParse from 'rehype-parse'
import { unified } from 'unified'
import { type BodyMark, type BodyNode, createText, MARK_ORDER, TEXT_NODE } from '@entities/memo/transfer/body-node'
import { readCardQuote } from '@shared/lib/read-card-quote'
import { readText } from '@shared/memo/lib/read-text'

type HtmlOptions = {
    /** Gives the address that a link or a picture has in the app, or `null` for one that leads nowhere there. */
    resolve: (address: string) => string | null
    /** What stands for a file of an Evernote note, which has a tag and a name of its own. */
    getMedia?: (hash: string) => BodyNode | null
}

const SKIPPED: readonly string[] = ['head', 'script', 'style', 'title', 'meta', 'link', 'template', 'noscript', 'svg', 'colgroup', 'button', 'select']
const BLOCKS: readonly string[] = (
    'address article aside blockquote body center dd details div dl dt en-note fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr html ' +
    'iframe img li main nav ol p pre section summary table tbody td tfoot th thead tr ul video audio en-media'
).split(' ')
const HEADING = /^h([1-6])$/
const MARK_OF = new Map([
    ['strong', 'bold'],
    ['b', 'bold'],
    ['em', 'italic'],
    ['i', 'italic'],
    ['u', 'underline'],
    ['ins', 'underline'],
    ['s', 'strike'],
    ['del', 'strike'],
    ['strike', 'strike'],
    ['mark', 'highlight'],
    ['code', 'code'],
    ['kbd', 'code'],
])
const MARK_OF_STYLE: readonly (readonly [RegExp, string])[] = [
    [/font-weight:\s*(?:bold|[6-9]00)/i, 'bold'],
    [/font-style:\s*italic/i, 'italic'],
    [/text-decoration[^;]*underline/i, 'underline'],
    [/text-decoration[^;]*line-through/i, 'strike'],
]
const EVERNOTE_CODE = /-en-codeblock:\s*true/i
const EVERNOTE_TASKS = /--en-todo:\s*true/i
const EVERNOTE_CHECKED = /--en-checked:\s*true/i
const LANGUAGE = /^(?:lang|language)-(.+)$/
const LATEX = 'application/x-tex'
const COLUMN_COUNT = { MIN: 2, MAX: 5 } as const
const SPACES = /[ \t\r\n\f]+/g

const isElement = (node: Nodes | undefined): node is Element => node?.type === 'element'

const getProperty = ({ properties }: Element, name: string) => readText(properties[name])

const getClasses = ({ properties: { className } }: Element) => (Array.isArray(className) ? className.map(String) : [])

const hasClass = (element: Element, name: string) => getClasses(element).includes(name)

const listElements = (nodes: readonly Nodes[]) => nodes.filter(isElement)

const findIn = (node: Nodes, isWanted: (element: Element) => boolean): Element | null => {
    if (isElement(node) && isWanted(node)) return node
    for (const child of 'children' in node ? node.children : []) {
        const found = findIn(child, isWanted)
        if (found !== null) return found
    }
    return null
}

const paragraph = (content: readonly BodyNode[] = []): BodyNode => ({ type: 'paragraph', content })

const addMark = (marks: readonly BodyMark[], added: BodyMark) =>
    marks.some(({ type }) => type === added.type)
        ? marks
        : [...marks, added].sort((left, right) => MARK_ORDER.indexOf(left.type) - MARK_ORDER.indexOf(right.type))

/** Leaves one space between words and none at the ends of a line, as browsers show it. */
const tidyLine = (line: readonly BodyNode[]) => {
    const tidied = line.reduce<BodyNode[]>((all, node) => {
        if (node.type !== TEXT_NODE) return [...all, node]
        const last = all.at(-1)
        const endsWithSpace = last === undefined || last.type === 'hardBreak' || (last.text?.endsWith(' ') ?? false)
        const text = (node.text ?? '').replace(SPACES, ' ')
        const kept = endsWithSpace ? text.replace(/^ /, '') : text
        return kept === '' ? all : [...all, { ...node, text: kept }]
    }, [])
    const trimEnd = (nodes: readonly BodyNode[]): readonly BodyNode[] => {
        const last = nodes.at(-1)
        if (last?.type === 'hardBreak') return trimEnd(nodes.slice(0, -1))
        if (last?.type !== TEXT_NODE || !last.text?.endsWith(' ')) return nodes
        const text = last.text.trimEnd()
        return text === '' ? trimEnd(nodes.slice(0, -1)) : [...nodes.slice(0, -1), { ...last, text }]
    }
    return trimEnd(tidied)
}

const isBlock = (node: Nodes): boolean => {
    if (!isElement(node)) return false
    if (BLOCKS.includes(node.tagName)) return true
    return node.children.some(isBlock)
}

const readCode = (nodes: readonly ElementContent[]): string =>
    nodes
        .map((node) => {
            if (!isElement(node)) return node.type === 'text' ? node.value : ''
            if (node.tagName === 'br') return '\n'
            const code = readCode(node.children)
            return node.tagName === 'div' || node.tagName === 'p' ? `${code.replace(/\n$/, '')}\n` : code
        })
        .join('')

/** Reads a page of the web, or of another application, as the blocks of a memo. What a memo has no block for stays there as text. */
export const readHtml = (root: Root | Element, { resolve, getMedia = () => null }: HtmlOptions): readonly BodyNode[] => {
    const readInline = (nodes: readonly Nodes[], marks: readonly BodyMark[] = []): readonly BodyNode[] =>
        nodes.flatMap((node): readonly BodyNode[] => {
            if (node.type === 'text') return node.value === '' ? [] : [createText(node.value, marks)]
            if (!isElement(node) || SKIPPED.includes(node.tagName)) return []
            if (node.tagName === 'br') return [{ type: 'hardBreak' }]
            const latex = hasClass(node, 'katex') || node.tagName === 'math' ? readLatex(node) : null
            if (latex !== null) return [{ type: 'inlineMath', attrs: { latex } }]
            if (node.tagName === 'a') {
                const address = getProperty(node, 'href') === '' ? null : resolve(getProperty(node, 'href'))
                return readInline(node.children, address === null ? marks : addMark(marks, { type: 'link', href: address }))
            }
            const style = getProperty(node, 'style')
            const added = [MARK_OF.get(node.tagName), ...MARK_OF_STYLE.map(([pattern, mark]) => (pattern.test(style) ? mark : undefined))]
            return readInline(
                node.children,
                added.reduce((all, type) => (type === undefined ? all : addMark(all, { type })), marks),
            )
        })

    const readLatex = (node: Element) => {
        const source = findIn(node, ({ tagName, properties }) => tagName === 'annotation' && properties.encoding === LATEX)
        return source === null ? null : toString(source).trim()
    }

    const readLine = (nodes: readonly Nodes[]) => tidyLine(readInline(nodes))

    const readPicture = (element: Element, caption = getProperty(element, 'alt')): readonly BodyNode[] => {
        const address = getProperty(element, 'src') === '' ? null : resolve(getProperty(element, 'src'))
        return address === null ? [] : [{ type: 'image', attrs: { url: address, caption } }]
    }

    const readLinkOf = (element: Element): readonly BodyNode[] => {
        const source = getProperty(element, 'src') || getProperty(listElements(element.children)[0] ?? element, 'src')
        const address = source === '' ? null : resolve(source)
        return address === null ? [] : [paragraph([createText(source, [{ type: 'link', href: address }])])]
    }

    const readItem = (item: Element, isTask: boolean): BodyNode => {
        const box = findIn(item, ({ tagName, properties }) => tagName === 'input' && properties.type === 'checkbox')
        const isChecked = box?.properties.checked === true || findIn(item, (one) => hasClass(one, 'checkbox-on')) !== null
        const blocks = readBlocks(item.children)
        const content = blocks[0]?.type === 'paragraph' ? blocks : [paragraph(), ...blocks]
        if (!isTask) return { type: 'listItem', content }
        return { type: 'taskItem', attrs: { checked: isChecked || EVERNOTE_CHECKED.test(getProperty(item, 'style')) }, content }
    }

    /** A list may have both kinds of items, but the editor has a list of its own for each. */
    const readList = (list: Element): readonly BodyNode[] => {
        const isTaskList = EVERNOTE_TASKS.test(getProperty(list, 'style')) || hasClass(list, 'to-do-list')
        const plainType = list.tagName === 'ol' ? 'orderedList' : 'bulletList'
        const start = Number(list.properties.start ?? 1)
        return listElements(list.children).reduce<BodyNode[]>((lists, element) => {
            const last = lists.at(-1)
            if (element.tagName === 'ul' || element.tagName === 'ol') {
                const items = last?.content ?? [{ type: 'listItem', content: [paragraph()] }]
                const item = items.at(-1) ?? paragraph()
                const nested = { ...item, content: [...(item.content ?? []), ...readList(element)] }
                return [...lists.slice(0, -1), { type: plainType, ...last, content: [...items.slice(0, -1), nested] }]
            }
            const [firstChild] = element.children.filter((child) => child.type !== 'text' || child.value.trim() !== '')
            const holder = isElement(firstChild) && ['p', 'label'].includes(firstChild.tagName) ? firstChild.children[0] : firstChild
            const isTask = isTaskList || (isElement(holder) && holder.tagName === 'input' && holder.properties.type === 'checkbox')
            const type = isTask ? 'taskList' : plainType
            const item = readItem(element, isTask)
            if (last?.type === type) return [...lists.slice(0, -1), { ...last, content: [...(last.content ?? []), item] }]
            return [...lists, { type, attrs: type === 'orderedList' && lists.length === 0 && start !== 1 ? { start } : {}, content: [item] }]
        }, [])
    }

    const readTable = (table: Element): readonly BodyNode[] => {
        const listRows = (element: Element): readonly Element[] =>
            listElements(element.children).flatMap((child) => (child.tagName === 'tr' ? [child] : listRows(child)))
        const rows = listRows(table).map((row) => ({
            type: 'tableRow',
            content: listElements(row.children).map((cell) => {
                const colspan = Number(cell.properties.colSpan ?? 1)
                return { type: cell.tagName === 'th' ? 'tableHeader' : 'tableCell', attrs: { colspan }, content: readBlocks(cell.children) }
            }),
        }))
        return rows.length === 0 ? [] : [{ type: 'table', content: rows }]
    }

    const readDetails = (details: Element): readonly BodyNode[] => {
        const summary = listElements(details.children).find(({ tagName }) => tagName === 'summary')
        const rest = details.children.filter((child) => child !== summary)
        return [
            {
                type: 'details',
                content: [
                    { type: 'detailsSummary', content: summary === undefined ? [] : readLine(summary.children) },
                    { type: 'detailsContent', content: readBlocks(rest) },
                ],
            },
        ]
    }

    const readCallout = (figure: Element): readonly BodyNode[] => {
        const icon = findIn(figure, (element) => hasClass(element, 'icon'))
        const [, ...parts] = listElements(figure.children)
        const content = readBlocks(icon === null ? figure.children : parts)
        return [{ type: 'callout', attrs: { icon: { value: icon === null ? '💡' : toString(icon).trim() || '💡' } }, content }]
    }

    /** A quote of a page of the web is the card of that page. With more than one line about it, it stays a quote around the card. */
    const readQuote = (quote: Element): BodyNode => {
        const card = readCardQuote(quote)
        const url = card === null ? null : resolve(card.url)
        if (card === null || url === null) return { type: 'blockquote', content: readBlocks(quote.children) }
        const [line, ...others] = card.rest
        const bookmark = { type: 'bookmark', attrs: { url, title: card.title === card.url ? null : card.title } }
        if (line === undefined) return bookmark
        if (others.length === 0 && line.tagName === 'p') return { ...bookmark, attrs: { ...bookmark.attrs, description: readHtmlText(line) } }
        return { type: 'blockquote', content: [bookmark, ...readBlocks(card.rest)] }
    }

    const readFigure = (figure: Element): readonly BodyNode[] => {
        if (hasClass(figure, 'callout')) return readCallout(figure)
        const latex = readLatex(figure)
        if (latex !== null) return [{ type: 'blockMath', attrs: { latex } }]
        const picture = findIn(figure, ({ tagName }) => tagName === 'img')
        const caption = findIn(figure, ({ tagName }) => tagName === 'figcaption')
        if (picture !== null && !hasClass(figure, 'bookmark') && findIn(figure, (element) => hasClass(element, 'bookmark')) === null)
            return readPicture(picture, caption === null ? getProperty(picture, 'alt') : toString(caption).trim())
        return readBlocks(figure.children)
    }

    const readColumns = (element: Element): readonly BodyNode[] => {
        const columns = listElements(element.children).map((column) => ({ type: 'column', content: readBlocks(column.children) }))
        const isFitting = columns.length >= COLUMN_COUNT.MIN && columns.length <= COLUMN_COUNT.MAX
        return isFitting ? [{ type: 'columnList', content: columns }] : columns.flatMap(({ content }) => content)
    }

    const readPre = (pre: Element): readonly BodyNode[] => {
        const code = readCode(pre.children).replace(/\n$/, '')
        const holder = listElements(pre.children)[0] ?? pre
        const language = [...getClasses(pre), ...getClasses(holder)].flatMap((name) => LANGUAGE.exec(name)?.[1] ?? [])[0] ?? ''
        return [{ type: 'codeBlock', attrs: { language }, content: code === '' ? [] : [createText(code)] }]
    }

    const readBlock = (element: Element): readonly BodyNode[] => {
        const { tagName, children } = element
        if (SKIPPED.includes(tagName)) return []
        const level = HEADING.exec(tagName)?.[1]
        if (level !== undefined) return [{ type: 'heading', attrs: { level: Number(level) }, content: readLine(children) }]
        switch (tagName) {
            case 'hr':
                return [{ type: 'horizontalRule' }]
            case 'img':
                return readPicture(element)
            case 'pre':
                return readPre(element)
            case 'ul':
            case 'ol':
                return readList(element)
            case 'li':
                return [{ type: 'bulletList', content: [readItem(element, false)] }]
            case 'table':
                return readTable(element)
            case 'blockquote':
                return [readQuote(element)]
            case 'details':
                return readDetails(element)
            case 'figure':
                return readFigure(element)
            case 'iframe':
            case 'video':
            case 'audio':
                return readLinkOf(element)
            case 'en-media': {
                const media = getMedia(getProperty(element, 'hash'))
                return media === null ? [] : [media]
            }
            default:
                if (EVERNOTE_CODE.test(getProperty(element, 'style'))) return readPre(element)
                return hasClass(element, 'column-list') ? readColumns(element) : readBlocks(children)
        }
    }

    /** Evernote has a sign in the line for each task, and no list. */
    const readTaskLine = (line: readonly Nodes[]): readonly BodyNode[] | null => {
        const [first, ...rest] = line.filter((node) => node.type !== 'text' || node.value.trim() !== '')
        if (!isElement(first) || first.tagName !== 'en-todo') return null
        const checked = getProperty(first, 'checked') === 'true'
        const content = [paragraph(readLine([...first.children, ...rest]))]
        return [{ type: 'taskList', content: [{ type: 'taskItem', attrs: { checked }, content }] }]
    }

    const readRun = (run: readonly Nodes[]): readonly BodyNode[] => {
        const tasks = readTaskLine(run)
        if (tasks !== null) return tasks
        const line = readLine(run)
        return line.length === 0 ? [] : [paragraph(line)]
    }

    const joinTasks = (blocks: readonly BodyNode[]) =>
        blocks.reduce<BodyNode[]>((all, block) => {
            const last = all.at(-1)
            if (block.type !== 'taskList' || last?.type !== 'taskList') return [...all, block]
            return [...all.slice(0, -1), { ...last, content: [...(last.content ?? []), ...(block.content ?? [])] }]
        }, [])

    /** What stands in a line together becomes a paragraph, and every block one of its own. */
    const readBlocks = (nodes: readonly Nodes[]): readonly BodyNode[] => {
        const { blocks, run } = nodes.reduce<{ blocks: BodyNode[]; run: Nodes[] }>(
            (parts, node) => {
                if (!isElement(node) || !isBlock(node)) return { ...parts, run: [...parts.run, node] }
                return { blocks: [...parts.blocks, ...readRun(parts.run), ...readBlock(node)], run: [] }
            },
            { blocks: [], run: [] },
        )
        return joinTasks([...blocks, ...readRun(run)])
    }

    return root.type === 'root' ? readBlocks(root.children satisfies readonly RootContent[]) : readBlocks(root.children)
}

export const parseHtml = (html: string) => unified().use(rehypeParse, { fragment: false }).parse(html)

/** Finds the first element that `isWanted`, from the top down. */
export const findElement = (root: Root, isWanted: (element: Element) => boolean) => findIn(root, isWanted)

export const hasHtmlClass = hasClass
export const readHtmlText = (element: Element) => toString(element).replace(SPACES, ' ').trim()
