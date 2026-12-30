import { type BodyMark, type BodyNode, createText, TEXT_NODE } from '@entities/memo/transfer/body-node'
import { findXmlElements, getXmlElement, isXmlElement, listXmlElements, readXml, readXmlText, type XmlElement } from '@shared/lib/read-xml'

export type DocxParts = {
    document: string
    /** Where the links and the pictures of the text lead. */
    relations: string | null
    styles: string | null
    numbering: string | null
    footnotes: string | null
    /** Who wrote it and when. */
    facts: string | null
}

type DocxOptions = {
    /** Gives the address that a picture of the file has in the app, or `null` for one that the app cannot show. */
    getPicture: (target: string) => string | null
}

type DocxStyle = { name: string; level: number | null; list: { numberingId: string; level: number } | null; basedOn: string | null }
type ListLevel = { isOrdered: boolean; start: number }
type ListLine = { level: number; isOrdered: boolean; start: number; checked: boolean | null; content: readonly BodyNode[] }
type Piece = BodyNode | { type: 'list-line'; line: ListLine }

const OFF: readonly string[] = ['0', 'false', 'off', 'none']
const HEADING_NAME = /^heading ([1-9])$/i
/** The styles of Word for deeper lists have lists of their own. */
const LIST_NAME = /^list (?:bullet|number|paragraph)? ?([2-9])$/
const MAX_HEADING = 6
const BODY_LEVEL = 9
const MARK_OF = [
    ['w:b', 'bold'],
    ['w:i', 'italic'],
    ['w:strike', 'strike'],
    ['w:dstrike', 'strike'],
    ['w:u', 'underline'],
    ['w:highlight', 'highlight'],
] as const
const MARK_ORDER = ['link', 'bold', 'italic', 'strike', 'underline', 'highlight']
/** Wrappers that say nothing about the text in them. */
const WRAPPERS: readonly string[] = [
    'w:ins',
    'w:moveTo',
    'w:smartTag',
    'w:customXml',
    'w:sdt',
    'w:sdtContent',
    'w:fldSimple',
    'mc:AlternateContent',
    'mc:Choice',
    'w:dir',
    'w:bdo',
]
const BOX = /^\s*([☐☑☒])\s*/
const EMPTY_BOX = '☐'

const getValue = (element: XmlElement | undefined) => element?.attributes['w:val']

const isOn = (element: XmlElement | undefined) => element !== undefined && !OFF.includes(getValue(element) ?? '1')

const paragraph = (content: readonly BodyNode[] = []): BodyNode => ({ type: 'paragraph', content })

const isBlank = (nodes: readonly BodyNode[]) => nodes.every(({ type, text = '' }) => type === TEXT_NODE && text.trim() === '')

const readRelations = (xml: string | null) =>
    new Map(
        listXmlElements(xml === null ? null : readXml(xml)).map(({ attributes }) => [
            attributes.Id ?? '',
            { target: attributes.Target ?? '', isOutside: attributes.TargetMode === 'External' },
        ]),
    )

const readListPlace = (properties: XmlElement | undefined) => {
    const place = getXmlElement(properties, 'w:numPr')
    const numberingId = getValue(getXmlElement(place, 'w:numId'))
    return numberingId === undefined ? null : { numberingId, level: Number(getValue(getXmlElement(place, 'w:ilvl')) ?? 0) }
}

const readStyles = (xml: string | null) =>
    new Map(
        listXmlElements(xml === null ? null : readXml(xml), 'w:style').map((style): [string, DocxStyle] => {
            const name = getValue(getXmlElement(style, 'w:name')) ?? ''
            const properties = getXmlElement(style, 'w:pPr')
            const outline = Number(getValue(getXmlElement(properties, 'w:outlineLvl')) ?? BODY_LEVEL)
            const level = Number(HEADING_NAME.exec(name)?.[1] ?? outline + 1)
            return [
                style.attributes['w:styleId'] ?? '',
                {
                    name: name.toLowerCase(),
                    level: level > BODY_LEVEL ? null : level,
                    list: readListPlace(properties),
                    basedOn: getValue(getXmlElement(style, 'w:basedOn')) ?? null,
                },
            ]
        }),
    )

const readNumbering = (xml: string | null) => {
    const root = xml === null ? null : readXml(xml)
    const kinds = new Map(
        listXmlElements(root, 'w:abstractNum').map((kind) => [
            kind.attributes['w:abstractNumId'] ?? '',
            listXmlElements(kind, 'w:lvl').map((level): ListLevel => ({
                isOrdered: !['bullet', 'none'].includes(getValue(getXmlElement(level, 'w:numFmt')) ?? 'bullet'),
                start: Number(getValue(getXmlElement(level, 'w:start')) ?? 1),
            })),
        ]),
    )
    return new Map(
        listXmlElements(root, 'w:num').map((number) => [
            number.attributes['w:numId'] ?? '',
            kinds.get(getValue(getXmlElement(number, 'w:abstractNumId')) ?? '') ?? [],
        ]),
    )
}

/** Puts the lines of a list into each other by their level. */
const nestList = (lines: readonly ListLine[]): readonly BodyNode[] => {
    const [first] = lines
    if (first === undefined) return []
    const top = Math.min(...lines.map(({ level }) => level))
    const items = lines.reduce<{ line: ListLine; below: ListLine[] }[]>((all, line) => {
        const last = all.at(-1)
        if (line.level > top && last !== undefined) return [...all.slice(0, -1), { ...last, below: [...last.below, line] }]
        return [...all, { line, below: [] }]
    }, [])
    return items.reduce<BodyNode[]>((lists, { line, below }) => {
        const plainType = line.isOrdered ? 'orderedList' : 'bulletList'
        const type = line.checked === null ? plainType : 'taskList'
        const content = [paragraph(line.content), ...nestList(below)]
        const item: BodyNode = line.checked === null ? { type: 'listItem', content } : { type: 'taskItem', attrs: { checked: line.checked }, content }
        const last = lists.at(-1)
        if (last?.type === type) return [...lists.slice(0, -1), { ...last, content: [...(last.content ?? []), item] }]
        return [...lists, { type, attrs: type === 'orderedList' && line.start !== 1 ? { start: line.start } : {}, content: [item] }]
    }, [])
}

/** Reads a Word file as the blocks of a memo. Headers, footers, comments and what was deleted stay behind. */
export const readDocx = (parts: DocxParts, { getPicture }: DocxOptions) => {
    const relations = readRelations(parts.relations)
    const styles = readStyles(parts.styles)
    const numbering = readNumbering(parts.numbering)
    const counts = new Map<string, number>()
    const footnoteIds: string[] = []

    /** What a style says, or the one that it is based on. */
    const findInStyle = <Found>(styleId: string | null, read: (style: DocxStyle) => Found | null, depth = 0): Found | null => {
        const style = styles.get(styleId ?? '')
        if (style === undefined || depth > styles.size) return null
        return read(style) ?? findInStyle(style.basedOn, read, depth + 1)
    }

    const readPictures = (element: XmlElement): readonly BodyNode[] => {
        const ids = [
            ...findXmlElements(element, 'a:blip').map(({ attributes }) => attributes['r:embed']),
            ...findXmlElements(element, 'v:imagedata').map(({ attributes }) => attributes['r:id']),
        ]
        const caption = findXmlElements(element, 'wp:docPr')[0]?.attributes.descr ?? ''
        return ids.flatMap((id): BodyNode[] => {
            const address = getPicture(relations.get(id ?? '')?.target ?? '')
            return address === null ? [] : [{ type: 'image', attrs: { url: address, caption } }]
        })
    }

    const readMarks = (properties: XmlElement | undefined, link: BodyMark | null): readonly BodyMark[] => {
        const names = MARK_OF.flatMap(([tag, mark]) =>
            isOn(getXmlElement(properties, tag)) && !(link !== null && mark === 'underline') ? [mark] : [],
        )
        const marks = [...(link === null ? [] : [link]), ...[...new Set(names)].map((type) => ({ type }))]
        return marks.toSorted((left, right) => MARK_ORDER.indexOf(left.type) - MARK_ORDER.indexOf(right.type))
    }

    const readRun = (run: XmlElement, link: BodyMark | null): readonly BodyNode[] => {
        const marks = readMarks(getXmlElement(run, 'w:rPr'), link)
        const readPart = (part: XmlElement): readonly BodyNode[] => {
            if (part.name === 'w:t') return [createText(readXmlText(part), marks)]
            if (part.name === 'w:tab') return [createText(' ', marks)]
            if (part.name === 'w:noBreakHyphen') return [createText('-', marks)]
            if (part.name === 'w:cr' || (part.name === 'w:br' && (part.attributes['w:type'] ?? 'textWrapping') === 'textWrapping'))
                return [{ type: 'hardBreak' }]
            if (part.name === 'w:footnoteReference') {
                footnoteIds.push(part.attributes['w:id'] ?? '')
                return [createText(`[${footnoteIds.length}]`)]
            }
            if (part.name === 'mc:AlternateContent') return listXmlElements(getXmlElement(part, 'mc:Choice') ?? part).flatMap(readPart)
            if (part.name !== 'w:drawing' && part.name !== 'w:pict') return []
            return [...readPictures(part), ...findXmlElements(part, 'w:txbxContent').flatMap((box) => readBlocks(box))]
        }
        return listXmlElements(run).flatMap(readPart)
    }

    /** What stands in a line, with pictures and boxes of text between it. */
    const readLine = (element: XmlElement, link: BodyMark | null = null): readonly BodyNode[] =>
        listXmlElements(element).flatMap((child) => {
            if (child.name === 'w:r') return readRun(child, link)
            if (child.name === 'm:oMath' || child.name === 'm:oMathPara') return [createText(findXmlElements(child, 'm:t').map(readXmlText).join(''))]
            if (child.name === 'w:hyperlink') {
                const relation = relations.get(child.attributes['r:id'] ?? '')
                return readLine(child, relation?.isOutside === true ? { type: 'link', href: relation.target } : link)
            }
            return WRAPPERS.includes(child.name) ? readLine(child, link) : []
        })

    const readParagraph = (element: XmlElement): readonly Piece[] => {
        const properties = getXmlElement(element, 'w:pPr')
        const styleId = getValue(getXmlElement(properties, 'w:pStyle')) ?? null
        const name = findInStyle(styleId, (style) => style.name) ?? ''
        const outline = getValue(getXmlElement(properties, 'w:outlineLvl'))
        const level = outline === undefined ? findInStyle(styleId, (style) => style.level) : Number(outline) + 1
        const ownPlace = readListPlace(properties) ?? findInStyle(styleId, ({ list }) => list)
        const styleDepth = Number(LIST_NAME.exec(name)?.[1] ?? 1) - 1
        const place = ownPlace === null ? null : { ...ownPlace, depth: ownPlace.level || styleDepth }
        const listLevel = place === null ? undefined : numbering.get(place.numberingId)?.[place.level]

        const wrap = (line: readonly BodyNode[]): Piece => {
            if (level !== null && level <= BODY_LEVEL) return { type: 'heading', attrs: { level: Math.min(level, MAX_HEADING) }, content: line }
            const [head, ...rest] = line
            const box = BOX.exec(head?.text ?? '')
            const checked = box === null ? null : box[1] !== EMPTY_BOX
            const content = box === null || head === undefined ? line : [{ ...head, text: head.text?.slice(box[0].length) }, ...rest]
            if (place !== null && listLevel !== undefined) {
                const key = `${place.numberingId}/${place.level}`
                const count = counts.get(key) ?? listLevel.start
                counts.set(key, count + 1)
                ;[...counts.keys()]
                    .filter((other) => other.startsWith(`${place.numberingId}/`) && Number(other.split('/')[1]) > place.level)
                    .forEach((other) => counts.delete(other))
                return { type: 'list-line', line: { level: place.depth, ...listLevel, start: count, checked, content } }
            }
            if (checked !== null) return { type: 'list-line', line: { level: 0, isOrdered: false, start: 1, checked, content } }
            return name.endsWith('quote') ? { type: 'blockquote', content: [paragraph(line)] } : paragraph(line)
        }

        const { pieces, line } = readLine(element).reduce<{ pieces: Piece[]; line: BodyNode[] }>(
            (parts, node) => {
                if (node.type === TEXT_NODE || node.type === 'hardBreak') return { ...parts, line: [...parts.line, node] }
                return { pieces: [...parts.pieces, ...(isBlank(parts.line) ? [] : [wrap(parts.line)]), node], line: [] }
            },
            { pieces: [], line: [] },
        )
        return isBlank(line) ? pieces : [...pieces, wrap(line)]
    }

    const readTable = (table: XmlElement): BodyNode => ({
        type: 'table',
        content: findXmlElements(table, 'w:tr').map((row) => ({
            type: 'tableRow',
            content: listXmlElements(row)
                .flatMap((child) => (child.name === 'w:sdt' ? listXmlElements(getXmlElement(child, 'w:sdtContent')) : [child]))
                .filter(({ name }) => name === 'w:tc')
                .map((cell) => {
                    const properties = getXmlElement(cell, 'w:tcPr')
                    const merged = getXmlElement(properties, 'w:vMerge')
                    const isCovered = merged !== undefined && getValue(merged) !== 'restart'
                    const colspan = Number(getValue(getXmlElement(properties, 'w:gridSpan')) ?? 1)
                    return { type: 'tableCell', attrs: { colspan }, content: isCovered ? [paragraph()] : readBlocks(cell) }
                }),
        })),
    })

    const readPieces = (element: XmlElement): readonly Piece[] =>
        element.children.filter(isXmlElement).flatMap((child): readonly Piece[] => {
            if (child.name === 'w:p') return readParagraph(child)
            if (child.name === 'w:tbl') return [readTable(child)]
            return WRAPPERS.includes(child.name) ? readPieces(child) : []
        })

    const readBlocks = (element: XmlElement): readonly BodyNode[] => {
        const { blocks, lines } = readPieces(element).reduce<{ blocks: readonly BodyNode[]; lines: readonly ListLine[] }>(
            (parts, piece) => {
                if ('line' in piece) return { ...parts, lines: [...parts.lines, piece.line] }
                return { blocks: [...parts.blocks, ...nestList(parts.lines), piece], lines: [] }
            },
            { blocks: [], lines: [] },
        )
        return [...blocks, ...nestList(lines)]
    }

    const readFootnotes = (): readonly BodyNode[] => {
        const notes = listXmlElements(parts.footnotes === null ? null : readXml(parts.footnotes), 'w:footnote')
        const texts = footnoteIds.map((id, index) => {
            const note = notes.find(({ attributes }) => attributes['w:id'] === id)
            const [first, ...rest] = note === undefined ? [] : readBlocks(note)
            return [paragraph([createText(`[${index + 1}] `), ...(first?.content ?? [])]), ...rest]
        })
        return texts.length === 0 ? [] : [{ type: 'horizontalRule' }, ...texts.flat()]
    }

    const body = getXmlElement(readXml(parts.document), 'w:body')
    if (body === undefined) throw new TypeError('the file has no text')

    const firstParagraph = listXmlElements(body, 'w:p').find((element) => !isBlank(readLine(element)))
    const titleStyle = getValue(getXmlElement(firstParagraph, 'w:pPr', 'w:pStyle')) ?? null
    const isTitled = firstParagraph !== undefined && findInStyle(titleStyle, ({ name }) => name) === 'title'
    footnoteIds.length = 0

    const text = isTitled ? { ...body, children: body.children.filter((child) => child !== firstParagraph) } : body
    const nodes = readBlocks(text)
    const facts = parts.facts === null ? null : readXml(parts.facts)
    const readTime = (name: string) => {
        const written = getXmlElement(facts, name)
        const time = Date.parse(written === undefined ? '' : readXmlText(written))
        return Number.isNaN(time) ? null : new Date(time).toISOString()
    }
    return {
        title: isTitled ? readXmlText(firstParagraph).trim() || null : null,
        nodes: [...nodes, ...readFootnotes()],
        createdAt: readTime('dcterms:created'),
        updatedAt: readTime('dcterms:modified'),
    }
}
