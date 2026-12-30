'use client'

import { Copy, RotateCcw, Square } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, useEffect, useEffectEvent, useId } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { Spinner } from '@sharpening/core/components/spinner'
import type { AiChatMessage } from '@entities/ai/ai.type'
import { AiChatMarkdown } from '@features/ai-chat/ai-chat-markdown'
import { stripMarkdownImages } from '@features/ai-chat/strip-markdown-images'
import { AI_MARKDOWN_CLASS } from '@features/memo/ai-writing/ai-markdown-class.constant'
import { useAiAnswer } from '@features/memo/ai-writing/use-ai-answer'
import { useAiChoices } from '@features/memo/ask/use-ai-choices'
import { useAskError } from '@features/memo/ask/use-ask-error'
import { openHref } from '@features/memo/memo-link/open-href'
import { copyText } from '@shared/lib/copy-text'
import { ASK_PATH } from '@shared/memo/constants/site'
import { EmptyState } from '@shared/ui/empty-state'
import { FormField } from '@shared/ui/form-field'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type AiAnswerDialogProps = {
    title: string
    description: string
    messages: AiChatMessage[]
    /** What can be done with the answer. The last one is the main one. */
    actions: (text: string) => readonly { key: string; label: string; isDisabled?: boolean; onSelect: () => void }[]
    /** Shows a finished answer in another way than as a text. */
    renderText?: (text: string) => ReactNode
    onOpenChange: (isOpen: boolean) => void
}

/** Asks as soon as it opens and shows the answer, which goes into the text only when the user says so. */
export const AiAnswerDialog: FC<AiAnswerDialogProps> = ({ title, description, messages, actions, renderText, onOpenChange }) => {
    const id = useId()

    const t = useTranslations('memo')
    const { options, chosen, isLoading, hasAny, choose } = useAiChoices()
    const { answer, ask, stop } = useAiAnswer()
    const getError = useAskError()

    const { status, text, error } = answer
    const chosenKey = chosen?.key ?? null
    const isWriting = status === 'writing'

    const handleAsk = () => {
        if (chosen !== null) void ask(chosen.choice, messages)
    }

    const askFirst = useEffectEvent(handleAsk)

    /** Another model answers at once. */
    useEffect(() => {
        if (chosenKey !== null) askFirst()
    }, [chosenKey])

    const renderAnswer = () => {
        if (!hasAny && !isLoading)
            return (
                <EmptyState
                    size='section'
                    title={t('askSetupTitle')}
                    description={t('askSetupDescription')}
                    action={
                        <Button type='button' size='sm' onClick={() => openHref(ASK_PATH)}>
                            {t('aiConnect')}
                        </Button>
                    }
                />
            )
        if (status === 'failed')
            return (
                <LoadError title={t('askFailedTitle')} description={getError(error)} retryLabel={t('askAgain')} isActionFitted onRetry={handleAsk} />
            )
        if (text === '' || (isWriting && renderText !== undefined))
            return (
                <LoadingRegion label={t('askWriting')} className='grid min-h-36 place-items-center'>
                    <Spinner aria-hidden='true' />
                </LoadingRegion>
            )
        if (renderText !== undefined) return renderText(text)
        return (
            <AiChatMarkdown
                content={stripMarkdownImages(text)}
                labels={{ checked: t('askChecked'), unchecked: t('askUnchecked') }}
                className={AI_MARKDOWN_CLASS}
            />
        )
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='ai-answer-dialog' className='max-w-xl'>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                {options.length === 0 ? null : (
                    <div className='shrink-0 border-b border-border px-4 py-3'>
                        <FormField label={t('askModel')} htmlFor={id}>
                            <OptionSelect
                                id={id}
                                value={chosenKey ?? ''}
                                options={options.map(({ key, label }) => ({ value: key, label }))}
                                disabled={isWriting}
                                onValueChange={choose}
                            />
                        </FormField>
                    </div>
                )}
                <ScrollFrame
                    aria-live='polite'
                    aria-busy={isWriting}
                    className='max-h-[50dvh] min-h-36'
                    viewportClassName='overscroll-contain'
                    contentClassName='wrap-anywhere'>
                    {renderAnswer()}
                </ScrollFrame>
                <DialogFooter>
                    {isWriting ? (
                        <Button type='button' size='sm' variant='outline' onClick={stop}>
                            <Square aria-hidden='true' />
                            {t('askStop')}
                        </Button>
                    ) : null}
                    {status === 'done' ? (
                        <>
                            <Button type='button' size='icon-sm' variant='ghost' aria-label={t('aiWriteAgain')} onClick={handleAsk}>
                                <RotateCcw aria-hidden='true' />
                            </Button>
                            {renderText === undefined ? (
                                <Button
                                    type='button'
                                    size='icon-sm'
                                    variant='ghost'
                                    aria-label={t('askCopy')}
                                    onClick={() => void copyText(text, { success: t('askCopied'), error: t('askCopyFailed') })}>
                                    <Copy aria-hidden='true' />
                                </Button>
                            ) : null}
                            {actions(text).map(({ key, label, isDisabled, onSelect }, index, all) => (
                                <Button
                                    key={key}
                                    type='button'
                                    size='sm'
                                    disabled={isDisabled}
                                    variant={index === all.length - 1 ? 'default' : 'outline'}
                                    onClick={() => {
                                        onSelect()
                                        onOpenChange(false)
                                    }}>
                                    {label}
                                </Button>
                            ))}
                        </>
                    ) : null}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
