'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { asksQueryOptions } from '@entities/memo/ask/ask.query'
import type { AskSource } from '@entities/memo/ask/ask.schema'
import { PaneBack } from '@features/memo/memo-pane/pane-back'
import { ASK_PATH } from '@shared/memo/constants/site'
import { PageBar } from '@shared/ui/page-bar'
import { Conversation } from '@widgets/memo/ask-pane/conversation.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type AskPaneProps = {
    askId: string
    onStart: () => void
    onSourceOpen: (source: AskSource) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** One conversation in the place of the memo. */
export const AskPane: FC<AskPaneProps> = ({ askId, onStart, onSourceOpen, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { data } = useInfiniteQuery(asksQueryOptions())

    const ask = data?.pages.flatMap(({ items }) => items).find(({ id }) => id === askId)

    return (
        <section aria-label={t('ask')} data-slot='ask-pane' className='flex min-w-0 flex-1 flex-col bg-background max-md:h-dvh md:min-h-0'>
            <PageBar
                title={ask === undefined ? t('askNew') : (ask.title ?? t('askUntitled'))}
                titleTag='h2'
                lead={<PaneBack place='list' href={ASK_PATH} label={t('backToList')} />}
            />
            <Conversation key={askId} askId={askId} currentPage={null} onStart={onStart} onSourceOpen={onSourceOpen} onDialogOpen={onDialogOpen} />
        </section>
    )
}
