'use client'

import { X } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DatePicker, type DatePickerProps } from '@sharpening/core/components/date-picker'
import { cn } from '@sharpening/core/lib/cn'
import { fromDateOnly, toDateOnly } from '@shared/lib/date-only'

export type DateInputProps = Omit<DatePickerProps, 'value' | 'onChange' | 'ariaLabel'> & {
    ariaLabel: string
    value: string | null
    clearLabel?: string
    onChange: (value: string) => void
    onClear?: () => void
}

export const DateInput: FC<DateInputProps> = ({
    value,
    clearLabel,
    dateFormat = 'YYYY.MM.DD',
    hasDateInput = true,
    hasTodayMark = true,
    onChange,
    onClear,
    disabled = false,
    className,
    ...props
}) => (
    <div data-slot='date-input' className={cn('flex min-w-0 items-center gap-1 pointer-coarse:gap-2', className)}>
        <DatePicker
            {...props}
            value={fromDateOnly(value)}
            dateFormat={dateFormat}
            hasDateInput={hasDateInput}
            hasTodayMark={hasTodayMark}
            onChange={(date) => onChange(toDateOnly(date))}
            onClear={onClear}
            disabled={disabled}
            className='min-w-0 flex-1 border-input px-2.5 font-normal max-md:pe-1 [&>span]:truncate [&>span]:leading-normal'
        />
        {onClear ? (
            <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                aria-label={clearLabel}
                disabled={disabled || !value}
                onClick={onClear}
                className='text-muted-foreground hover:text-foreground'>
                <X aria-hidden='true' />
            </Button>
        ) : null}
    </div>
)
