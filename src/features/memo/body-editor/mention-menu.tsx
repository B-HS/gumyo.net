'use client'

import type { Editor } from '@tiptap/core'
import { CalendarDays, User, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import { createMentionHref, EVERYBODY, findMentioned } from '@entities/memo/comment/mention-text'
import { CursorMenu, type CursorQuery } from '@features/memo/body-editor/cursor-menu'
import { readPersonQuery } from '@features/memo/body-editor/cursor-query'
import { insertPageMention, usePageChoices } from '@features/memo/body-editor/use-page-choices'
import { addDaysToDateOnly, toDateOnly } from '@shared/lib/date-only'
import type { KeyHandler } from '@shared/ui/typing-menu'

type MentionMenuProps = {
    editor: Editor
    /** The memo that the text belongs to. */
    pageId: string
    people: readonly MemoPerson[]
    keyHandlerRef: RefObject<KeyHandler | null>
}

const PEOPLE_LIMIT = 6
const PAGE_LIMIT = 6
const LINK = 'link'
const DAYS = { today: 0, tomorrow: 1, yesterday: -1 } as const
type Day = keyof typeof DAYS
const DAY_NAMES: readonly Day[] = ['today', 'tomorrow', 'yesterday']

/** People, days and memos for a name after an `@`. The hub tells whoever is called in the text. */
export const MentionMenu: FC<MentionMenuProps> = ({ editor, pageId, people, keyHandlerRef }) => {
    const t = useTranslations('memo')
    const listPages = usePageChoices(pageId)
    const callable = people.length === 0 ? [] : [...people, { id: EVERYBODY, name: t('comment.everybody') }]

    const listItems = (text: string) => {
        const word = text.trim().toLowerCase()
        const found = findMentioned(callable, text)
            .slice(0, PEOPLE_LIMIT)
            .map(({ id, name }) => ({ id, label: name, Icon: id === EVERYBODY ? Users : User, group: t('comment.people') }))
        const days = DAY_NAMES.map((day) => ({ id: day, label: t(`mention.${day}`), Icon: CalendarDays, group: t('mention.days') })).filter(
            ({ label }) => label.toLowerCase().startsWith(word),
        )
        const memos = listPages({ text, limit: PAGE_LIMIT }).map((choice) => ({ ...choice, group: t('mention.memos') }))
        return [...found, ...days, ...memos]
    }

    const handleSelect = (id: string, { from, to }: CursorQuery) => {
        const chain = editor.chain().focus()
        const day = DAY_NAMES.find((name) => name === id)
        if (day !== undefined) {
            const date = addDaysToDateOnly(toDateOnly(new Date()), DAYS[day])
            chain
                .insertContentAt({ from, to }, [
                    { type: 'dateMention', attrs: { from: date } },
                    { type: 'text', text: ' ' },
                ])
                .run()
            return
        }
        const person = callable.find((other) => other.id === id)
        if (person === undefined) {
            insertPageMention(chain, { from, to }, id).run()
            return
        }
        chain
            .insertContentAt({ from, to }, [
                { type: 'text', text: `@${person.name}`, marks: [{ type: LINK, attrs: { href: createMentionHref(id) } }] },
                { type: 'text', text: ' ' },
            ])
            .unsetMark(LINK)
            .run()
    }

    return (
        <CursorMenu
            editor={editor}
            label={t('mention.title')}
            keyHandlerRef={keyHandlerRef}
            readQuery={readPersonQuery}
            listItems={listItems}
            onSelect={handleSelect}
        />
    )
}
