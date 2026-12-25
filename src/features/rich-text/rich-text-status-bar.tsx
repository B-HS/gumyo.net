'use client'

import { findChildren } from '@tiptap/core'
import { useEditorState, type Editor } from '@tiptap/react'
import type { FC } from 'react'
import type { RichTextStatusLabels } from '@features/rich-text/rich-text-editor.type'
import type { RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import { RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'
import { CountText } from '@shared/ui/count-text'
import { RatioText } from '@shared/ui/ratio-text'

export type RichTextStatusBarProps = { editor: Editor; policy: RichTextPolicy; labels: RichTextStatusLabels }

/**
 * Counts of the document. `labels.characters` follows the number as a unit, so a language that puts a space there starts the label with one.
 */
export const RichTextStatusBar: FC<RichTextStatusBarProps> = ({ editor, policy, labels }) => {
    const { imageCount, characterCount } = useEditorState({
        editor,
        selector: ({ editor: { state } }) => ({
            imageCount: findChildren(state.doc, ({ type }) => type.name === RICH_TEXT_NODE_TYPE.IMAGE).length,
            characterCount: state.doc.textContent.length,
        }),
    })

    return (
        <div
            data-slot='rich-text-status-bar'
            role='group'
            aria-label={labels.status}
            className='flex h-8 shrink-0 items-center justify-between gap-3 border-t border-border bg-muted/20 px-3.5'>
            {policy.maxImages === undefined ? (
                <CountText label={labels.images} value={imageCount} />
            ) : (
                <RatioText label={labels.images} value={imageCount} total={policy.maxImages} />
            )}
            <CountText value={characterCount} unit={labels.characters} />
        </div>
    )
}
