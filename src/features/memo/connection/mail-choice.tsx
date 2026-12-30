'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { Mail } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { ConnectionTarget } from '@entities/hub-memo/hub-memo.schema'
import { mailboxSearchQueryOptions } from '@entities/mailbox/mailbox-message.query'
import { useDebounce } from '@shared/hooks/use-debounce'
import { ChoiceList } from '@shared/ui/choice-list'

type MailChoiceProps = { isDisabled: boolean; onChoose: (target: ConnectionTarget) => void }

const CHOICE_LIMIT = 30
const QUERY_DELAY_MS = 300
const DAYS_BACK = 14
const DAY_MS = 86_400_000

/** The mail of every account. Without words it is that of the last two weeks. */
export const MailChoice: FC<MailChoiceProps> = ({ isDisabled, onChoose }) => {
    const [text, setText] = useState('')
    const [dateFrom] = useState(() => new Date(Date.now() - DAYS_BACK * DAY_MS).toISOString())

    const t = useTranslations('memo')
    const locale = useLocale()
    const words = useDebounce(text.trim(), QUERY_DELAY_MS)
    const { data, isPending } = useInfiniteQuery(mailboxSearchQueryOptions({ ...(words === '' ? { dateFrom } : { q: words }), limit: CHOICE_LIMIT }))
    const messages = data?.pages.flatMap((found) => found.data).slice(0, CHOICE_LIMIT) ?? []

    const formatDay = (value: string | null) =>
        value === null ? undefined : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value))

    return (
        <ChoiceList
            label={t('connection.mailSearch')}
            text={text}
            onTextChange={setText}
            choices={messages.map(({ id, subject, fromAddress, receivedAt, sentAt }) => ({
                id: String(id),
                title: subject ?? t('connection.mailUntitled'),
                detail: [fromAddress?.name ?? fromAddress?.address, formatDay(receivedAt ?? sentAt)].filter(Boolean).join(', '),
                icon: <Mail aria-hidden='true' />,
            }))}
            isLoading={isPending}
            emptyText={t('connection.mailNone')}
            isDisabled={isDisabled}
            onChoose={(id) => onChoose({ kind: 'mail', messageId: Number(id) })}
        />
    )
}
