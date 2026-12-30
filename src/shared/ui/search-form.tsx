'use client'

import { useEffect, useRef, type FC, type FormEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { createSearch } from '@shared/lib/search-params'
import { BarSearchInput } from '@shared/ui/bar-search-input'

export type SearchFormProps = {
    action: string
    name: string
    defaultValue: string
    keptParams?: Record<string, string | undefined>
    maxLength?: number
    formLabel: string
    inputLabel: string
    placeholder: string
    submitLabel: string
    className?: string
}

export const SearchForm: FC<SearchFormProps> = ({
    action,
    name,
    defaultValue,
    keptParams = {},
    maxLength,
    formLabel,
    inputLabel,
    placeholder,
    submitLabel,
    className,
}) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const sentKeywordRef = useRef(defaultValue)

    const { isPending, navigate } = useSearchNavigation()

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const keyword = String(new FormData(event.currentTarget).get(name) ?? '').trim()
        sentKeywordRef.current = keyword
        navigate(`${action}${createSearch({ ...keptParams, [name]: keyword })}`)
    }

    useEffect(() => {
        if (!inputRef.current || defaultValue === sentKeywordRef.current) return

        sentKeywordRef.current = defaultValue
        inputRef.current.value = defaultValue
    }, [defaultValue])

    return (
        <form
            role='search'
            data-slot='search-form'
            action={action}
            aria-label={formLabel}
            aria-busy={isPending || undefined}
            onSubmit={handleSubmit}
            className={cn('flex min-w-44 flex-1 items-stretch', className)}>
            {Object.entries(keptParams).map(([keptName, value]) =>
                value && keptName !== name ? <input key={keptName} type='hidden' name={keptName} value={value} /> : null,
            )}
            <label className='relative flex min-w-0 flex-1 items-stretch'>
                <BarSearchInput
                    ref={inputRef}
                    name={name}
                    aria-label={inputLabel}
                    placeholder={placeholder}
                    defaultValue={defaultValue}
                    maxLength={maxLength}
                />
            </label>
            <Button type='submit' variant='ghost' size='bar-sm' className='min-w-20 border-s border-border'>
                {submitLabel}
            </Button>
        </form>
    )
}
