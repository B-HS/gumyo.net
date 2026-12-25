'use client'

import { ArrowUp, Square } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type ReactNode, type SubmitEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Textarea } from '@sharpening/core/components/textarea'
import { isConfirmEnter } from '@shared/lib/keyboard'

export type AiInputProps = {
    onSend: (text: string) => Promise<boolean>
    onStop: () => void
    isStreaming: boolean
    isDisabled: boolean
    contextSlot?: ReactNode
}

/** Question box of the assistant. `onSend` resolves to `false` when nothing was sent, and the text then returns to the box. */
export const AiInput: FC<AiInputProps> = ({ onSend, onStop, isStreaming, isDisabled, contextSlot }) => {
    const [value, setValue] = useState('')

    const t = useTranslations('mail.ai')

    const submit = async () => {
        const text = value.trim()
        if (text === '' || isStreaming || isDisabled) return

        setValue('')
        const isSent = await onSend(text)
        if (!isSent) setValue((current) => (current === '' ? text : current))
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        submit()
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.shiftKey || !isConfirmEnter(event)) return

        event.preventDefault()
        submit()
    }

    return (
        <form
            onSubmit={handleSubmit}
            className='flex shrink-0 flex-col gap-2 border-t border-border bg-card p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
            {contextSlot && <div className='flex min-w-0 items-center'>{contextSlot}</div>}
            <Textarea
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('inputPlaceholder')}
                aria-label={t('inputPlaceholder')}
                rows={2}
                disabled={isDisabled}
                className='field-sizing-content max-h-32 min-h-16 w-full resize-none'
            />
            <div className='flex items-center justify-end'>
                {isStreaming ? (
                    <Button key='stop' type='button' variant='outline' onClick={onStop}>
                        <Square aria-hidden='true' />
                        {t('stop')}
                    </Button>
                ) : (
                    <Button key='send' type='submit' variant='signal' disabled={isDisabled || value.trim() === ''}>
                        {t('send')}
                        <ArrowUp aria-hidden='true' />
                    </Button>
                )}
            </div>
        </form>
    )
}
