'use client'

import { useId, useRef, useState, type FC, type KeyboardEvent, type ReactNode, type SubmitEvent } from 'react'
import { Textarea } from '@sharpening/core/components/textarea'
import { AiChatCancelButton } from '@features/ai-chat/ai-chat-cancel-button'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { BarButton } from '@shared/ui/bar-button'
import { CharacterCount } from '@shared/ui/character-count'

type AiChatInputAction = { label: string; icon?: ReactNode; onSubmit: (text: string) => void }

export type AiChatInputProps = {
    value: string
    label: string
    placeholder: string
    maxLength?: number
    canSubmitWithEnter: boolean
    isDisabled?: boolean
    isBusy?: boolean
    actions: readonly [AiChatInputAction, ...AiChatInputAction[]]
    cancel?: { label: string; onCancel: () => void }
    /** Sits at the start of the bar below the box, such as what the AI reads for the answer. */
    info?: ReactNode
    onValueChange: (value: string) => void
}

const PRIMARY_INDEX = 0

/**
 * Question box. `actions` get the trimmed text and never run without any. The first one takes the end cell and Enter.
 * The parent keeps the value, so a failed request does not lose it. `isDisabled` blocks sending only, not typing.
 */
export const AiChatInput: FC<AiChatInputProps> = ({
    value,
    label,
    placeholder,
    maxLength,
    canSubmitWithEnter,
    isDisabled = false,
    isBusy = false,
    actions,
    cancel,
    info,
    onValueChange,
}) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const [pressedIndex, setPressedIndex] = useState(PRIMARY_INDEX)
    const textareaId = useId()

    const text = value.trim()
    const [primaryAction, ...secondaryActions] = actions

    const submit = (index: number) => {
        if (text === '' || isDisabled || isBusy) return

        setPressedIndex(index)
        if (document.activeElement?.matches(':focus-visible')) textareaRef.current?.focus()
        actions[index]?.onSubmit(text)
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        submit(PRIMARY_INDEX)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (!canSubmitWithEnter || event.shiftKey || !isConfirmEnter(event)) return

        event.preventDefault()
        submit(PRIMARY_INDEX)
    }

    const getActionState = (index: number) => {
        const isRunning = isBusy && index === pressedIndex
        return { isBusy: isRunning, disabled: !isRunning && (text === '' || isDisabled || isBusy) }
    }

    return (
        <form data-slot='ai-chat-input' noValidate onSubmit={handleSubmit} className='relative flex shrink-0 flex-col border-t border-border bg-card'>
            <div className='p-3.5'>
                <label htmlFor={textareaId} className='sr-only'>
                    {label}
                </label>
                <Textarea
                    ref={textareaRef}
                    id={textareaId}
                    value={value}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    onChange={(event) => onValueChange(event.target.value)}
                    onKeyDown={handleKeyDown}
                    className='block field-sizing-content max-h-32 min-h-20 resize-none text-sm'
                />
            </div>
            <div className='flex h-9 items-stretch border-t border-border'>
                <div className='flex min-w-0 flex-1 items-center justify-end gap-2.5 px-3.5'>
                    {info ? <div className='me-auto flex min-w-0 items-center'>{info}</div> : null}
                    {maxLength === undefined ? null : <CharacterCount length={value.length} maxLength={maxLength} />}
                </div>
                {secondaryActions.map((action, index) => (
                    <BarButton
                        key={action.label}
                        label={action.label}
                        icon={action.icon}
                        {...getActionState(index + 1)}
                        onClick={() => submit(index + 1)}
                    />
                ))}
                {isBusy && cancel ? (
                    <AiChatCancelButton key='cancel' label={cancel.label} nextFocusRef={textareaRef} onCancel={cancel.onCancel} />
                ) : (
                    <BarButton
                        key='submit'
                        type='submit'
                        tone='signal'
                        label={primaryAction.label}
                        icon={primaryAction.icon}
                        {...getActionState(PRIMARY_INDEX)}
                    />
                )}
            </div>
        </form>
    )
}
