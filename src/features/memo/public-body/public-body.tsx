import { ChevronRight, FileText, Lightbulb, Link2, Mic, Paperclip } from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { PublicNode } from '@entities/memo/publication/public-page.schema'
import { GRAPH, MERMAID, readCodeLanguage } from '@entities/memo/body/code-language'
import { createEmbedSource } from '@entities/memo/body/embed-source'
import { BookmarkCard } from '@features/bookmark-card/bookmark-card'
import { getFrameStyle, type PictureAlign, readAlign, readWidth } from '@features/memo/attachment/picture-size'
import { createBlockAttributes, createColumnStyle } from '@entities/memo/body/body-style'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { isInkOnly } from '@features/memo/drawing/is-ink-only'
import { CodeView } from '@features/memo/code/code-view'
import { EmbedFrame } from '@features/memo/embed/embed-frame'
import { readMapPlace } from '@features/memo/map/map-place'
import { PlaceLink } from '@features/memo/map/place-link'
import { MathView } from '@features/memo/math/math-view'
import type { PublicHeading } from '@features/memo/public-body/list-headings'
import { PublicInline } from '@features/memo/public-body/public-inline'
import { readNumber, readPlainText, readText } from '@features/memo/public-body/read-attributes'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { isSafeLinkUrl } from '@shared/lib/is-safe-link-url'
import { clamp } from '@shared/lib/math'
import { createPublicFileUrl, createPublicHref } from '@shared/memo/lib/public-address'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type PublicBodyLabels = {
    /** Of a memo or a file without a name. */
    unnamed: string
    file: string
    picture: string
    drawing: string
    video: string
    audio: string
    contents: string
    getCheckbox: (text: string) => string
}

type PublicBodyProps = {
    nodes: readonly PublicNode[]
    slug: string
    headings: readonly PublicHeading[]
    labels: PublicBodyLabels
    /** The views of a database in the place of a block that leads to it, or `null` for a link. */
    renderViews: (blockId: string) => ReactNode
}

type BlockProps = Omit<PublicBodyProps, 'nodes'> & { node: PublicNode }

const GraphView = dynamic(() => import('@features/memo/graph/graph-view').then((module) => module.GraphView))
const DiagramView = dynamic(() => import('@features/memo/code/diagram-view').then((module) => module.DiagramView))

const HEADING_TAGS = ['h2', 'h3', 'h4', 'h5'] as const
const ALIGN_CLASS: Record<PictureAlign, string> = { left: 'items-start', center: 'items-center', right: 'items-end' }
/** Only until the picture has arrived. Then it has its own size. */
const UNKNOWN_WIDTH_PX = 800
const UNKNOWN_HEIGHT_PX = 600
const CARD_CLASS =
    'flex min-h-8 max-w-full items-center gap-2 self-start border border-border bg-card px-3 py-1.5 text-xs leading-5 hover:bg-muted/60 focus-visible:outline-1 focus-visible:outline-ring'
const CAPTION_CLASS = 'text-2xs leading-4 text-muted-foreground wrap-anywhere'

const Card: FC<{ href: string; icon: ReactNode; children: ReactNode; isOutside?: boolean }> = ({ href, icon, children, isOutside = false }) => (
    <a
        href={href}
        data-slot='file-block'
        {...(isOutside ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
        className={cn(CARD_CLASS, '[&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground')}>
        {icon}
        <span className='min-w-0 wrap-anywhere'>{children}</span>
    </a>
)

const OutsideCard: FC<{ url: string; children: string | null }> = ({ url, children }) => (
    <Card href={url} icon={<Link2 aria-hidden='true' />} isOutside>
        {children ?? formatLinkHost(url)}
    </Card>
)

const Picture: FC<BlockProps> = ({ node, slug, labels }) => {
    const fileId = readText(node, 'fileId')
    const url = readText(node, 'url')
    if (fileId === null) return url === null || !isBodyLink(url) ? null : <OutsideCard url={url}>{readText(node, 'caption')}</OutsideCard>
    const isDrawing = node.type === 'drawing'
    const caption = readText(node, 'caption')
    const name = caption ?? labels[isDrawing ? 'drawing' : 'picture']
    const src = createPublicFileUrl(slug, fileId)
    const size = isDrawing ? { width: readNumber(node, 'width'), height: readNumber(node, 'height') } : null
    const share = isDrawing ? null : readWidth(node.attrs?.width)

    const renderContent = () => {
        if (node.type === 'video')
            return (
                <video
                    src={src}
                    controls
                    playsInline
                    preload='none'
                    aria-label={caption ?? labels.video}
                    style={getFrameStyle(share, null)}
                    className='max-w-full border border-border bg-black'
                />
            )
        if (isDrawing)
            return (
                <span style={getFrameStyle(null, size)} className='relative block max-w-full border border-border'>
                    <Image src={src} alt={name} fill unoptimized className={cn('object-contain', isInkOnly(size?.width) && 'memo-drawing')} />
                </span>
            )
        return (
            <Image
                src={src}
                alt={name}
                width={UNKNOWN_WIDTH_PX}
                height={UNKNOWN_HEIGHT_PX}
                unoptimized
                style={{ width: share === null ? 'auto' : `${share * 100}%` }}
                className='h-auto max-h-140 max-w-full border border-border object-contain'
            />
        )
    }

    return (
        <figure className={cn('flex w-full flex-col gap-1 py-0.5', ALIGN_CLASS[readAlign(node.attrs?.align)])}>
            {renderContent()}
            {caption === null ? null : <figcaption className={CAPTION_CLASS}>{caption}</figcaption>}
        </figure>
    )
}

/** A code in colors, or the diagram that it describes. */
const PublicCode: FC<BlockProps> = ({ node }) => {
    const code = readPlainText(node)
    const language = readText(node, 'language')
    const caption = readText(node, 'caption')

    return (
        <figure data-body-node='code'>
            {readCodeLanguage(language) === GRAPH ? <GraphView code={code} /> : null}
            {readCodeLanguage(language) === MERMAID ? <DiagramView code={code} /> : null}
            {[GRAPH, MERMAID].some((drawn) => drawn === readCodeLanguage(language)) ? null : (
                <ScrollFrame orientation='horizontal'>
                    <pre className={node.attrs?.isWrapped === true ? 'is-wrapped' : 'w-max min-w-full'}>
                        <code>
                            <CodeView code={code} language={language} />
                        </code>
                    </pre>
                </ScrollFrame>
            )}
            {caption === null ? null : <figcaption className={cn(CAPTION_CLASS, 'border-t border-border px-3 py-1.5')}>{caption}</figcaption>}
        </figure>
    )
}

const PublicEmbed: FC<BlockProps> = ({ node }) => {
    const url = readText(node, 'url')
    if (url === null || !isBodyLink(url)) return null
    const source = createEmbedSource(url)
    if (source === null) return <OutsideCard url={url}>{null}</OutsideCard>
    return (
        <div data-slot='embed-block' className='w-full border border-border'>
            <EmbedFrame source={source} title={`${source.service}, ${formatLinkHost(url)}`} height={readNumber(node, 'height')} />
            <a href={url} target='_blank' rel='noopener noreferrer nofollow' className='hidden px-3 py-1.5 text-xs wrap-anywhere print:block'>
                {url}
            </a>
        </div>
    )
}

const Block: FC<BlockProps> = (props) => {
    const { node, ...shared } = props
    const { slug, headings, labels, renderViews } = shared
    const content = node.content ?? []
    const blocks = <PublicBlocks {...shared} nodes={content} />
    const inline = <PublicInline nodes={content} slug={slug} unnamed={labels.unnamed} />
    const style = createBlockAttributes(node.attrs ?? {})
    const fileId = readText(node, 'fileId')
    const pageId = readText(node, 'pageId')
    const url = readText(node, 'url')

    switch (node.type) {
        case 'paragraph':
            return <p {...style}>{content.length === 0 ? <br /> : inline}</p>
        case 'heading': {
            const level = clamp(readNumber(node, 'level') ?? 1, 1, HEADING_TAGS.length)
            const Tag = HEADING_TAGS[level - 1] ?? 'h2'
            return (
                <div className='memo-heading' data-level={level} {...style}>
                    <Tag id={readText(node, 'id') ?? undefined} className='scroll-mt-16'>
                        {inline}
                    </Tag>
                </div>
            )
        }
        case 'bulletList':
            return <ul {...style}>{blocks}</ul>
        case 'orderedList':
            return (
                <ol start={readNumber(node, 'start') ?? 1} {...style}>
                    {blocks}
                </ol>
            )
        case 'listItem':
            return <li {...style}>{blocks}</li>
        case 'taskList':
            return <ul data-type='taskList'>{blocks}</ul>
        case 'taskItem': {
            const isChecked = node.attrs?.checked === true
            const [first] = content
            return (
                <li data-checked={isChecked} {...style}>
                    <span
                        role='checkbox'
                        aria-checked={isChecked}
                        aria-disabled='true'
                        aria-label={labels.getCheckbox(first === undefined ? '' : readPlainText(first))}
                        className='memo-checkbox'>
                        <svg viewBox='0 0 24 24' aria-hidden='true'>
                            <path d='M20 6 9 17l-5-5' />
                        </svg>
                    </span>
                    <div>{blocks}</div>
                </li>
            )
        }
        case 'blockquote':
            return <blockquote {...style}>{blocks}</blockquote>
        case 'details': {
            const [summary, ...rest] = content
            return (
                <details className='memo-details' {...style}>
                    <summary>
                        <ChevronRight aria-hidden='true' />
                        <span>
                            {summary === undefined ? null : <PublicInline nodes={summary.content ?? []} slug={slug} unnamed={labels.unnamed} />}
                        </span>
                    </summary>
                    <div data-type='detailsContent'>
                        <PublicBlocks {...shared} nodes={rest.flatMap((part) => part.content ?? [])} />
                    </div>
                </details>
            )
        }
        case 'codeBlock':
            return <PublicCode {...props} />
        case 'horizontalRule':
            return <hr />
        case 'table':
            return (
                <ScrollFrame orientation='horizontal' contentClassName='py-1'>
                    <table>
                        <tbody>{blocks}</tbody>
                    </table>
                </ScrollFrame>
            )
        case 'tableRow':
            return <tr>{blocks}</tr>
        case 'tableHeader':
        case 'tableCell': {
            const Tag = node.type === 'tableHeader' ? 'th' : 'td'
            return (
                <Tag colSpan={readNumber(node, 'colspan') ?? 1} rowSpan={readNumber(node, 'rowspan') ?? 1} {...style}>
                    {blocks}
                </Tag>
            )
        }
        case 'callout':
            return (
                <div data-body-node='callout' {...style}>
                    <span aria-hidden='true' className='memo-callout-icon'>
                        {readText(node, 'icon') ?? <Lightbulb />}
                    </span>
                    <div>{blocks}</div>
                </div>
            )
        case 'columnList':
        case 'tabList':
            return <div data-body-node={node.type}>{blocks}</div>
        case 'column':
            return (
                <div data-body-node='column' style={createColumnStyle(node.attrs?.width)}>
                    {blocks}
                </div>
            )
        case 'syncedBlock':
            return node.content === undefined || node.content.length === 0 ? null : <div data-body-node={node.type}>{blocks}</div>
        case 'tab':
            return (
                <section data-body-node='tab'>
                    <p className='font-semibold'>{readText(node, 'title') ?? labels.unnamed}</p>
                    {blocks}
                </section>
            )
        case 'blockMath':
            return (
                <ScrollFrame orientation='horizontal' contentClassName='px-3 py-2 text-center'>
                    <MathView latex={readText(node, 'latex') ?? ''} isBlock />
                </ScrollFrame>
            )
        case 'map': {
            const place = readMapPlace(node.attrs ?? {})
            return place === null ? null : <PlaceLink name={place.name} spot={place.spot} className='h-9 border border-border bg-card' />
        }
        case 'tableOfContents':
            return <PublicContents headings={headings} label={labels.contents} />
        case 'childPage':
        case 'pageLink':
            if (pageId === null) return null
            return (
                renderViews(readText(node, 'id') ?? '') ?? (
                    <Card href={createPublicHref(slug, pageId)} icon={<FileText aria-hidden='true' />}>
                        {readText(node, 'title') ?? labels.unnamed}
                    </Card>
                )
            )
        case 'image':
        case 'drawing':
        case 'video':
            return <Picture {...props} />
        case 'audio':
            return fileId === null ? null : (
                <figure className='flex w-full max-w-md flex-col border border-border bg-card'>
                    <figcaption className='flex items-center gap-2 px-3 py-1.5 text-xs leading-5'>
                        <Mic aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                        <span className='min-w-0 wrap-anywhere'>{readText(node, 'caption') ?? labels.audio}</span>
                    </figcaption>
                    <audio src={createPublicFileUrl(slug, fileId)} controls preload='none' className='h-9 w-full border-t border-border' />
                </figure>
            )
        case 'file':
            return fileId === null ? null : (
                <Card href={createPublicFileUrl(slug, fileId)} icon={<Paperclip aria-hidden='true' />} isOutside>
                    {readText(node, 'name') ?? labels.file}
                </Card>
            )
        case 'embed':
            return <PublicEmbed {...props} />
        case 'bookmark':
            return url === null || !isSafeLinkUrl(url) ? null : (
                <div className='flex w-full border border-border bg-card'>
                    <BookmarkCard url={url} title={readText(node, 'title')} description={readText(node, 'description')} />
                </div>
            )
        default:
            return null
    }
}

const PublicBlocks: FC<PublicBodyProps> = ({ nodes, ...props }) => nodes.map((node, index) => <Block key={index} node={node} {...props} />)

/** Links to the headings of the memo. */
export const PublicContents: FC<{ headings: readonly PublicHeading[]; label: string }> = ({ headings, label }) => (
    <nav aria-label={label}>
        <ul className='memo-contents'>
            {headings.map(({ id, level, text }) => (
                <li key={id} data-level={level}>
                    <a href={`#${id}`}>{text}</a>
                </li>
            ))}
        </ul>
    </nav>
)

/** The text of a published memo. It is drawn on the server and needs no script. */
export const PublicBody: FC<PublicBodyProps> = (props) => (
    <div className='memo-body'>
        <PublicBlocks {...props} />
    </div>
)
