'use client'

import type { Editor } from '@tiptap/core'
import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { AppWindow, CircleHelp, File, Image, Link2, ListTree, type LucideIcon, MapPin, Mic, Pencil, Route, SquareFunction, Video } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { AudioBlock } from '@features/memo/attachment/audio-block'
import { BookmarkBlock } from '@features/memo/attachment/bookmark-block'
import { FileBlock } from '@features/memo/attachment/file-block'
import { PictureBlock } from '@features/memo/attachment/picture-block'
import { leaveBlock } from '@features/memo/body-editor/insert-unfinished'
import { DrawingBlock } from '@features/memo/drawing/drawing-block'
import { BreadcrumbBlock } from '@features/memo/body-layout/breadcrumb-block'
import { ContentsBlock } from '@features/memo/body-layout/contents-block'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { EmbedBlock } from '@features/memo/embed/embed-block'
import { MapBlock } from '@features/memo/map/map-block'
import { MathBlock } from '@features/memo/math/math-block'
import { AiBlock } from '@features/memo/ai-writing/ai-block'
import { readAiBlock } from '@entities/memo/body/ai-block'
import { createEmbedSource } from '@entities/memo/body/embed-source'

type CardKind =
    'blockMath' | 'tableOfContents' | 'breadcrumb' | 'image' | 'video' | 'audio' | 'file' | 'drawing' | 'bookmark' | 'embed' | 'map' | 'unsupported'

const CARD_ICONS: Record<CardKind, LucideIcon> = {
    blockMath: SquareFunction,
    tableOfContents: ListTree,
    breadcrumb: Route,
    image: Image,
    video: Video,
    audio: Mic,
    file: File,
    drawing: Pencil,
    bookmark: Link2,
    embed: AppWindow,
    map: MapPin,
    unsupported: CircleHelp,
}
const TEXT_ATTRIBUTES = ['title', 'name', 'caption', 'latex', 'url'] as const
const CARD_CLASS = 'flex min-h-8 max-w-full items-center gap-2 border border-border bg-card px-3 py-1.5 text-xs leading-5'
const LINK_CLASS = 'hover:bg-muted/60 focus-visible:outline-1 focus-visible:outline-ring'

const ATTACHMENTS = {
    image: (props: AttachmentBlockProps) => <PictureBlock {...props} kind='image' />,
    video: (props: AttachmentBlockProps) => <PictureBlock {...props} kind='video' />,
    drawing: DrawingBlock,
    audio: AudioBlock,
    file: FileBlock,
} as const satisfies Partial<Record<CardKind, FC<AttachmentBlockProps>>>

/** Blocks that show what the memo itself holds or where it is. */
const LIVE_BLOCKS: Partial<Record<CardKind, FC<{ editor: Editor }>>> = { tableOfContents: ContentsBlock, breadcrumb: BreadcrumbBlock }

const isAttachmentKind = (kind: CardKind): kind is keyof typeof ATTACHMENTS => kind in ATTACHMENTS

const isCardKind = (name: string): name is CardKind => name in CARD_ICONS

const readText = (attributes: Record<string, unknown>) =>
    TEXT_ATTRIBUTES.map((name) => attributes[name]).find((value): value is string => typeof value === 'string' && value !== '')

/** A block without text of its own. It leads to the site or the file that it stands for. */
export const BodyCard: FC<NodeViewProps> = (props) => {
    const {
        node: { type, attrs },
    } = props

    const t = useTranslations('memo')

    const kind = isCardKind(type.name) ? type.name : 'unsupported'
    const Icon = CARD_ICONS[kind]
    const Attachment = isAttachmentKind(kind) ? ATTACHMENTS[kind] : undefined
    const url = typeof attrs.url === 'string' && isBodyLink(attrs.url) ? attrs.url : undefined
    const text = readText(attrs) ?? t(`blockCard.${kind}`)
    const content = (
        <>
            <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
            <span className='min-w-0 wrap-anywhere'>{text}</span>
        </>
    )

    const aiBlock = kind === 'unsupported' ? readAiBlock(attrs) : null
    if (aiBlock !== null)
        return (
            <NodeViewWrapper data-block-id={attrs.id} contentEditable={false} className='flex py-0.5'>
                <AiBlock {...props} data={aiBlock} />
            </NodeViewWrapper>
        )
    const { [kind]: Live } = LIVE_BLOCKS
    if (Live !== undefined)
        return (
            <NodeViewWrapper data-block-id={attrs.id} contentEditable={false}>
                <Live editor={props.editor} />
            </NodeViewWrapper>
        )
    if (Attachment !== undefined && typeof attrs.fileId === 'string')
        return (
            <NodeViewWrapper data-block-id={attrs.id} data-file-id={attrs.fileId} contentEditable={false} className='flex py-0.5'>
                <Attachment {...props} key={attrs.fileId} fileId={attrs.fileId} attributes={attrs} />
            </NodeViewWrapper>
        )
    if (kind === 'bookmark')
        return (
            <NodeViewWrapper data-block-id={attrs.id} contentEditable={false} className='flex py-0.5'>
                <BookmarkBlock {...props} attributes={attrs} />
            </NodeViewWrapper>
        )
    if (kind === 'blockMath')
        return (
            <NodeViewWrapper data-block-id={attrs.id} contentEditable={false}>
                <MathBlock
                    latex={typeof attrs.latex === 'string' ? attrs.latex : ''}
                    isBlock
                    editor={props.editor}
                    onChange={(latex) => props.updateAttributes({ latex })}
                    onRemove={props.deleteNode}
                    onLeave={() => leaveBlock(props.editor, props.getPos)}
                />
            </NodeViewWrapper>
        )
    if (kind === 'map' || (kind === 'embed' && (typeof attrs.url !== 'string' || createEmbedSource(attrs.url) !== null)))
        return (
            <NodeViewWrapper data-block-id={attrs.id} contentEditable={false} className='flex py-0.5'>
                {kind === 'map' ? <MapBlock {...props} /> : <EmbedBlock {...props} />}
            </NodeViewWrapper>
        )

    return (
        <NodeViewWrapper data-block-id={attrs.id} contentEditable={false} className='flex py-0.5'>
            {url !== undefined ? (
                <a href={url} target='_blank' rel='noopener noreferrer nofollow' className={`${CARD_CLASS} ${LINK_CLASS}`}>
                    {content}
                </a>
            ) : (
                <div className={`${CARD_CLASS} text-muted-foreground`}>{content}</div>
            )}
        </NodeViewWrapper>
    )
}
