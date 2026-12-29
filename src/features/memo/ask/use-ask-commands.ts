'use client'

import { type InfiniteData, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { createAnswerMarkdown } from '@entities/memo/ask/answer-text'
import { askApi } from '@entities/memo/ask/ask.api'
import { asksQueryOptions } from '@entities/memo/ask/ask.query'
import type { Ask, AskMessage, AskScope } from '@entities/memo/ask/ask.schema'
import { bodyApi } from '@entities/memo/body/body.api'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { truncateText } from '@shared/lib/truncate-text'
import { createPageHref } from '@shared/memo/lib/memo-route'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

type AskPage = Awaited<ReturnType<typeof askApi.list>>

const TITLE_LENGTH = 60

/** What the user can do with conversations and answers. All of it needs a connection. Each resolves to `false` when it did not work. */
export const useAskCommands = () => {
    const queryClient = useQueryClient()
    const store = useMemoStore()
    const t = useTranslations('memo')

    const run = async (task: () => Promise<unknown>, failure: string) => {
        try {
            await task()
            return true
        } catch {
            toast.error(failure)
            return false
        }
    }

    const showChange = (changed: Ask) =>
        queryClient.setQueryData<InfiniteData<AskPage, string>>(
            asksQueryOptions().queryKey,
            (former) =>
                former && {
                    ...former,
                    pages: former.pages.map((page) => ({ ...page, items: page.items.map((ask) => (ask.id === changed.id ? changed : ask)) })),
                },
        )

    const change = (id: string, changes: { title?: string; scope?: AskScope | null }) =>
        run(async () => void showChange(await askApi.change(id, changes)), t('askChangeFailed'))

    return {
        rename: (id: string, title: string) => change(id, { title }),
        changeScope: (id: string, scope: AskScope | null) => change(id, { scope }),
        remove: (id: string) =>
            run(async () => {
                await askApi.remove(id)
                queryClient.removeQueries({ queryKey: MEMO_QUERY_KEY.ASK_MESSAGES(id) })
                await queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.ASKS })
            }, t('askChangeFailed')),
        /** Makes a memo of an answer, named after the question. */
        saveAnswer: (answer: AskMessage, question: string) =>
            run(async () => {
                const id = crypto.randomUUID()
                const title = truncateText(question, TITLE_LENGTH)
                await bodyApi.createFromMarkdown({ id, title, markdown: createAnswerMarkdown(answer, t('askSourcesLabel')) })
                void store.sync()
                toast(t('askSaved'), {
                    action: { label: t('quickNoteOpen'), onClick: () => void openHref(createPageHref(id, { type: 'all' })) },
                })
            }, t('askSaveFailed')),
        /** Writes an answer below the text of a memo. */
        insertAnswer: (answer: AskMessage, page: MemoPage) =>
            run(async () => {
                await bodyApi.appendMarkdown(page.id, createAnswerMarkdown(answer, t('askSourcesLabel')))
                void store.sync()
                toast(t('askInserted'))
            }, t('askSaveFailed')),
    }
}
