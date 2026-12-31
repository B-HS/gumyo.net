import { readAiBlock } from '@entities/memo/body/ai-block'
import { type BodyMark, type BodyNode, readTextAttribute, TEXT_NODE } from '@entities/memo/transfer/body-node'
import { CARD_LINK_TITLE } from '@shared/constants/card-link-title'
import { createPlaceHref } from '@shared/memo/constants/map'
import { FILE_PATH, PAGE_PATH } from '@shared/memo/constants/site'

type MarkdownOptions = {
    /** What a link to another memo says. */
    getTitle?: (pageId: string) => string | null
}

const UNKNOWN_PAGE = '페이지'
const MIN_FENCE = 3
const MAX_LEVEL = 6
const LIST_TYPES: readonly string[] = ['bulletList', 'orderedList', 'taskList']
const INLINE_TYPES: readonly string[] = [TEXT_NODE, 'hardBreak', 'inlineMath', 'tag', 'dateMention', 'pageMention']
/** Tags of blocks that Markdown has no signs for. The hub reads them again. */
const BLOCK_TAG = new Map([
    ['columnList', 'columns'],
    ['column', 'column'],
    ['tabList', 'tabs'],
    ['tab', 'tab'],
    ['syncedBlock', 'synced'],
])
const MARK_SIGNS = new Map([
    ['bold', ['**', '**']],
    ['italic', ['*', '*']],
    ['strike', ['~~', '~~']],
    ['underline', ['<u>', '</u>']],
    ['highlight', ['<mark>', '</mark>']],
])
const TAG_NAME = /^(?=.*[\p{L}_])[\p{L}\p{N}_/-]+/u

export const isInlineNode = ({ type }: BodyNode) => INLINE_TYPES.includes(type)

const countLongest = (text: string, sign: string) => Math.max(0, ...Array.from(text.matchAll(new RegExp(`${sign}+`, 'g')), ([run]) => run.length))

const isWordLetter = (letter: string) => /[\p{L}\p{N}]/u.test(letter)

const isSpecial = (letter: string, before: string, after: string, rest: string) => {
    if ('\\`*[]<$'.includes(letter)) return true
    const isInWord = isWordLetter(before) && isWordLetter(after)
    if (letter === '_') return !isInWord
    if (letter === '~') return !isInWord && !(before === ' ' && after === ' ')
    return letter === '#' && /\s/.test(before) && TAG_NAME.test(rest)
}

/** A line that begins like a heading or a list would become one. */
const escapeBeginning = (text: string) => {
    const [word = ''] = text.split(' ', 1)
    if (/^\d+[.)]$/.test(word)) return `${word.slice(0, -1)}\\${text.slice(word.length - 1)}`
    return /^(?:[-+]|>.*|#+|-{3,})$/.test(word) ? `\\${text}` : text
}

/** Puts a backslash before letters that would mean something else otherwise. */
export const escapeMarkdown = (text: string) => {
    const letters = [...text]
    return escapeBeginning(
        letters
            .map((letter, index) => {
                const rest = letter === '#' ? letters.slice(index + 1).join('') : ''
                return isSpecial(letter, letters[index - 1] ?? ' ', letters[index + 1] ?? ' ', rest) ? `\\${letter}` : letter
            })
            .join(''),
    )
}

/** An address with spaces or brackets needs brackets of its own. */
export const writeAddress = (address: string) =>
    /[\s()<>]/.test(address) ? `<${address.replaceAll('<', '%3C').replaceAll('>', '%3E').replaceAll('\n', '')}>` : address

const joinWords = (text: string) => text.split(/\s+/).filter(Boolean).join(' ')

const quoteAttribute = (text: string) =>
    text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', ' ')

const writeCode = (text: string) => {
    const fence = '`'.repeat(countLongest(text, '`') + 1)
    const space = text.startsWith('`') || text.endsWith('`') ? ' ' : ''
    return `${fence}${space}${text}${space}${fence}`
}

const putBefore = (text: string, first: string, rest: string) => {
    const lines = text.split('\n').map((line, index) => {
        const start = index === 0 ? first : rest
        return `${line === '' ? start.trimEnd() : start}${line}`
    })
    return lines.join('\n')
}

const openMark = ({ type }: BodyMark) => (type === 'link' ? '[' : (MARK_SIGNS.get(type)?.[0] ?? ''))

const closeMark = ({ type, href = '' }: BodyMark) => (type === 'link' ? `](${writeAddress(href)})` : (MARK_SIGNS.get(type)?.[1] ?? ''))

const isSameMark = (left: BodyMark | undefined, right: BodyMark | undefined) => left?.type === right?.type && left?.href === right?.href

/** Writes a text in the same way as the hub does. */
export const writeMarkdown = (nodes: readonly BodyNode[], { getTitle = () => null }: MarkdownOptions = {}) => {
    const writePageLink = (node: BodyNode) => {
        const pageId = readTextAttribute(node, 'pageId') || readTextAttribute(node, 'sourcePageId')
        if (pageId === '') return ''
        const blockId = readTextAttribute(node, 'blockId') || readTextAttribute(node, 'sourceBlockId')
        return `[${escapeMarkdown(getTitle(pageId) || UNKNOWN_PAGE)}](${PAGE_PATH}${pageId}${blockId === '' ? '' : `#${blockId}`})`
    }

    const writeInlineNode = (node: BodyNode) => {
        if (node.type === 'hardBreak') return '\\\n'
        if (node.type === 'inlineMath') return `$${readTextAttribute(node, 'latex')}$`
        if (node.type === 'tag') return `#${readTextAttribute(node, 'name')}`
        if (node.type === 'pageMention') return writePageLink(node)
        return [readTextAttribute(node, 'from'), readTextAttribute(node, 'to')].filter(Boolean).join(' ~ ')
    }

    const writeInline = (parts: readonly BodyNode[]) => {
        const line: { text: string; open: BodyMark[] } = { text: '', open: [] }
        /** Closes marks from the inside. Spaces at the end go behind them. */
        const closeTo = (count: number) => {
            if (line.open.length <= count) return
            const text = line.text.replace(/ +$/, '')
            const spaces = line.text.slice(text.length)
            line.text = `${text}${line.open.splice(count).reverse().map(closeMark).join('')}${spaces}`
        }
        parts.forEach((node) => {
            const marks = node.marks ?? []
            const firstOther = line.open.findIndex((mark, index) => !isSameMark(mark, marks[index]))
            const sharedCount = firstOther === -1 ? line.open.length : firstOther
            closeTo(sharedCount)
            if (node.type !== TEXT_NODE) {
                line.text += writeInlineNode(node)
                return
            }
            const text = node.text ?? ''
            const trimmed = text.trimStart()
            line.text += text.slice(0, text.length - trimmed.length)
            if (trimmed === '') return
            marks.slice(sharedCount).forEach((mark) => {
                line.text += openMark(mark)
                line.open.push(mark)
            })
            line.text += marks.some(({ type }) => type === 'code') ? writeCode(trimmed) : escapeMarkdown(trimmed)
        })
        closeTo(0)
        return line.text
    }

    const writeBlocks = (blocks: readonly BodyNode[] = []): string => blocks.map(writeBlock).filter(Boolean).join('\n\n')

    const writeList = ({ type, attrs, content = [] }: BodyNode) => {
        const isLoose = content.some((item) => (item.content ?? []).filter((child) => child.type === 'paragraph').length > 1)
        const start = typeof attrs?.start === 'number' ? attrs.start : 1
        const items = content.map((item, index) => {
            const sign = type === 'orderedList' ? `${start + index}. ` : '- '
            const box = item.attrs?.checked === true ? '[x] ' : '[ ] '
            const [first, ...rest] = item.content ?? []
            const text = rest.reduce(
                (whole, child, place) => {
                    const isTight = !isLoose && rest.slice(0, place + 1).every((one) => LIST_TYPES.includes(one.type))
                    return `${whole}${isTight ? '\n' : '\n\n'}${writeBlock(child)}`
                },
                first === undefined ? '' : writeBlock(first),
            )
            return putBefore(text, `${sign}${type === 'taskList' ? box : ''}`, ' '.repeat(sign.length))
        })
        return items.join(isLoose ? '\n\n' : '\n')
    }

    const writeCells = ({ content = [] }: BodyNode) =>
        content.flatMap((cell) => {
            const text = writeBlocks(cell.content).replaceAll('\\\n', '<br>').replaceAll('\n\n', '<br>').replaceAll('\n', '<br>')
            const width = typeof cell.attrs?.colspan === 'number' ? cell.attrs.colspan : 1
            return [text.replaceAll('|', '\\|'), ...Array.from({ length: Math.max(0, width - 1) }, () => '')]
        })

    const writeTable = ({ content = [] }: BodyNode) => {
        const rows = content.map(writeCells)
        const width = Math.max(0, ...rows.map(({ length }) => length))
        if (width === 0) return ''
        const lines = rows.map((row) => `${Array.from({ length: width }, (_, column) => `| ${row[column] ?? ''} `).join('')}|`)
        return [lines[0], `${'| --- '.repeat(width)}|`, ...lines.slice(1)].join('\n')
    }

    /** Only pictures have a sign of their own, and the others are links. */
    const writeMedia = (node: BodyNode) => {
        const fileId = readTextAttribute(node, 'fileId')
        const address = fileId === '' ? readTextAttribute(node, 'url') : `${FILE_PATH}${fileId}`
        if (address === '') return ''
        const isPicture = node.type === 'image' || node.type === 'drawing'
        const name = ['caption', 'name', 'title'].map((attribute) => readTextAttribute(node, attribute)).find(Boolean) ?? ''
        const label = joinWords(name) || (isPicture ? '' : address)
        return `${isPicture ? '!' : ''}[${escapeMarkdown(label)}](${writeAddress(address)})`
    }

    /** A page of the web with what it says about itself. */
    const writeCard = (node: BodyNode) => {
        const url = readTextAttribute(node, 'url')
        if (url === '') return ''
        const [title, description] = ['title', 'description'].map((name) => joinWords(readTextAttribute(node, name)))
        const link = `[${escapeMarkdown(title || url)}](${writeAddress(url)} "${CARD_LINK_TITLE}")`
        return putBefore(description ? `${link}\n\n${escapeMarkdown(description)}` : link, '> ', '> ')
    }

    const writeMap = (node: BodyNode) => {
        const placeId = readTextAttribute(node, 'placeId')
        if (placeId !== '') {
            const address = createPlaceHref(placeId)
            return `[${escapeMarkdown(readTextAttribute(node, 'name') || address)}](${address})`
        }
        const { latitude, longitude } = node.attrs ?? {}
        if (typeof latitude !== 'number' || typeof longitude !== 'number') return ''
        const position = `${latitude},${longitude}`
        return `[${escapeMarkdown(readTextAttribute(node, 'name') || position)}](geo:${position})`
    }

    const writeTagged = (node: BodyNode) => {
        const tag = BLOCK_TAG.get(node.type) ?? ''
        const { title, width } = node.attrs ?? {}
        const titleText = node.type === 'tab' && typeof title === 'string' ? ` title="${quoteAttribute(title)}"` : ''
        const widthText = node.type === 'column' && typeof width === 'number' ? ` width="${width}"` : ''
        return `<${tag}${titleText}${widthText}>\n\n${writeBlocks(node.content)}\n\n</${tag}>`
    }

    const writeCallout = (node: BodyNode) => {
        const icon = node.attrs?.icon
        const sign = typeof icon === 'object' && icon !== null && 'value' in icon && typeof icon.value === 'string' ? `${icon.value} ` : ''
        return putBefore(`${sign}${writeBlocks(node.content)}`, '> ', '> ')
    }

    const writeCodeBlock = (node: BodyNode) => {
        const code = (node.content ?? []).map(({ text = '' }) => text).join('')
        const fence = '`'.repeat(Math.max(MIN_FENCE, countLongest(code, '`') + 1))
        return `${fence}${readTextAttribute(node, 'language')}\n${code}\n${fence}`
    }

    const writeDetails = ({ content = [] }: BodyNode) => {
        const [summary, ...rest] = content
        const inside = rest.map((part) => writeBlocks(part.content)).join('\n\n')
        return `<details>\n<summary>${writeInline(summary?.content ?? [])}</summary>\n\n${inside}\n\n</details>`
    }

    const writeHeading = (node: BodyNode) => {
        const level = typeof node.attrs?.level === 'number' ? Math.min(MAX_LEVEL, Math.max(1, node.attrs.level)) : 1
        const line = writeInline(node.content ?? [])
        return `${'#'.repeat(level)} ${line.replaceAll('\\\n', ' ').replaceAll('\n', ' ')}`
    }

    const writeBlock = (node: BodyNode): string => {
        const content = node.content ?? []
        switch (node.type) {
            case 'heading':
                return writeHeading(node)
            case 'blockquote':
                return putBefore(writeBlocks(content), '> ', '> ')
            case 'callout':
                return writeCallout(node)
            case 'horizontalRule':
                return '---'
            case 'codeBlock':
                return writeCodeBlock(node)
            case 'blockMath':
                return `$$\n${readTextAttribute(node, 'latex')}\n$$`
            case 'bulletList':
            case 'orderedList':
            case 'taskList':
                return writeList(node)
            case 'details':
                return writeDetails(node)
            case 'table':
                return writeTable(node)
            case 'childPage':
            case 'pageLink':
                return writePageLink(node)
            case 'image':
            case 'video':
            case 'audio':
            case 'file':
            case 'drawing':
            case 'embed':
                return writeMedia(node)
            case 'bookmark':
                return writeCard(node)
            case 'map':
                return writeMap(node)
            case 'syncedBlock':
                return content.length === 0 ? writePageLink(node) : writeTagged(node)
            case 'columnList':
            case 'column':
            case 'tabList':
            case 'tab':
                return writeTagged(node)
            case 'tableOfContents':
            case 'breadcrumb':
                return ''
            case 'unsupported':
                return readAiBlock(node.attrs ?? {})?.answer.trim() ?? ''
            default:
                return content.some(isInlineNode) ? writeInline(content) : writeBlocks(content)
        }
    }

    const text = writeBlocks(nodes)
    return text === '' ? '' : `${text}\n`
}
