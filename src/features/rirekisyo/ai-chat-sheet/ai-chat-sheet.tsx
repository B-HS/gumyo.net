'use client'

import { BotMessageSquare, SendHorizontal, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import type { AiModel, AiProvider } from '@entities/ai/ai.type'
import { AiChatInput } from '@features/ai-chat/ai-chat-input'
import type { AiChatMessageItem } from '@features/ai-chat/ai-chat-message'
import { AiChatMessageList } from '@features/ai-chat/ai-chat-message-list'
import { AiChatModelBar } from '@features/ai-chat/ai-chat-model-bar'
import { getAiModelFields } from '@features/ai-chat/get-ai-model-fields'
import type { AiChatFailure } from '@features/ai-chat/use-ai-conversation'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { ActionAlert } from '@shared/ui/action-alert'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarSheet } from '@shared/ui/bar-sheet'
import { EmptyState } from '@shared/ui/empty-state'

export type AiChatSheetProps = {
    isOpen: boolean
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
    onOpenChange: (isOpen: boolean) => void
    onProviderChange: (provider: string) => void
    onModelChange: (modelId: string) => void
    onRefreshModels: () => void
    onQuestionChange: (question: string) => void
    onSend: (question: string) => void
    onResend: () => void
    onCancel: () => void
    onClear: () => void
}

const { ai, common } = RIREKISYO_MESSAGES

/** Conversation about the documents. It keeps nothing itself, so closing it does not lose the conversation. */
export const AiChatSheet: FC<AiChatSheetProps> = ({
    isOpen,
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
    onOpenChange,
    onProviderChange,
    onModelChange,
    onRefreshModels,
    onQuestionChange,
    onSend,
    onResend,
    onCancel,
    onClear,
}) => {
    const hasProvider = providers.length > 0
    const hasModels = models.length > 0
    const isMissingModels = !hasModels && !isLoadingModels

    const fields = getAiModelFields({
        providers,
        provider,
        models,
        modelId,
        isLoadingModels,
        labels: { provider: ai.provider, model: ai.model, loading: common.loading },
        onProviderChange,
        onModelChange,
    })

    const renderNotice = () => {
        if (!hasProvider) return <ActionAlert variant='warning' description={ai.noConnection} />
        if (failure) return <ActionAlert variant='destructive' {...failure} />
        return isMissingModels && modelsErrorMessage ? <ActionAlert variant='warning' description={modelsErrorMessage} /> : null
    }

    return (
        <BarSheet
            isFilled
            isOpen={isOpen}
            size='chat'
            title={ai.title}
            description={ai.description}
            closeLabel={ai.close}
            contentClassName='print:hidden'
            headerActions={
                <BarIconButton label={ai.clear} disabled={messages.length === 0} onClick={onClear}>
                    <Trash2 aria-hidden='true' />
                </BarIconButton>
            }
            onOpenChange={onOpenChange}>
            {hasProvider ? (
                <AiChatModelBar
                    label={ai.modelBar}
                    fields={fields}
                    end={isMissingModels ? <BarButton label={ai.refreshModels} isBusy={isRefreshingModels} onClick={onRefreshModels} /> : null}
                />
            ) : null}
            <AiChatMessageList
                messages={messages}
                isPending={isAnswering && messages.at(-1)?.role === 'user'}
                isStreaming={isAnswering}
                labels={ai.messages}
                onRegenerate={onResend}
                empty={<EmptyState title={ai.description} icon={<BotMessageSquare />} className='bg-background' />}
                error={renderNotice()}
                className='flex-1'
            />
            <AiChatInput
                value={question}
                label={ai.question}
                placeholder={ai.placeholder}
                canSubmitWithEnter
                isDisabled={!hasProvider || !hasModels}
                isBusy={isAnswering}
                actions={[{ label: ai.send, icon: <SendHorizontal />, onSubmit: onSend }]}
                cancel={{ label: ai.stop, onCancel }}
                onValueChange={onQuestionChange}
            />
        </BarSheet>
    )
}
