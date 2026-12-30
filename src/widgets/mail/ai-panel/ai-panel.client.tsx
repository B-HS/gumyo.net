'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BotMessageSquare, Clock, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Toggle } from '@sharpening/core/components/toggle'
import { useRefreshAiModels } from '@entities/ai/ai.query'
import { aiModelsQueryOptions, aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import type { AiProviderName } from '@entities/ai/ai.type'
import {
    aiSessionMessagesQueryOptions,
    aiSessionsQueryOptions,
    useCreateAiSession,
    useDeleteAiSession,
    useUpdateAiSession,
} from '@entities/mail/ai-session/ai-session.query'
import { AI_CHAT_ERROR_CODE } from '@entities/mail/ai-session/ai-session.schema'
import { useAiSessionStream } from '@entities/mail/ai-session/use-ai-session-stream'
import { mailboxFoldersQueryOptions } from '@entities/mailbox/mailbox-folder.query'
import { AiInput } from '@features/mail/ai-input/ai-input'
import { AiEmpty } from '@features/mail/ai-messages/ai-empty'
import { AiMessages } from '@features/mail/ai-messages/ai-messages'
import { AiModelBar } from '@features/mail/ai-model-bar/ai-model-bar'
import { AiProviderMenu } from '@features/mail/ai-model-bar/ai-provider-menu'
import { AiSessionList } from '@features/mail/ai-session-list/ai-session-list'
import { AiContextChip } from '@features/mail/ai-status/ai-context-chip'
import { AiSkeleton } from '@features/mail/ai-status/ai-skeleton'
import { AiUnavailable } from '@features/mail/ai-status/ai-unavailable'
import { getFolderLabelKey } from '@features/mail/folder-label/folder-label'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { buildContext, prepareMessageTexts } from '@widgets/mail/ai-context/ai-prompt'
import { useMailContext } from '@widgets/mail/ai-context/use-mail-context'

const AI_FEATURE_KEY = 'mail'
const AI_CONNECTION_STALE_TIME_MS = 5 * 60_000
const SESSION_TITLE_MAX_LENGTH = 60

export type AiPanelProps = {
    open: boolean
    onClose: () => void
    accountId: number | undefined
    folderId: number | undefined
    folderName: string | null
    messageId: number | undefined
    isStarredView?: boolean
}

/** Assistant that answers from the opened mail or folder. It keeps its conversation while `open` is false, but reads no mail then. */
export const AiPanel: FC<AiPanelProps> = ({ open, onClose, accountId, folderId, folderName, messageId, isStarredView = false }) => {
    const isCreatingSessionRef = useRef(false)
    const conversationRef = useRef(0)

    const [selectedProvider, setSelectedProvider] = useState<AiProviderName | null>(null)
    const [selectedModelId, setSelectedModelId] = useState<string | null>(null)
    const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
    const [isHistoryOpen, setIsHistoryOpen] = useState(false)

    const queryClient = useQueryClient()
    const tMail = useTranslations('mail')
    const t = useTranslations('mail.ai')
    const getMailErrorMessage = useMailErrorMessage()

    const providersQuery = useQuery({ ...aiProvidersQueryOptions(), staleTime: AI_CONNECTION_STALE_TIME_MS })
    const activeProviders = (providersQuery.data ?? []).filter(({ status }) => status === 'active')
    const activeProvider = selectedProvider ?? activeProviders[0]?.provider ?? null

    const modelsQuery = useQuery({ ...aiModelsQueryOptions(activeProvider ?? undefined), staleTime: AI_CONNECTION_STALE_TIME_MS })
    const models = modelsQuery.data ?? []
    const activeModelId = (models.find(({ modelId }) => modelId === selectedModelId) ?? models[0])?.modelId ?? null
    const refreshModels = useRefreshAiModels({ toErrorMessage: () => undefined })

    const sessionsQuery = useQuery(aiSessionsQueryOptions(AI_FEATURE_KEY))
    const sessions = sessionsQuery.data ?? []
    const createSession = useCreateAiSession()
    const deleteSession = useDeleteAiSession(AI_FEATURE_KEY)
    const { mutate: discardSession } = useDeleteAiSession(AI_FEATURE_KEY, { isSilent: true })
    const updateSession = useUpdateAiSession()

    const { data: folders } = useQuery(mailboxFoldersQueryOptions(accountId))
    const selectedFolder = folders?.find(({ id }) => id === folderId)
    const folderLabelKey = selectedFolder && getFolderLabelKey(selectedFolder)
    const folderLabel = folderLabelKey ? tMail(folderLabelKey) : folderName

    const { state, contextMessages, isCollecting, hasContext } = useMailContext({
        open,
        accountId,
        folderId: isStarredView ? undefined : folderId,
        folderName: isStarredView ? null : folderLabel,
        messageId,
    })
    const { turns, status, error, send, stop, reset, hydrate, retry } = useAiSessionStream()

    const quoteToggleLabel = tMail('quoteToggle')
    const isStreaming = status === 'streaming'
    const lastQuestion = turns.findLast(({ role }) => role === 'user')
    const canRegenerate = !!currentSessionId && !!activeModelId && !!lastQuestion && !isCollecting

    const buildMailContext = (signal: AbortSignal) => buildContext(contextMessages, { quoteToggleLabel, signal })

    const getErrorText = () => {
        if (!error) return null
        const reason = getMailErrorMessage(error)
        if (reason) return reason
        return error.code === AI_CHAT_ERROR_CODE.VALIDATION ? t('errorInvalidRequest') : t('errorFallback')
    }

    const startNewChat = () => {
        conversationRef.current += 1
        setCurrentSessionId(null)
        setIsHistoryOpen(false)
        reset()
    }

    const changeProvider = (provider: AiProviderName) => {
        setSelectedProvider(provider)
        setSelectedModelId(null)
        startNewChat()
    }

    const openSession = async (sessionId: string) => {
        conversationRef.current += 1
        const conversation = conversationRef.current
        try {
            const messages = await queryClient.fetchQuery({ ...aiSessionMessagesQueryOptions(sessionId), staleTime: 0 })
            if (conversationRef.current !== conversation) return
            const session = sessions.find(({ id }) => id === sessionId)
            if (session) {
                setSelectedProvider(session.provider)
                setSelectedModelId(session.modelId)
            }
            setCurrentSessionId(sessionId)
            hydrate(messages)
            setIsHistoryOpen(false)
        } catch {
            if (conversationRef.current === conversation) toast.error(t('sessionLoadFailed'))
        }
    }

    const removeSession = (sessionId: string) => {
        deleteSession.mutate(sessionId)
        if (sessionId === currentSessionId) startNewChat()
    }

    const createConversation = async (provider: AiProviderName, modelId: string, question: string) => {
        const title = question.slice(0, SESSION_TITLE_MAX_LENGTH)
        try {
            const session = await createSession.mutateAsync({ provider, modelId, featureKey: AI_FEATURE_KEY, title })
            return session.id
        } catch {
            return null
        }
    }

    const discardUnanswered = async (sessionId: string, answering: Promise<boolean>) => {
        if (await answering) return
        discardSession(sessionId)
        setCurrentSessionId((current) => (current === sessionId ? null : current))
    }

    const requestAnswer = async (question: string, request: typeof send) => {
        if (!activeProvider || !activeModelId || isStreaming || isCollecting || isCreatingSessionRef.current) return false

        const conversation = conversationRef.current
        isCreatingSessionRef.current = true
        const sessionId = currentSessionId ?? (await createConversation(activeProvider, activeModelId, question))
        isCreatingSessionRef.current = false
        if (!sessionId || conversationRef.current !== conversation) return false

        setCurrentSessionId(sessionId)
        const answering = request({
            sessionId,
            modelId: activeModelId,
            content: question,
            featureKey: AI_FEATURE_KEY,
            buildContext: buildMailContext,
        })
        if (!currentSessionId) void discardUnanswered(sessionId, answering)
        return true
    }

    const sendQuestion = (question: string) => requestAnswer(question, send)

    const retryQuestion = () => {
        if (currentSessionId) void retry()
        else if (lastQuestion) void requestAnswer(lastQuestion.content, retry)
    }

    const regenerate = () => {
        if (!currentSessionId || !activeModelId || !lastQuestion || isCollecting) return
        retry({
            sessionId: currentSessionId,
            modelId: activeModelId,
            content: lastQuestion.content,
            featureKey: AI_FEATURE_KEY,
            buildContext: buildMailContext,
        })
    }

    useEffect(() => {
        if (!open || isCollecting) return
        const controller = new AbortController()
        prepareMessageTexts(contextMessages, { quoteToggleLabel, signal: controller.signal }).catch(() => undefined)
        return () => controller.abort()
    }, [open, isCollecting, contextMessages, quoteToggleLabel])

    const renderChat = () => {
        if (modelsQuery.isLoading) return <AiSkeleton hasModelBar={false} />
        if (modelsQuery.isError && !modelsQuery.data) {
            return <MailLoadError title={t('modelsLoadError')} onRetry={() => modelsQuery.refetch()} isRetrying={modelsQuery.isFetching} />
        }
        return (
            <>
                {turns.length === 0 ? (
                    <AiEmpty hasContext={hasContext && !isCollecting} onSelectSuggestion={sendQuestion} />
                ) : (
                    <AiMessages
                        turns={turns}
                        isStreaming={isStreaming}
                        error={getErrorText()}
                        onRegenerate={canRegenerate ? regenerate : undefined}
                        onRetry={retryQuestion}
                    />
                )}
                <AiInput
                    onSend={sendQuestion}
                    onStop={stop}
                    isStreaming={isStreaming}
                    isDisabled={!activeModelId || isCollecting}
                    contextSlot={<AiContextChip state={state} isCollecting={isCollecting} />}
                />
            </>
        )
    }

    const renderBody = () => {
        if (isHistoryOpen) {
            return (
                <AiSessionList
                    sessions={sessions}
                    currentSessionId={currentSessionId}
                    isLoading={sessionsQuery.isLoading}
                    isError={sessionsQuery.isError}
                    onRetry={() => sessionsQuery.refetch()}
                    isRetrying={sessionsQuery.isRefetching}
                    onSelect={openSession}
                    onDelete={removeSession}
                    onRename={(sessionId, title) => updateSession.mutate({ sessionId, title })}
                />
            )
        }
        if (providersQuery.isLoading) return <AiSkeleton />
        if (providersQuery.isError && !providersQuery.data) {
            return <MailLoadError title={t('providersLoadError')} onRetry={() => providersQuery.refetch()} isRetrying={providersQuery.isFetching} />
        }
        if (!activeProvider) return <AiUnavailable variant='no-provider' />
        if (modelsQuery.isSuccess && models.length === 0) {
            return (
                <>
                    {activeProviders.length > 1 && (
                        <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-background'>
                            <AiProviderMenu
                                providers={activeProviders}
                                value={activeProvider}
                                onChange={changeProvider}
                                className='border-e border-border'
                            />
                        </div>
                    )}
                    <AiUnavailable variant='no-model' onRefresh={() => refreshModels.mutate(activeProvider)} isRefreshing={refreshModels.isPending} />
                </>
            )
        }
        return (
            <>
                <AiModelBar
                    providers={activeProviders}
                    provider={activeProvider}
                    onProviderChange={changeProvider}
                    models={models}
                    modelId={activeModelId}
                    onModelChange={setSelectedModelId}
                    onRefresh={() => refreshModels.mutate(activeProvider)}
                    isRefreshing={refreshModels.isPending}
                />
                {renderChat()}
            </>
        )
    }

    return (
        <aside aria-label={t('title')} className='flex h-full min-h-0 flex-col bg-background'>
            <div className='flex h-sub-bar shrink-0 items-stretch justify-between border-b border-border bg-background'>
                <div className='flex min-w-0 items-center gap-2 ps-3'>
                    <BotMessageSquare aria-hidden='true' className='size-4 shrink-0' />
                    <h2 className='truncate text-xs font-semibold'>{isHistoryOpen ? t('history') : t('title')}</h2>
                </div>
                <div className='flex shrink-0 items-stretch'>
                    <Toggle
                        size='bar'
                        pressed={isHistoryOpen}
                        onPressedChange={setIsHistoryOpen}
                        aria-label={t('history')}
                        className='w-10 border-s border-border px-0'>
                        <Clock aria-hidden='true' />
                    </Toggle>
                    <Button variant='ghost' size='bar-sm' className='border-s border-border' onClick={startNewChat}>
                        {t('newChat')}
                    </Button>
                    <Button variant='ghost' size='bar-icon' aria-label={t('close')} className='border-s border-border' onClick={onClose}>
                        <X aria-hidden='true' />
                    </Button>
                </div>
            </div>
            {renderBody()}
        </aside>
    )
}
