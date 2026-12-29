'use client'

import type { NodeViewProps } from '@tiptap/react'
import type { FC } from 'react'
import { SyncedCopy } from '@features/memo/synced-block/synced-copy'
import { SyncedOriginal } from '@features/memo/synced-block/synced-original'

/** A block that shows the same content in several places. */
export const SyncedBlock: FC<NodeViewProps> = (props) => {
    const { sourcePageId, sourceBlockId }: Record<string, unknown> = props.node.attrs
    if (typeof sourcePageId !== 'string' || typeof sourceBlockId !== 'string') return <SyncedOriginal {...props} />
    return <SyncedCopy {...props} source={{ pageId: sourcePageId, blockId: sourceBlockId }} />
}
