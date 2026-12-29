'use client'

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import { Copy, Repeat2, Trash2, Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { canEdit } from '@entities/memo/access/page-rights'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { copyNode } from '@features/memo/body-editor/block-units'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import type { SyncedSource } from '@features/memo/synced-block/copy-synced-block'
import { SyncedFrame } from '@features/memo/synced-block/synced-frame'
import { type SyncedPlace, useSyncedPlace } from '@features/memo/synced-block/synced-place'
import { useCopySynced } from '@features/memo/synced-block/use-copy-synced'
import { useSyncedSource } from '@features/memo/synced-block/use-synced-source'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { ListSkeleton } from '@shared/ui/list-skeleton'

type SyncedCopyProps = NodeViewProps & { source: SyncedSource }
type ShownCopyProps = SyncedCopyProps & { place: SyncedPlace; page: MemoPage }

const LINK_CLASS = 'min-w-0 truncate hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring'

const isInside = ({ editor, getPos }: Pick<NodeViewProps, 'editor' | 'getPos'>, blockId: string) => {
    const pos = getPos()
    if (pos === undefined) return false
    const $pos = editor.state.doc.resolve(pos)
    return Array.from({ length: $pos.depth }, (_, index) => $pos.node(index + 1)).some(({ attrs }) => attrs.id === blockId)
}

const ShownCopy: FC<ShownCopyProps> = ({ source, place, page, editor, node, getPos, deleteNode }) => {
    const t = useTranslations('memo')
    const getName = usePageName()
    const copy = useCopySynced()
    const { status, block, isRefused } = useSyncedSource(source.pageId, source.blockId)

    const name = getName(page)
    const isEmpty = block !== null && block.length === 0

    const handleUnlink = () => {
        const pos = getPos()
        if (pos === undefined || block === null) return
        const { tr, schema } = editor.state
        const { content } = yXmlFragmentToProseMirrorRootNode(block, schema)
        editor.view.dispatch(tr.replaceWith(pos, pos + node.nodeSize, content.content.map(copyNode)))
    }

    const createContent = (): ReactNode => {
        if (status === 'loading') return <ListSkeleton label={t('synced.text', { name })} count={1} />
        if (status === 'locked') return <p className='text-xs text-muted-foreground'>{t('synced.locked')}</p>
        if (status !== 'ready') return <p className='text-xs text-muted-foreground'>{t('synced.unavailable')}</p>
        if (block === null) return <p className='text-xs text-muted-foreground'>{t('synced.missing')}</p>
        if (isEmpty) return <p className='text-xs text-muted-foreground'>{t('synced.empty')}</p>
        return place.renderText({
            block,
            sourcePageId: page.id,
            label: t('synced.text', { name }),
            isEditable: place.isEditable && !isRefused && !page.isReadOnly && canEdit(page) && page.trashedAt === null,
        })
    }

    return (
        <SyncedFrame
            name={
                <>
                    <span className='shrink-0'>{t('synced.from')}</span>
                    <MemoLink href={createPageHref(page.id, { type: 'all' })} className={LINK_CLASS}>
                        {name}
                    </MemoLink>
                </>
            }
            items={[
                { key: 'copy', label: t('synced.copy'), icon: <Copy />, onSelect: () => copy(source) },
                ...(place.isEditable
                    ? [
                          {
                              key: 'unlink',
                              label: t('synced.unlink'),
                              icon: <Unlink />,
                              isDisabled: block === null || isEmpty,
                              onSelect: handleUnlink,
                          },
                          { key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode },
                      ]
                    : []),
            ]}>
            {createContent()}
        </SyncedFrame>
    )
}

/** Shows the content of a synced block that stands elsewhere. */
export const SyncedCopy: FC<SyncedCopyProps> = (props) => {
    const { source, node, deleteNode } = props

    const t = useTranslations('memo')
    const { pages, isComplete } = useMemoState()
    const getName = usePageName()
    const place = useSyncedPlace()

    const page = pages.get(source.pageId)

    const createBlock = (): ReactNode => {
        if (page === undefined)
            return (
                <SyncedFrame
                    name={t('synced.original')}
                    items={
                        place?.isEditable === true
                            ? [{ key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode }]
                            : []
                    }>
                    <p className='text-xs text-muted-foreground'>{t(isComplete ? 'synced.missing' : 'synced.unavailable')}</p>
                </SyncedFrame>
            )
        if (place === null || isInside(props, source.blockId))
            return (
                <MemoLink
                    href={createPageHref(page.id, { type: 'all' })}
                    className='flex min-h-8 w-fit max-w-full items-center gap-2 border border-border bg-card px-3 py-1.5 text-xs leading-5 hover:bg-muted/60 focus-visible:outline-1 focus-visible:outline-ring'>
                    <Repeat2 aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                    <span className='min-w-0 wrap-anywhere'>{t('synced.card', { name: getName(page) })}</span>
                </MemoLink>
            )
        return <ShownCopy key={page.encryption === null ? 'open' : 'locked'} {...props} place={place} page={page} />
    }

    return (
        <NodeViewWrapper data-slot='synced-block' data-block-id={node.attrs.id} contentEditable={false}>
            {createBlock()}
        </NodeViewWrapper>
    )
}
