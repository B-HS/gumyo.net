'use client'

import type { Editor } from '@tiptap/core'
import { User, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import { createMentionHref, EVERYBODY, findMentioned } from '@entities/memo/comment/mention-text'
import { CursorMenu, type CursorQuery, type KeyHandler } from '@features/memo/body-editor/cursor-menu'
import { readPersonQuery } from '@features/memo/body-editor/cursor-query'

type MentionMenuProps = { editor: Editor; people: readonly MemoPerson[]; keyHandlerRef: RefObject<KeyHandler | null> }

const LIMIT = 8
const LINK = 'link'

/** The people who see the memo, for a name after an `@`. The hub tells whoever is called in the text. */
export const MentionMenu: FC<MentionMenuProps> = ({ editor, people, keyHandlerRef }) => {
    const t = useTranslations('memo')
    const callable = [...people, { id: EVERYBODY, name: t('comment.everybody') }]

    const handleSelect = (id: string, { from, to }: CursorQuery) => {
        const person = callable.find((other) => other.id === id)
        if (person === undefined) return
        editor
            .chain()
            .focus()
            .insertContentAt({ from, to }, [
                { type: 'text', text: `@${person.name}`, marks: [{ type: LINK, attrs: { href: createMentionHref(id) } }] },
                { type: 'text', text: ' ' },
            ])
            .unsetMark(LINK)
            .run()
    }

    if (people.length === 0) return null

    return (
        <CursorMenu
            editor={editor}
            label={t('comment.people')}
            keyHandlerRef={keyHandlerRef}
            readQuery={readPersonQuery}
            listItems={(text) =>
                findMentioned(callable, text)
                    .slice(0, LIMIT)
                    .map(({ id, name }) => ({ id, label: name, Icon: id === EVERYBODY ? Users : User }))
            }
            onSelect={handleSelect}
        />
    )
}
