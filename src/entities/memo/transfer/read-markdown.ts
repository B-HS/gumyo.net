import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { type BodyNode, createText } from '@entities/memo/transfer/body-node'
import { parseHtml, readHtml } from '@entities/memo/transfer/read-html'
import { writeMarkdown } from '@entities/memo/transfer/write-markdown'
import { escapeMarkdown, writeAddress } from '@shared/lib/escape-markdown'

type LinkOptions = {
    /** Gives the address that a link or a picture has in its new place, or `null` for one that leads nowhere there. */
    resolve: (address: string) => string | null
    /** Whether a picture is behind the new address. Other files get a link. */
    isPicture: (address: string) => boolean
}

type MarkdownFacts = { title: string | null; tags: readonly string[]; createdAt: string | null; updatedAt: string | null; body: string }

const parser = unified().use(remarkParse).use(remarkGfm)

type MarkdownRoot = ReturnType<typeof parser.parse>
type MarkdownNode = MarkdownRoot | MarkdownRoot['children'][number]
type Edit = { start: number; end: number; text: string }

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
const FACT = /^([\w-]+):[ \t]*(.*)$/
const LIST_LINE = /^[ \t]*-[ \t]+(.+)$/
const TITLE_LINE = /^\s*#[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*(?:\r?\n|$)/
const NOTION_ASIDE = /^<aside>[ \t]*\n([\s\S]*?)\n?<\/aside>[ \t]*$/gm
/** Tags that the hub reads. The others would stand in the text as letters. */
const KNOWN_LINE_TAG = /^<\/?(?:u|mark|br)\s*\/?>$/i
const KNOWN_BLOCK_TAG = /^<\/?(?:columns|column|tabs|tab|synced)[\s>]/
const DETAILS = /<\/?(?:details|summary)[\s>]/i
const PICTURE_TAG = /^<img\s/i
const FORBIDDEN_IN_TAG = /[^\p{L}\p{N}_/-]+/gu

const unquote = (value: string) => value.trim().replace(/^(["'])(.*)\1$/, '$2')

const readList = (value: string) =>
    value
        .replace(/^\[(.*)\]$/, '$1')
        .split(',')
        .map(unquote)
        .filter(Boolean)

const readDate = (value: string | undefined) => {
    const date = new Date(unquote(value ?? ''))
    return value === undefined || Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const readFrontMatter = (text: string) => {
    const place = { name: '' }
    const facts = new Map<string, string>()
    text.split(/\r?\n/).forEach((line) => {
        const item = LIST_LINE.exec(line)?.[1]
        if (item !== undefined && place.name !== '') {
            facts.set(place.name, [facts.get(place.name), item].filter(Boolean).join(', '))
            return
        }
        const [, name = '', value = ''] = FACT.exec(line) ?? []
        if (name === '') return
        place.name = name.toLowerCase()
        facts.set(place.name, value)
    })
    return facts
}

/** Gives a tag the letters that tags have. */
export const createTagName = (name: string) =>
    name
        .replace(/^#/, '')
        .trim()
        .replace(FORBIDDEN_IN_TAG, '-')
        .replace(/^-+|-+$/g, '')

/** Writes the tags of another application below the text. */
export const addTags = (markdown: string, tags: readonly string[]) => {
    const line = [...new Set(tags.map(createTagName).filter(Boolean))].map((tag) => `#${tag}`).join(' ')
    return [markdown.trimEnd(), line].filter(Boolean).join('\n\n')
}

const readPlainLine = (line: string) =>
    line
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/(\*\*|__|~~|`)(.+?)\1/g, '$2')
        .replace(/\\([\\`*_[\]<>$#~!()+.-])/g, '$1')
        .trim()

/** Takes from the beginning of a file what the app keeps elsewhere: its title, tags and dates. */
export const readMarkdownFacts = (file: string): MarkdownFacts => {
    const text = file.replace(/^\u{feff}/u, '')
    const front = FRONT_MATTER.exec(text)
    const facts = readFrontMatter(front?.[1] ?? '')
    const rest = front === null ? text : text.slice(front[0].length)
    const line = TITLE_LINE.exec(rest)
    const named = unquote(facts.get('title') ?? '')
    const heading = line?.[1] === undefined ? '' : readPlainLine(line[1])
    const hasTitleLine = heading !== '' && (named === '' || named === heading)
    return {
        title: named || heading || null,
        tags: readList(facts.get('tags') ?? facts.get('tag') ?? ''),
        createdAt: readDate(facts.get('created') ?? facts.get('date')),
        updatedAt: readDate(facts.get('updated') ?? facts.get('modified')),
        body: (hasTitleLine ? rest.slice(line?.[0].length) : rest).replace(/^\s*\n/, ''),
    }
}

const splitDetails = (html: string) =>
    html
        .replace(/\s*<(\/?)details(?:\s[^>]*)?>\s*/gi, '\n\n<$1details>\n')
        .replace(/\s*<summary(?:\s[^>]*)?>([\s\S]*?)<\/summary>\s*/gi, (_, summary: string) => {
            const line = summary
                .replace(/<[^>]+>/g, '')
                .replace(/\s+/g, ' ')
                .trim()
            return `\n<summary>${line}</summary>\n\n`
        })
        .trim()

/** Moves the links and pictures of a text to their new addresses, and turns tags that the app does not know into Markdown. */
export const moveMarkdown = (markdown: string, { resolve, isPicture }: LinkOptions) => {
    const source = markdown.replaceAll('\r\n', '\n').replace(NOTION_ASIDE, (_, inside: string) =>
        inside
            .trim()
            .split('\n')
            .map((line) => `> ${line}`.trimEnd())
            .join('\n'),
    )
    const edits: Edit[] = []

    const writePicture = (address: string, label: string) => {
        const moved = resolve(address)
        if (moved === null) return label
        if (isPicture(moved)) return `![${label}](${writeAddress(moved)})`
        return `[${label || moved}](${writeAddress(moved)})`
    }

    const readLineTag = (html: string) => {
        if (KNOWN_LINE_TAG.test(html)) return null
        if (!PICTURE_TAG.test(html)) return ''
        const nodes = readHtml(parseHtml(html), { resolve: (address) => address })
        return nodes.map(({ attrs }) => writePicture(String(attrs?.url ?? ''), escapeMarkdown(String(attrs?.caption ?? '')))).join('')
    }

    const readBlockTag = (html: string) => {
        if (KNOWN_BLOCK_TAG.test(html)) return null
        if (DETAILS.test(html)) return splitDetails(html)
        return writeMarkdown(readHtml(parseHtml(html), { resolve })).trimEnd()
    }

    const visit = (node: MarkdownNode, isInLine: boolean): void => {
        const start = node.position?.start.offset ?? 0
        const end = node.position?.end.offset ?? 0
        const add = (text: string, from = start, to = end) => edits.push({ start: from, end: to, text })
        if (node.type === 'html') {
            const text = isInLine ? readLineTag(node.value) : readBlockTag(node.value)
            if (text !== null && text !== node.value) add(text)
            return
        }
        if (node.type === 'image') {
            add(writePicture(node.url, escapeMarkdown(node.alt ?? '')))
            return
        }
        if (node.type === 'definition') {
            const moved = resolve(node.url)
            if (moved !== node.url) add(`[${node.label ?? node.identifier}]: ${writeAddress(moved ?? '#')}`)
            return
        }
        if (node.type === 'link') {
            const moved = resolve(node.url)
            const inside = node.children.at(-1)?.position?.end.offset ?? start + 1
            if (moved !== node.url && source[start] === '[') {
                if (moved === null) add('', start, start + 1)
                add(moved === null ? '' : `](${writeAddress(moved)})`, inside, end)
            }
        }
        if (!('children' in node)) return
        const areInLine = node.type === 'paragraph' || node.type === 'heading' || node.type === 'tableCell' || isInLine
        const children: readonly MarkdownNode[] = node.children
        children.forEach((child) => visit(child, areInLine))
    }

    visit(parser.parse(source), false)
    return edits
        .sort((left, right) => right.start - left.start || right.end - left.end)
        .reduce((text, edit) => `${text.slice(0, edit.start)}${edit.text}${text.slice(edit.end)}`, source)
}

/** Keeps every line of a plain text where it is. */
export const writePlainText = (text: string) => {
    const paragraphs = text
        .replace(/^\u{feff}/u, '')
        .replaceAll('\r\n', '\n')
        .split(/\n[ \t]*\n+/)
        .map((part) => part.split('\n').filter((line, index, lines) => line.trim() !== '' || (index > 0 && index < lines.length - 1)))
        .filter((lines) => lines.length > 0)
        .map((lines): BodyNode => ({
            type: 'paragraph',
            content: lines.flatMap((line, index) => (index === 0 ? [createText(line)] : [{ type: 'hardBreak' }, createText(line)])),
        }))
    return writeMarkdown(paragraphs)
}
