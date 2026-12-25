'use client'

import type { FC, ReactNode } from 'react'
import { OptionSelect, type OptionSelectOption } from '@shared/ui/option-select'

export type AiChatModelField = {
    id: string
    label: string
    value: string
    options: readonly OptionSelectOption<string>[]
    placeholder?: string
    isDisabled?: boolean
    onValueChange: (value: string) => void
}

export type AiChatModelBarProps = { label: string; fields: readonly AiChatModelField[]; end?: ReactNode }

const FIELD_CLASS = [
    'max-w-none min-w-0 flex-1 last:border-e-0 @3xl:w-bar-cell @3xl:flex-none @3xl:last:border-e',
    '[&>select]:ps-3.5 [&>select]:text-xs [&>select]:font-normal max-sm:[&>select]:ps-2.5 md:[&>select]:pt-0',
].join(' ')

/**
 * Bar of select boxes that share the width, or take 232px each where the bar itself is at least 768px wide. `end` stays at the end edge and brings its own line.
 */
export const AiChatModelBar: FC<AiChatModelBarProps> = ({ label, fields, end }) => (
    <div
        role='group'
        data-slot='ai-chat-model-bar'
        aria-label={label}
        className='@container flex h-9 shrink-0 items-stretch border-b border-border bg-card'>
        <div className='flex min-w-0 flex-1 items-stretch'>
            {fields.map(({ id, label: fieldLabel, isDisabled = false, ...field }) => (
                <OptionSelect key={id} variant='bar' aria-label={fieldLabel} disabled={isDisabled} className={FIELD_CLASS} {...field} />
            ))}
        </div>
        {end ? <div className='flex shrink-0 items-stretch'>{end}</div> : null}
    </div>
)
