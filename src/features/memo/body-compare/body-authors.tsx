'use client'

import { Extension } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { EditorContent, useEditor } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { AuthoredBody } from '@features/memo/body-compare/find-authors'
import { createViewedExtensions } from '@features/memo/body-editor/create-viewed-extensions'

type BodyAuthorsProps = {
    /** Read once. Give another text another `key`. */
    authored: AuthoredBody
    label: string
}

const TONE_COUNT = 6

const createAuthorExtension = ({ authors, ranges }: AuthoredBody) =>
    Extension.create({
        name: 'bodyAuthors',
        addProseMirrorPlugins: () => [
            new Plugin({
                props: {
                    decorations: ({ doc }) =>
                        DecorationSet.create(
                            doc,
                            ranges.map(({ from, to, author }) =>
                                Decoration.node(from, to, {
                                    'class': 'memo-authored',
                                    'data-peer-tone': `${author % TONE_COUNT}`,
                                    'title': authors[author] ?? '',
                                }),
                            ),
                        ),
                },
            }),
        ],
    })

/** The text of a memo with a color for everybody who has written a part of it. It is only read. */
export const BodyAuthors: FC<BodyAuthorsProps> = ({ authored, label }) => {
    const t = useTranslations('memo')
    const [extensions] = useState(() => [...createViewedExtensions(t), createAuthorExtension(authored)])

    const editor = useEditor({
        extensions,
        content: authored.content,
        editable: false,
        immediatelyRender: false,
        shouldRerenderOnTransaction: false,
        editorProps: { attributes: { 'role': 'document', 'aria-label': label, 'class': 'memo-body memo-comparison outline-none' } },
    })

    return (
        <>
            <div className='flex flex-col gap-2 border-y border-border py-2.5'>
                <ul aria-label={t('versionAuthors')} className='flex flex-wrap gap-x-4 gap-y-1.5'>
                    {authored.authors.map((name, index) => (
                        <li key={name} data-peer-tone={index % TONE_COUNT} className='flex min-w-0 items-center gap-2 text-xs leading-normal'>
                            <span aria-hidden='true' className='size-2.5 shrink-0 bg-(--memo-peer)' />
                            <span className='truncate'>{name}</span>
                        </li>
                    ))}
                </ul>
                <p className='text-2xs leading-normal text-muted-foreground'>{t('versionAuthorsHint')}</p>
            </div>
            <EditorContent editor={editor} data-slot='body-authors' />
        </>
    )
}
