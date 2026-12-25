'use client'

import { RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Alert } from '@sharpening/core/components/alert'
import { Bubble } from '@sharpening/core/components/bubble'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import type { AiChatTurn } from '@entities/mail/ai-session/ai-session.schema'
import { AiMarkdown } from '@features/mail/ai-markdown/ai-markdown'
import { AiMessageActions } from '@features/mail/ai-messages/ai-message-actions'
import { AiMessageScroller } from '@features/mail/ai-messages/ai-message-scroller'

type AiMessagesProps = {
    turns: readonly AiChatTurn[]
    isStreaming: boolean
    error: string | null
    onRegenerate?: () => void
    onRetry: () => void
}

export const AiMessages: FC<AiMessagesProps> = ({ turns, isStreaming, error, onRegenerate, onRetry }) => {
    const t = useTranslations('mail.ai')
    const lastAssistantIndex = turns.findLastIndex(({ role }) => role === 'assistant')
    const questionCount = turns.filter(({ role }) => role === 'user').length

    const renderTurn = ({ role, content }: AiChatTurn, index: number) => {
        if (role === 'user') {
            return (
                <Bubble roleVariant='user' className='ms-auto w-fit max-w-[85%] wrap-anywhere whitespace-pre-wrap'>
                    {content}
                </Bubble>
            )
        }
        if (!content) {
            return (
                <Bubble roleVariant='assistant' className='flex w-fit items-center'>
                    <Spinner className='size-3.5' label={t('generating')} />
                </Bubble>
            )
        }
        return (
            <>
                <Bubble roleVariant='assistant' className='w-full min-w-0'>
                    <AiMarkdown content={content} />
                </Bubble>
                {!isStreaming && (
                    <div className='pt-0.5'>
                        <AiMessageActions content={content} onRegenerate={index === lastAssistantIndex ? onRegenerate : undefined} />
                    </div>
                )}
            </>
        )
    }

    return (
        <AiMessageScroller label={t('title')} questionCount={questionCount} isStreaming={isStreaming}>
            {turns.map((turn, index) => {
                const isEmptyAnswer = turn.role === 'assistant' && turn.content === ''
                const isAnswering = isStreaming && index === turns.length - 1
                if (isEmptyAnswer && !isAnswering) return null
                return (
                    <div key={index} className='flex w-full min-w-0 shrink-0 flex-col gap-1 wrap-break-word'>
                        {renderTurn(turn, index)}
                    </div>
                )
            })}
            {error && (
                <Alert variant='destructive' className='gap-2'>
                    <p className='text-xs leading-relaxed wrap-anywhere text-foreground'>{error}</p>
                    <Button type='button' variant='outline' size='xs' className='self-start' onClick={onRetry}>
                        <RotateCw />
                        {t('retry')}
                    </Button>
                </Alert>
            )}
        </AiMessageScroller>
    )
}
