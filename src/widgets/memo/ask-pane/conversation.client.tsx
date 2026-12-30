'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Bubble } from '@sharpening/core/components/bubble'
import { Button } from '@sharpening/core/components/button'
import { type AskRange, EVERYWHERE, readAskRange, toAskScope, toRangeKey } from '@entities/memo/ask/ask-scope'
import { askMessagesQueryOptions, asksQueryOptions } from '@entities/memo/ask/ask.query'
import type { AskMessage, AskSource } from '@entities/memo/ask/ask.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { AiChatInput } from '@features/ai-chat/ai-chat-input'
import { AiChatMessageList } from '@features/ai-chat/ai-chat-message-list'
import { AiChatModelBar } from '@features/ai-chat/ai-chat-model-bar'
import { AskAnswer } from '@features/memo/ask/ask-answer'
import { useAskRun, useAskRuns } from '@features/memo/ask/ask-runs-provider'
import { useAiChoices } from '@features/memo/ask/use-ai-choices'
import { useAskCommands } from '@features/memo/ask/use-ask-commands'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { useRanges } from '@features/memo/ask/use-ranges'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { QUESTION_MAX_LENGTH } from '@shared/memo/constants/site'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { AiConnections } from '@widgets/memo/settings-pane/ai-connections.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ConversationProps = {
    askId: string
    /** The memo beside it, which can take an answer and be asked about alone. */
    currentPage: MemoPage | null
    canInsert?: boolean
    onStart?: () => void
    onSourceOpen: (source: AskSource) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

type ShownMessage = Pick<AskMessage, 'id' | 'role' | 'content' | 'sources' | 'usedVectors' | 'coverage'> & {
    answer: AskMessage | null
    question: string
}

const RUNNING_QUESTION_ID = 'running-question'
const RUNNING_ANSWER_ID = 'running-answer'
const SKELETON_COUNT = 3

/** Questions about the memos with their answers, and the box to ask the next one. The first time it lets the user choose an AI. */
export const Conversation: FC<ConversationProps> = ({ askId, currentPage, canInsert = false, onStart, onSourceOpen, onDialogOpen }) => {
    const [question, setQuestion] = useState('')
    const [draftRange, setDraftRange] = useState<AskRange>(EVERYWHERE)
    const [savingId, setSavingId] = useState<string | null>(null)

    const t = useTranslations('memo')
    const isMobile = useIsMobile()
    const runs = useAskRuns()
    const run = useAskRun(askId)
    const { options, chosen, isLoading, hasAny, choose } = useAiChoices()
    const { changeScope, saveAnswer, insertAnswer } = useAskCommands()
    const getError = useAskError()
    const { data: asks } = useInfiniteQuery(asksQueryOptions())
    const { data: messages, isError, refetch } = useQuery(askMessagesQueryOptions(askId))

    const ask = asks?.pages.flatMap(({ items }) => items).find(({ id }) => id === askId)
    const range = ask === undefined ? draftRange : readAskRange(ask.scope)
    const ranges = useRanges(currentPage, range)

    if (!hasAny && !isLoading)
        return (
            <ScrollFrame data-slot='ask-setup' className='flex-1' contentClassName='flex flex-col'>
                <div className='flex shrink-0 flex-col gap-1 border-b border-border px-3.5 py-3'>
                    <p className='text-sm leading-6 font-semibold'>{t('askSetupTitle')}</p>
                    <p className='text-xs leading-relaxed text-muted-foreground'>{t('askSetupDescription')}</p>
                </div>
                <AiConnections onDialogOpen={onDialogOpen} />
            </ScrollFrame>
        )

    const isRunning = run !== null && run.error === null
    const stored = messages ?? []

    const handleAsk = (content: string) => {
        if (chosen === null || messages === undefined) return
        setQuestion('')
        void runs.ask({ askId, question: content, choice: chosen.choice, scope: toAskScope(draftRange), isNew: stored.length === 0 })
        onStart?.()
    }

    const handleRangeChange = (key: string) => {
        const next = ranges.find((option) => option.key === key)?.range
        if (next === undefined) return
        if (ask === undefined) setDraftRange(next)
        else void changeScope(askId, toAskScope(next))
    }

    const handleStop = () => {
        if (run !== null && question === '') setQuestion(run.request.question)
        runs.cancel(askId)
    }

    const keepAnswer = async (answer: AskMessage, task: () => Promise<boolean>) => {
        setSavingId(answer.id)
        await task()
        setSavingId(null)
    }

    const shown: readonly ShownMessage[] = [
        ...stored.map((message, index) => ({
            ...message,
            answer: message.role === 'assistant' ? message : null,
            question: stored[index - 1]?.content ?? '',
        })),
        ...(run === null
            ? []
            : [{ id: RUNNING_QUESTION_ID, role: 'user', content: run.request.question, sources: [], answer: null, question: '' } as const]),
        ...(run === null || run.found === null
            ? []
            : [{ id: RUNNING_ANSWER_ID, role: 'assistant', content: run.text, ...run.found, answer: null, question: '' } as const]),
    ]

    const renderMessage = ({ role, content, sources, usedVectors, coverage, answer, question: asked }: ShownMessage) => {
        if (role === 'user')
            return (
                <Bubble roleVariant='user' className='ms-auto w-fit max-w-[min(85%,40rem)] wrap-anywhere whitespace-pre-wrap'>
                    <span className='sr-only'>{t('askQuestion')}</span>
                    {content}
                </Bubble>
            )

        return (
            <AskAnswer
                content={content}
                sources={sources}
                usedVectors={usedVectors}
                coverage={coverage}
                onSourceOpen={onSourceOpen}
                actions={
                    answer === null
                        ? undefined
                        : {
                              isBusy: savingId !== null,
                              onSave: () => void keepAnswer(answer, () => saveAnswer(answer, asked)),
                              onInsert:
                                  currentPage === null || !canInsert
                                      ? undefined
                                      : () => void keepAnswer(answer, () => insertAnswer(answer, currentPage)),
                          }
                }
            />
        )
    }

    const renderError = () => {
        if (messages === undefined && isError)
            return (
                <LoadError
                    title={t('askLoadFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    isActionFitted
                    className='p-0'
                    onRetry={() => void refetch()}
                />
            )
        if (run === null || run.error === null) return null
        return (
            <LoadError
                title={t('askFailedTitle')}
                description={getError(run.error)}
                retryLabel={t('askAgain')}
                isActionFitted
                className='p-0'
                secondaryAction={
                    <Button type='button' size='sm' variant='ghost' onClick={handleStop}>
                        {t('askPutAway')}
                    </Button>
                }
                onRetry={() => void runs.ask({ ...run.request, choice: chosen?.choice ?? run.request.choice })}
            />
        )
    }

    return (
        <div data-slot='conversation' className='flex min-h-0 min-w-0 flex-1 flex-col'>
            <AiChatModelBar
                label={t('askOptions')}
                fields={[
                    {
                        id: 'range',
                        label: t('askRange'),
                        value: range === null ? '' : toRangeKey(range),
                        options: ranges.map(({ key, label }) => ({ value: key, label })),
                        placeholder: range === null ? t('askRangeOther') : undefined,
                        isDisabled: isRunning,
                        onValueChange: handleRangeChange,
                    },
                    {
                        id: 'ai',
                        label: t('askModel'),
                        value: chosen?.key ?? '',
                        options: options.map(({ key, label }) => ({ value: key, label })),
                        placeholder: isLoading ? t('askModelLoading') : t('askModelNone'),
                        isDisabled: options.length === 0,
                        onValueChange: choose,
                    },
                ]}
            />
            {messages === undefined && !isError ? (
                <div className='flex min-h-0 flex-1 flex-col'>
                    <ListSkeleton label={t('ask')} count={SKELETON_COUNT} />
                </div>
            ) : (
                <AiChatMessageList
                    messages={shown}
                    renderMessage={renderMessage}
                    isPending={isRunning && run.text === ''}
                    isStreaming={isRunning}
                    labels={{
                        list: t('ask'),
                        pending: t(run?.found ? 'askWriting' : 'askFinding'),
                        user: t('askQuestion'),
                        assistant: t('askAnswer'),
                        markdown: { checked: t('askChecked'), unchecked: t('askUnchecked') },
                    }}
                    empty={<EmptyState title={t('askEmptyTitle')} description={t('askEmptyDescription')} />}
                    error={renderError()}
                    className='flex-1'
                />
            )}
            <AiChatInput
                value={question}
                label={t('askQuestion')}
                placeholder={t('askPlaceholder')}
                maxLength={QUESTION_MAX_LENGTH}
                canSubmitWithEnter={!isMobile}
                isDisabled={chosen === null || messages === undefined}
                isBusy={isRunning}
                actions={[{ label: t('askSend'), icon: <Send />, onSubmit: handleAsk }]}
                cancel={{ label: t('askStop'), onCancel: handleStop }}
                onValueChange={setQuestion}
            />
        </div>
    )
}
