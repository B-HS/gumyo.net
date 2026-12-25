'use client'

import { useEffect, useRef, type FC, type FormEvent, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { createSearch } from '@shared/lib/search-params'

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
    leading?: ReactNode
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
    leading,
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
            {leading}
            <label className='relative flex min-w-0 flex-1 items-stretch'>
                <Search aria-hidden='true' className='pointer-events-none absolute inset-s-3.5 inset-y-0 my-auto size-3.5 text-muted-foreground' />
                <Input
                    ref={inputRef}
                    type='search'
                    name={name}
                    enterKeyHint='search'
                    autoComplete='off'
                    aria-label={inputLabel}
                    placeholder={placeholder}
                    defaultValue={defaultValue}
                    maxLength={maxLength}
                    className='h-full appearance-none rounded-none border-0 py-0 ps-9.5 pe-3.5 text-ellipsis focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-search-cancel-button]:hidden'
                />
            </label>
            <Button type='submit' variant='ghost' size='bar-sm' className='min-w-20 border-s border-border'>
                {submitLabel}
            </Button>
        </form>
    )
}
