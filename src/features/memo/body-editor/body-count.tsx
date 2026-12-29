'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { CountText } from '@shared/ui/count-text'

type BodyCountProps = { editor: Editor }

const countCharacters = (text: string) => Array.from(text).length

/** How many characters the text has. */
export const BodyCount: FC<BodyCountProps> = ({ editor }) => {
    const t = useTranslations('memo')
    const document = useEditorState({ editor, selector: ({ editor: current }) => current.state.doc, equalityFn: (a, b) => b !== null && a.eq(b) })

    return <CountText label={t('characters')} value={countCharacters(document.textContent)} unit={t('charactersUnit')} />
}
