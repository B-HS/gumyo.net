'use client'

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import {
    AppWindow,
    CircleHelp,
    File,
    FileText,
    Image,
    Link2,
    ListTree,
    type LucideIcon,
    Mic,
    Pencil,
    Route,
    SquareFunction,
    Video,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { createPageHref } from '@shared/memo/lib/memo-route'

type CardKind =
    | 'blockMath'
    | 'tableOfContents'
    | 'breadcrumb'
    | 'childPage'
    | 'pageLink'
    | 'image'
    | 'video'
    | 'audio'
    | 'file'
    | 'drawing'
    | 'bookmark'
    | 'embed'
    | 'unsupported'

const CARD_ICONS: Record<CardKind, LucideIcon> = {
    blockMath: SquareFunction,
    tableOfContents: ListTree,
    breadcrumb: Route,
    childPage: FileText,
    pageLink: FileText,
    image: Image,
    video: Video,
    audio: Mic,
    file: File,
    drawing: Pencil,
    bookmark: Link2,
    embed: AppWindow,
    unsupported: CircleHelp,
}
const TEXT_ATTRIBUTES = ['title', 'name', 'caption', 'latex', 'url'] as const
const CARD_CLASS = 'flex min-h-8 max-w-full items-center gap-2 border border-border bg-card px-3 py-1.5 text-xs leading-5'
const LINK_CLASS = 'hover:bg-muted/60 focus-visible:outline-1 focus-visible:outline-ring'

const isCardKind = (name: string): name is CardKind => name in CARD_ICONS

const readText = (attributes: Record<string, unknown>) =>
    TEXT_ATTRIBUTES.map((name) => attributes[name]).find((value): value is string => typeof value === 'string' && value !== '')

/** A block without text of its own. It leads to the memo or the site that it stands for. */
export const BodyCard: FC<NodeViewProps> = ({ node: { type, attrs } }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()

    const kind = isCardKind(type.name) ? type.name : 'unsupported'
    const Icon = CARD_ICONS[kind]
    const page = typeof attrs.pageId === 'string' ? pages.get(attrs.pageId) : undefined
    const isPage = kind === 'childPage' || kind === 'pageLink'
    const url = typeof attrs.url === 'string' && isBodyLink(attrs.url) ? attrs.url : undefined
    const pageText = page === undefined ? t('memoUnknownTitle') : getName(page)
    const text = isPage ? pageText : (readText(attrs) ?? t(`blockCard.${kind}`))
    const content = (
        <>
            <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
            <span className='min-w-0 wrap-anywhere'>{text}</span>
        </>
    )

    return (
        <NodeViewWrapper data-block-id={attrs.id} contentEditable={false} className='flex py-0.5'>
            {page !== undefined ? (
                <MemoLink href={createPageHref(page.id, { type: 'all' })} className={`${CARD_CLASS} ${LINK_CLASS}`}>
                    {content}
                </MemoLink>
            ) : url !== undefined ? (
                <a href={url} target='_blank' rel='noopener noreferrer nofollow' className={`${CARD_CLASS} ${LINK_CLASS}`}>
                    {content}
                </a>
            ) : (
                <div className={`${CARD_CLASS} text-muted-foreground`}>{content}</div>
            )}
        </NodeViewWrapper>
    )
}
