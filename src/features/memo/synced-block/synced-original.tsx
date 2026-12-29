'use client'

import { type NodeViewProps, NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { Copy, Trash2, Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useCopySynced } from '@features/memo/synced-block/use-copy-synced'
import { SyncedFrame } from '@features/memo/synced-block/synced-frame'
import { useSyncedPlace } from '@features/memo/synced-block/synced-place'

/** The content that the copies of a synced block show too. */
export const SyncedOriginal: FC<NodeViewProps> = ({ node, editor, getPos, deleteNode }) => {
    const t = useTranslations('memo')
    const place = useSyncedPlace()
    const copy = useCopySynced()

    const blockId: unknown = node.attrs.id

    const handleUnwrap = () => {
        const pos = getPos()
        if (pos === undefined) return
        const { tr, schema } = editor.state
        editor.view.dispatch(tr.replaceWith(pos, pos + node.nodeSize, node.childCount === 0 ? schema.nodes.paragraph!.create() : node.content))
    }

    const editItems = [
        { key: 'unwrap', label: t('synced.unwrap'), icon: <Unlink />, onSelect: handleUnwrap },
        { key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: deleteNode },
    ]
    const items =
        place === null || typeof blockId !== 'string'
            ? []
            : [
                  { key: 'copy', label: t('synced.copy'), icon: <Copy />, onSelect: () => copy({ pageId: place.pageId, blockId }) },
                  ...(place.isEditable ? editItems : []),
              ]

    return (
        <NodeViewWrapper data-slot='synced-block' data-block-id={blockId}>
            <SyncedFrame name={t('synced.original')} items={items}>
                <NodeViewContent />
            </SyncedFrame>
        </NodeViewWrapper>
    )
}
