'use client'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import {
    isAiJobPending,
    tripAiConversationQueryOptions,
    tripAiModelsQueryOptions,
    useApplyAiProposal,
    useCreateAiJob,
    useDecideAiProposal,
    useRetryAiJob,
} from '@entities/trip/ai/ai.query'
import type { AiConversation, AiMessage } from '@entities/trip/ai/ai.type'
import { AI_JOB_ERROR_MESSAGE, aiProviderSchema } from '@entities/trip/ai/ai.validate'
import { useTripDetail } from '@entities/trip/trip/trip.query'
import { AiChatInput } from '@features/ai-chat/ai-chat-input'
import { AiChatMessageList } from '@features/ai-chat/ai-chat-message-list'
import { AiChatModelBar } from '@features/ai-chat/ai-chat-model-bar'
import { AiProposalReview } from '@features/trip/ai-proposal-review/ai-proposal-review'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import type { Locale } from '@shared/i18n/locale'
import { Link } from '@shared/i18n/navigation'
import { parseStoredJson } from '@shared/lib/parse-stored-json'
import { truncateText } from '@shared/lib/truncate-text'
import {
    AI_MAX_PROMPT_LENGTH,
    AI_PROVIDERS,
    AI_REASONING_EFFORTS,
    type AiJobKind,
    type AiProvider,
    type AiReasoningEffort,
    isAiProvider,
} from '@shared/trip/constants/ai'
import { AI_SETTINGS_PATH } from '@shared/trip/constants/route'
import { translateError } from '@shared/trip/lib/translate-error'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { Section } from '@shared/ui/section'

export type AiAssistantProps = {
    tripId: string
    canEdit: boolean
    /** Providers that the user has saved a key for. Pass the names only, never the keys. */
    configuredProviders: readonly AiProvider[]
}

export const AI_CHOICE_STORAGE_KEY = 'trip-ai-model'

const NO_REASONING = 'none'
const NO_MODEL = ''
const FAILED_QUESTION_MAX_LENGTH = 60

const MARKDOWN_LABELS = {
    ko: { checked: '완료', unchecked: '미완료' },
    ja: { checked: '完了', unchecked: '未完了' },
    en: { checked: 'Done', unchecked: 'Not done' },
} as const satisfies Record<Locale, { checked: string; unchecked: string }>

const aiChoiceSchema = z.object({ provider: aiProviderSchema, model: z.string() })

const storeChoice = (choice: z.infer<typeof aiChoiceSchema>) => writeStoredValue(AI_CHOICE_STORAGE_KEY, JSON.stringify(choice))

const findJob = (conversation: AiConversation | undefined, { jobId }: AiMessage) => conversation?.jobs.find(({ id }) => id === jobId)

/**
 * AI section below a trip. Members who can only view the trip can ask too, and `canEdit` adds the buttons that decide a proposal.
 * Enter starts a new line, because every request is paid for by the user.
 */
export const AiAssistant: FC<AiAssistantProps> = ({ tripId, canEdit, configuredProviders }) => {
    const sectionRef = useRef<HTMLDivElement>(null)

    const t = useTranslations('ai')
    const tCommon = useTranslations('common')
    const tMessage = useTranslations()
    const locale = useLocale()
    const choice = parseStoredJson(useStoredValue(AI_CHOICE_STORAGE_KEY), aiChoiceSchema)
    const [reasoningEffort, setReasoningEffort] = useState<AiReasoningEffort | null>(null)
    const [prompt, setPrompt] = useState('')
    const [conversationId, setConversationId] = useState<string | null>(null)

    const provider = configuredProviders.find((item) => item === choice?.provider) ?? configuredProviders[0]
    const modelsQuery = useQuery({ ...tripAiModelsQueryOptions(provider ?? AI_PROVIDERS[0]), enabled: provider !== undefined })
    const conversationQuery = useQuery(tripAiConversationQueryOptions(conversationId))
    const { data: trip } = useTripDetail(tripId)
    const createJob = useCreateAiJob()
    const retryJob = useRetryAiJob()
    const decideProposal = useDecideAiProposal()
    const applyProposal = useApplyAiProposal()

    if (provider === undefined)
        return (
            <Section title={t('title')} description={t('description')}>
                <EmptyState
                    size='section'
                    title={tMessage('error.aiKeyRequired')}
                    action={
                        <Button asChild variant='outline' size='sm'>
                            <Link href={AI_SETTINGS_PATH}>{t('openSettings')}</Link>
                        </Button>
                    }
                />
            </Section>
        )

    const models = modelsQuery.data ?? []
    const selectedModel = models.find(({ id }) => id === choice?.model) ?? models[0]
    const efforts = selectedModel?.reasoningEfforts ?? []

    const conversation = conversationQuery.data
    const pendingJobs = conversation?.jobs.filter(isAiJobPending) ?? []
    const failedJobs = conversation?.jobs.filter(({ status }) => status === 'failed').toReversed() ?? []
    const proposal = conversation?.proposals[0]
    const messages =
        conversation?.messages.map((message) =>
            message.role === 'assistant' && findJob(conversation, message)?.kind === 'proposal'
                ? { ...message, content: t('proposalMessage') }
                : message,
        ) ?? []

    const handleProviderChange = (value: string) => {
        if (!isAiProvider(value)) return
        setReasoningEffort(null)
        storeChoice({ provider: value, model: NO_MODEL })
    }

    const handleModelChange = (model: string) => {
        const nextEfforts = models.find(({ id }) => id === model)?.reasoningEfforts ?? []
        setReasoningEffort((effort) => (effort !== null && nextEfforts.includes(effort) ? effort : null))
        storeChoice({ provider, model })
    }

    const ask = (kind: AiJobKind) => (text: string) => {
        if (!selectedModel) return
        createJob.mutate(
            { tripId, conversationId: conversationId ?? undefined, provider, model: selectedModel.id, reasoningEffort, prompt: text, kind },
            {
                onSuccess: (job) => {
                    setConversationId(job.conversationId)
                    setPrompt((current) => (current.trim() === text ? '' : current))
                },
            },
        )
    }

    const getQuestion = (messageId: string) =>
        truncateText(messages.find(({ id }) => id === messageId)?.content ?? '', FAILED_QUESTION_MAX_LENGTH, { ellipsis: '…' })

    const failures = failedJobs.map(({ id, userMessageId, errorCode }) => (
        <LoadError
            key={id}
            title={[t('failed'), getQuestion(userMessageId)].filter(Boolean).join(' · ')}
            description={tMessage(AI_JOB_ERROR_MESSAGE[errorCode ?? 'AI_JOB_FAILED'])}
            retryLabel={t('resend')}
            nextFocusRef={sectionRef}
            isActionFitted
            className='p-0'
            onRetry={() => retryJob.mutateAsync(id)}
        />
    ))

    const conversationError =
        conversationQuery.isError && !conversation ? (
            <LoadError
                title={translateError(tMessage, conversationQuery.error)}
                description={tCommon('retryDescription')}
                retryLabel={tCommon('actions.retry')}
                nextFocusRef={sectionRef}
                isActionFitted
                className='p-0'
                onRetry={() => conversationQuery.refetch()}
            />
        ) : null

    return (
        <div ref={sectionRef} tabIndex={-1} data-slot='ai-assistant' className='flex min-w-0 flex-col focus-visible:-outline-offset-1'>
            <Section title={t('title')} description={t('description')}>
                <AiChatModelBar
                    label={t('title')}
                    fields={[
                        {
                            id: 'provider',
                            label: t('provider'),
                            value: provider,
                            options: AI_PROVIDERS.map((value) => ({
                                value,
                                label: AI_PROVIDER_LABEL[value],
                                isDisabled: !configuredProviders.includes(value),
                            })),
                            onValueChange: handleProviderChange,
                        },
                        {
                            id: 'model',
                            label: t('model'),
                            value: selectedModel?.id ?? NO_MODEL,
                            options: models.map(({ id, displayName }) => ({ value: id, label: displayName })),
                            placeholder: modelsQuery.isSuccess && models.length === 0 ? t('emptyModels') : t('model'),
                            isDisabled: models.length === 0,
                            onValueChange: handleModelChange,
                        },
                        {
                            id: 'reasoning',
                            label: t('reasoning'),
                            value: reasoningEffort ?? NO_REASONING,
                            options: [{ value: NO_REASONING, label: t('reasoningNone') }, ...efforts.map((value) => ({ value, label: value }))],
                            isDisabled: efforts.length === 0,
                            onValueChange: (value) => setReasoningEffort(AI_REASONING_EFFORTS.find((effort) => effort === value) ?? null),
                        },
                    ]}
                />
                {modelsQuery.isError && !modelsQuery.data ? (
                    <LoadError
                        title={t('modelsFailed')}
                        description={translateError(tMessage, modelsQuery.error)}
                        retryLabel={tCommon('actions.retry')}
                        nextFocusRef={sectionRef}
                        className='border-b border-border'
                        onRetry={() => modelsQuery.refetch()}
                    />
                ) : null}
                <AiChatMessageList
                    messages={messages}
                    isPending={pendingJobs.length > 0 || conversationQuery.isLoading}
                    labels={{
                        list: t('title'),
                        pending: t(pendingJobs.some(({ status }) => status === 'running') ? 'running' : 'queued'),
                        user: t('messageRoleUser'),
                        assistant: t('messageRoleAssistant'),
                        markdown: MARKDOWN_LABELS[locale],
                        scrollToEnd: t('scrollToEnd'),
                        answerActions: { copy: t('copyAnswer'), copied: t('answerCopied'), copyFailed: tCommon('copyFailed') },
                    }}
                    empty={<EmptyState size='section' title={t('emptyTitle')} description={t('emptyDescription')} />}
                    error={conversationError ?? (failures.length > 0 ? failures : null)}
                    className='max-h-112'
                />
                <AiChatInput
                    value={prompt}
                    label={t('prompt')}
                    placeholder={t('promptPlaceholder')}
                    maxLength={AI_MAX_PROMPT_LENGTH}
                    canSubmitWithEnter={false}
                    isDisabled={!selectedModel}
                    isBusy={createJob.isPending}
                    actions={[
                        { label: t('ask'), onSubmit: ask('question') },
                        { label: t('propose'), onSubmit: ask('proposal') },
                    ]}
                    onValueChange={setPrompt}
                />
            </Section>
            {proposal ? (
                <AiProposalReview
                    key={proposal.id}
                    proposal={proposal}
                    trip={trip}
                    canEdit={canEdit}
                    isPending={decideProposal.isPending || applyProposal.isPending}
                    onDecide={(decision) => decideProposal.mutate({ proposalId: proposal.id, decision })}
                    onApply={() => applyProposal.mutate({ proposalId: proposal.id, isPublic: trip?.isPublic ?? true })}
                />
            ) : null}
        </div>
    )
}
