'use client'

import { Bell, Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoNumberFormat, MemoProperty } from '@entities/memo/database/database.schema'
import { findOptions, hasOptions } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { OPTION_COLOR_CLASS } from '@features/memo/database/option-color.constant'
import { OptionChip } from '@features/memo/database/option-chip'
import { RowChip } from '@features/memo/database/row-chip'
import { VerificationChip } from '@features/memo/database/verification-chip'
import { PersonChip } from '@features/memo/people/person-chip'
import { usePersonName } from '@features/memo/people/use-person-name'
import { useValueText } from '@features/memo/database/use-value-text'
import { clamp } from '@shared/lib/math'

type ValueViewProps = {
    property: MemoProperty
    value: MemoValue | null
    /** Shows everything on several lines instead of the beginning on one. */
    isWrapped?: boolean
}

const PERCENT = 100
const RING_RADIUS = 6
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

const getShare = (number: number, { full, unit }: MemoNumberFormat) => {
    const whole = full ?? (unit === 'percent' ? 1 : PERCENT)
    return whole > 0 ? clamp(number / whole, 0, 1) : 0
}

const NumberShape: FC<{ number: number; format: MemoNumberFormat }> = ({ number, format }) => {
    const share = getShare(number, format)
    if (format.shape === 'ring')
        return (
            <svg viewBox='0 0 16 16' aria-hidden='true' className='size-3.5 shrink-0 -rotate-90 text-foreground'>
                <circle cx={8} cy={8} r={RING_RADIUS} fill='none' stroke='currentColor' strokeWidth={2} className='opacity-20' />
                <circle
                    cx={8}
                    cy={8}
                    r={RING_RADIUS}
                    fill='none'
                    stroke='currentColor'
                    strokeWidth={2}
                    strokeDasharray={`${share * RING_LENGTH} ${RING_LENGTH}`}
                />
            </svg>
        )
    return (
        <span aria-hidden='true' className='h-1 min-w-8 flex-1 bg-muted'>
            <span className={cn('block h-full', OPTION_COLOR_CLASS[format.color ?? 'blue'])} style={{ width: `${share * PERCENT}%` }} />
        </span>
    )
}

/** What a row has in a property, as it is read. */
export const ValueView: FC<ValueViewProps> = ({ property, value, isWrapped = false }) => {
    const t = useTranslations('memo')
    const { writeValue, writePage } = useValueText()
    const namePerson = usePersonName()

    if (property.type === 'checkbox') {
        const isChecked = value !== null && 'checkbox' in value && value.checkbox
        return (
            <span
                aria-hidden='true'
                className={cn(
                    'flex size-4 shrink-0 items-center justify-center rounded-[var(--sp-radius-control)] border border-input',
                    isChecked && 'border-primary bg-primary text-primary-foreground',
                )}>
                {isChecked ? <Check className='size-3 stroke-[2.5]' /> : null}
            </span>
        )
    }
    if (value === null) return null
    if (hasOptions(property))
        return (
            <span className={cn('flex min-w-0 gap-1', isWrapped ? 'flex-wrap' : 'overflow-hidden')}>
                {findOptions(property, value).map((option) => (
                    <OptionChip key={option.id} option={option} className={isWrapped ? 'max-w-full' : undefined} />
                ))}
            </span>
        )

    if ('relation' in value)
        return (
            <span className={cn('flex min-w-0 gap-1', isWrapped ? 'flex-wrap' : 'overflow-hidden')}>
                {value.relation.map((id) => (
                    <RowChip key={id} name={writePage(id)} className={isWrapped ? 'max-w-full' : undefined} />
                ))}
            </span>
        )

    if ('person' in value)
        return (
            <span className={cn('flex min-w-0 gap-1', isWrapped ? 'flex-wrap' : 'overflow-hidden')}>
                {value.person.map((id) => (
                    <PersonChip key={id} name={namePerson(id)} className={isWrapped ? 'max-w-full' : undefined} />
                ))}
            </span>
        )

    const text = writeValue(property, value)
    if ('verification' in value) return <VerificationChip verification={value.verification} text={text} />
    if ('date' in value && (value.date.reminder ?? null) !== null)
        return (
            <span className='flex max-w-full min-w-0 items-center gap-1.5'>
                <span className={cn('min-w-0 font-mono leading-normal tabular-nums', isWrapped ? 'wrap-anywhere' : 'truncate')}>{text}</span>
                <Bell role='img' aria-label={t('reminder')} className='size-3 shrink-0 text-muted-foreground' />
            </span>
        )
    const { number: format } = property.config
    if ('number' in value && format !== undefined && format.shape !== 'number')
        return (
            <span className='flex w-full min-w-0 items-center gap-2'>
                <NumberShape number={value.number} format={format} />
                <span className='shrink-0 font-mono tabular-nums'>{text}</span>
            </span>
        )
    return (
        <span
            className={cn(
                'min-w-0 leading-normal',
                isWrapped ? 'wrap-anywhere whitespace-pre-wrap' : 'truncate',
                ('number' in value || 'date' in value) && 'font-mono tabular-nums',
                property.type === 'title' && 'font-medium',
            )}>
            {text}
        </span>
    )
}
