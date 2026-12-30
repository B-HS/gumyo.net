'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, SendHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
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
import { AiChatInput } from '@features/ai-chat/ai-chat-input'
import { AiChatMessageList } from '@features/ai-chat/ai-chat-message-list'
import { AiMarkdown } from '@features/mail/ai-markdown/ai-markdown'
import { AiModelBar } from '@features/mail/ai-model-bar/ai-model-bar'
import { AiEmpty } from '@features/mail/ai-status/ai-empty'
import { AiSessionList } from '@features/mail/ai-session-list/ai-session-list'
import { AiContextChip } from '@features/mail/ai-status/ai-context-chip'
import { AiSkeleton } from '@features/mail/ai-status/ai-skeleton'
import { AiUnavailable } from '@features/mail/ai-status/ai-unavailable'
import { useFolderName } from '@features/mail/folder-label/use-folder-name'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { LoadError } from '@shared/ui/load-error'
import { OverlayBar } from '@shared/ui/overlay-bar'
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
    const [question, setQuestion] = useState('')

    const queryClient = useQueryClient()
    const tMail = useTranslations('mail')
    const getFolderName = useFolderName()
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
    const folderLabel = selectedFolder ? getFolderName(selectedFolder) : folderName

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
    const messages = turns.flatMap(({ role, content }, index) =>
        role === 'assistant' && content === '' ? [] : [{ id: String(index), role, content }],
    )
    const lastQuestion = turns.findLast(({ role }) => role === 'user')
    const canRegenerate = !!currentSessionId && !!activeModelId && !!lastQuestion && !isCollecting

    const buildMailContext = (signal: AbortSignal) => buildContext(contextMessages, { quoteToggleLabel, signal })

    const getErrorText = () => {
        if (!error) return null
        const reason = getMailErrorMessage(error)
        if (reason) return reason
        return error.code === AI_CHAT_ERROR_CODE.VALIDATION ? t('errorInvalidRequest') : t('errorFallback')
    }

    const errorText = getErrorText()

    const startNewChat = () => {
        conversationRef.current += 1
        setCurrentSessionId(null)
        setIsHistoryOpen(false)
        reset()
    }

    const changeProvider = (value: string) => {
        const nextProvider = activeProviders.find(({ provider }) => provider === value)
        if (!nextProvider) return

        setSelectedProvider(nextProvider.provider)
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

    const removeSession = async (sessionId: string) => {
        await deleteSession.mutateAsync(sessionId)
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

    const sendQuestion = async (text: string) => {
        setQuestion('')
        const isSent = await requestAnswer(text, send)
        if (!isSent) setQuestion((current) => (current === '' ? text : current))
    }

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
                    <AiChatMessageList
                        messages={messages}
                        isPending={isStreaming && messages.at(-1)?.role === 'user'}
                        isStreaming={isStreaming}
                        labels={{
                            list: t('title'),
                            pending: t('generating'),
                            user: t('question'),
                            assistant: t('answer'),
                            markdown: { checked: t('checked'), unchecked: t('unchecked') },
                            scrollToEnd: t('scrollToEnd'),
                            answerActions: { copy: t('copy'), copied: t('copied'), copyFailed: t('copyFailed'), regenerate: t('regenerate') },
                        }}
                        renderAnswer={(content) => <AiMarkdown content={content} />}
                        onRegenerate={canRegenerate ? regenerate : undefined}
                        error={
                            errorText ? (
                                <LoadError isActionFitted title={errorText} retryLabel={t('retry')} onRetry={retryQuestion} className='p-0' />
                            ) : null
                        }
                        className='flex-1'
                    />
                )}
                <AiChatInput
                    canSubmitWithEnter
                    value={question}
                    label={t('question')}
                    placeholder={t('inputPlaceholder')}
                    isDisabled={!activeModelId || isCollecting}
                    isBusy={isStreaming}
                    actions={[{ label: t('send'), icon: <SendHorizontal />, onSubmit: sendQuestion }]}
                    cancel={{ label: t('stop'), onCancel: stop }}
                    info={<AiContextChip state={state} isCollecting={isCollecting} />}
                    onValueChange={setQuestion}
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
        const isMissingModels = modelsQuery.isSuccess && models.length === 0

        return (
            <>
                <AiModelBar
                    providers={activeProviders}
                    provider={activeProvider}
                    models={models}
                    modelId={activeModelId ?? ''}
                    isLoadingModels={modelsQuery.isPending}
                    isRefreshing={refreshModels.isPending}
                    onProviderChange={changeProvider}
                    onModelChange={setSelectedModelId}
                    onRefresh={() => refreshModels.mutate(activeProvider)}
                />
                {isMissingModels ? <AiUnavailable variant='no-model' /> : renderChat()}
            </>
        )
    }

    return (
        <aside aria-label={t('title')} className='flex h-full min-h-0 flex-col bg-card pb-[env(safe-area-inset-bottom)]'>
            <OverlayBar
                title={<h2>{isHistoryOpen ? t('history') : t('title')}</h2>}
                end={
                    <>
                        <BarIconButton label={t('history')} isActive={isHistoryOpen} onClick={() => setIsHistoryOpen(!isHistoryOpen)}>
                            <Clock aria-hidden='true' />
                        </BarIconButton>
                        <BarButton label={t('newChat')} onClick={startNewChat} />
                        <CloseBarButton label={t('close')} onClick={onClose} />
                    </>
                }
            />
            {renderBody()}
        </aside>
    )
}
