'use client'

import { BotMessageSquare, RefreshCw, SendHorizontal } from 'lucide-react'
import { type FC, useRef } from 'react'
import type { AiModel, AiProvider } from '@entities/ai/ai.type'
import { AiChatInput } from '@features/ai-chat/ai-chat-input'
import type { AiChatMessageItem } from '@features/ai-chat/ai-chat-message'
import { AiChatMessageList } from '@features/ai-chat/ai-chat-message-list'
import { AiChatModelBar, type AiChatModelField } from '@features/ai-chat/ai-chat-model-bar'
import { AI_QUESTION_MAX_LENGTH } from '@features/calendar/ai-chat-panel/ai-chat-panel.constant'
import { AiChatPanelResizeHandle } from '@features/calendar/ai-chat-panel/ai-chat-panel-resize-handle'
import { CALENDAR_MESSAGES } from '@shared/calendar/messages/ko'
import { ActionAlert } from '@shared/ui/action-alert'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarSheet } from '@shared/ui/bar-sheet'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { OverlayBar } from '@shared/ui/overlay-bar'
import { RetryButton } from '@shared/ui/retry-button'

export type AiChatFailure = { title: string; description: string }

export type AiChatPanelProps = {
    isOpen: boolean
    layout: 'inline' | 'sheet'
    width: number
    providers: readonly Pick<AiProvider, 'provider' | 'displayName'>[]
    provider: string
    models: readonly AiModel[]
    modelId: string
    modelsErrorMessage?: string
    isLoadingModels: boolean
    isRefreshingModels: boolean
    messages: readonly AiChatMessageItem[]
    question: string
    isAnswering: boolean
    failure: AiChatFailure | null
    onWidthChange: (width: number) => void
    onProviderChange: (provider: string) => void
    onModelChange: (modelId: string) => void
    onRefreshModels: () => void
    onQuestionChange: (question: string) => void
    onSend: (question: string) => void
    onResend: () => void
    onCancel: () => void
    onClose: () => void
}

const { ai, common } = CALENDAR_MESSAGES

/** Conversation with the AI, as a column beside the calendar or as a sheet over it. It keeps nothing itself, so both show the same conversation. */
export const AiChatPanel: FC<AiChatPanelProps> = ({
    isOpen,
    layout,
    width,
    providers,
    provider,
    models,
    modelId,
    modelsErrorMessage,
    isLoadingModels,
    isRefreshingModels,
    messages,
    question,
    isAnswering,
    failure,
    onWidthChange,
    onProviderChange,
    onModelChange,
    onRefreshModels,
    onQuestionChange,
    onSend,
    onResend,
    onCancel,
    onClose,
}) => {
    const bodyRef = useRef<HTMLDivElement>(null)

    const hasModels = models.length > 0
    const isMissingModels = !hasModels && !isLoadingModels

    const providerField: AiChatModelField = {
        id: 'provider',
        label: ai.provider,
        value: provider,
        options: providers.map(({ provider: value, displayName }) => ({ value, label: displayName })),
        onValueChange: onProviderChange,
    }
    const modelField: AiChatModelField = {
        id: 'model',
        label: ai.model,
        value: modelId,
        options: models.map(({ modelId: value, displayName }) => ({ value, label: displayName })),
        placeholder: hasModels ? undefined : common.loading,
        isDisabled: !hasModels,
        onValueChange: onModelChange,
    }
    const fields = [...(providers.length > 1 ? [providerField] : []), ...(isMissingModels ? [] : [modelField])]

    const refreshButton = isMissingModels ? (
        <BarButton label={ai.refreshModels} isBusy={isRefreshingModels} onClick={onRefreshModels} />
    ) : (
        <BarIconButton label={ai.refreshModels} isBusy={isRefreshingModels} disabled={isLoadingModels} onClick={onRefreshModels}>
            <RefreshCw aria-hidden='true' />
        </BarIconButton>
    )

    const renderNotice = () => {
        if (failure) {
            return (
                <ActionAlert
                    variant='destructive'
                    title={failure.title}
                    description={failure.description}
                    actions={isMissingModels ? undefined : <RetryButton label={ai.resend} nextFocusRef={bodyRef} onRetry={onResend} />}
                />
            )
        }
        return isMissingModels ? <ActionAlert variant='warning' description={modelsErrorMessage ?? ai.noModel} /> : null
    }

    const body = (
        <div ref={bodyRef} tabIndex={-1} className='flex min-h-0 flex-1 flex-col outline-none'>
            <AiChatModelBar label={ai.modelBar} fields={fields} end={refreshButton} />
            <AiChatMessageList
                messages={messages}
                isPending={isAnswering && messages.at(-1)?.role === 'user'}
                isStreaming={isAnswering}
                labels={ai.messages}
                empty={<EmptyState title={ai.description} icon={<BotMessageSquare />} className='bg-background' />}
                error={renderNotice()}
                className='flex-1'
            />
            <AiChatInput
                value={question}
                label={ai.question}
                placeholder={ai.placeholder}
                maxLength={AI_QUESTION_MAX_LENGTH}
                canSubmitWithEnter
                isDisabled={!hasModels}
                isBusy={isAnswering}
                actions={[{ label: ai.send, icon: <SendHorizontal />, onSubmit: onSend }]}
                cancel={{ label: ai.stop, onCancel }}
                onValueChange={onQuestionChange}
            />
        </div>
    )

    if (layout === 'sheet') {
        return (
            <BarSheet
                isOpen={isOpen}
                size='chat'
                title={ai.title}
                description={ai.description}
                closeLabel={common.close}
                onOpenChange={(isNextOpen) => {
                    if (!isNextOpen) onClose()
                }}>
                {body}
            </BarSheet>
        )
    }
    if (!isOpen) return null

    return (
        <aside aria-label={ai.title} className='relative flex min-h-0 shrink-0 flex-col bg-card ps-px' style={{ width }}>
            <AiChatPanelResizeHandle label={ai.resize} width={width} onWidthChange={onWidthChange} />
            <OverlayBar title={<h2>{ai.title}</h2>} end={<CloseBarButton label={common.close} onClick={onClose} />} />
            {body}
        </aside>
    )
}
