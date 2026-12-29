'use client'

import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { EditorContent, useEditor } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { BodyChange, BodyChangeRange, BodyComparison as Comparison } from '@features/memo/body-compare/compare-bodies'
import { createViewedExtensions } from '@features/memo/body-editor/create-viewed-extensions'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'

type BodyComparisonProps = {
    /** Read once. Give another comparison another `key`. */
    comparison: Pick<Comparison, 'content' | 'ranges'>
    label: string
    /** Leaves out the blocks in which nothing has changed. */
    isChangedOnly: boolean
}

const CHANGE_CLASS: Record<BodyChange, string> = { added: 'is-added', removed: 'is-removed', same: 'is-same' }

const createChangeExtension = (ranges: readonly BodyChangeRange[]) =>
    Extension.create({
        name: 'bodyChanges',
        addProseMirrorPlugins: () => [
            new Plugin({
                props: {
                    decorations: ({ doc }) =>
                        DecorationSet.create(
                            doc,
                            ranges.map(({ from, to, change }) => Decoration.node(from, to, { class: CHANGE_CLASS[change] })),
                        ),
                },
            }),
        ],
    })

/** An earlier text of a memo, with what was added and what was removed. It is only read. */
export const BodyComparison: FC<BodyComparisonProps> = ({ comparison: { content, ranges }, label, isChangedOnly }) => {
    const t = useTranslations('memo')
    const [extensions] = useState(() => [...createViewedExtensions(t), createChangeExtension(ranges)])

    const editor = useEditor({
        extensions,
        content,
        editable: false,
        immediatelyRender: false,
        shouldRerenderOnTransaction: false,
        editorProps: {
            attributes: { 'role': 'document', 'aria-label': label, 'class': 'memo-body memo-comparison outline-none' },
            handleClick: (_view, _pos, event) => {
                const href = event.target instanceof Element ? event.target.closest('a[href]')?.getAttribute('href') : null
                if (!href) return false
                openBodyLink(href)
                return true
            },
        },
    })

    return <EditorContent editor={editor} data-slot='body-comparison' className={cn(isChangedOnly && 'is-changed-only')} />
}
