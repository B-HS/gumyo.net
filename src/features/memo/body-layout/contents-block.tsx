'use client'

import { type Editor } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { useEditorState } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'

const LISTED_LEVELS = 3

type Heading = { pos: number; level: number; text: string }

const listHeadings = ({ state: { doc } }: Editor) => {
    const headings: Heading[] = []
    doc.descendants((node, pos) => {
        const level = Number(node.attrs.level)
        const text = node.type.name === 'heading' ? node.textContent.trim() : ''
        if (text !== '' && level <= LISTED_LEVELS) headings.push({ pos, level, text })
        return !node.isTextblock
    })
    return headings
}

/** The headings of the memo as they are now. A press leads to one. */
export const ContentsBlock: FC<{ editor: Editor }> = ({ editor }) => {
    const t = useTranslations('memo')
    const headings = useEditorState({ editor, selector: ({ editor: current }) => listHeadings(current) })

    const goTo = (pos: number) => {
        const { state, view } = editor
        const heading = view.nodeDOM(pos)
        view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, pos + 1)))
        if (heading instanceof HTMLElement) heading.scrollIntoView({ block: 'start' })
        if (editor.isEditable) view.focus()
    }

    if (headings.length === 0) return <p className='py-0.5 text-xs leading-5 text-muted-foreground'>{t('layout.contentsEmpty')}</p>

    return (
        <nav aria-label={t('blockName.tableOfContents')} className='w-full min-w-0'>
            <ul className='memo-contents'>
                {headings.map(({ pos, level, text }) => (
                    <li key={pos} data-level={level}>
                        <button type='button' onClick={() => goTo(pos)}>
                            {text}
                        </button>
                    </li>
                ))}
            </ul>
        </nav>
    )
}
